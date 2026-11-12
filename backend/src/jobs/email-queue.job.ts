import { pool } from '../db/connection.js';
import { getSmtpSettings } from '../modules/settings/settings.service.js';
import { sendOutboxEmail, EmailOutboxItem } from '../modules/email/email.service.js';

// Global single-flight concurrency lock
let isBatchRunning = false;
let nextBatchRequested = false;

// Circuit Breaker state
let circuitBreakerUntil = 0;
let circuitBreakerReason = '';

export function getCircuitBreakerStatus() {
  const active = Date.now() < circuitBreakerUntil;
  return {
    active,
    remainingSeconds: active ? Math.ceil((circuitBreakerUntil - Date.now()) / 1000) : 0,
    reason: active ? circuitBreakerReason : null,
  };
}

export function resetCircuitBreaker() {
  circuitBreakerUntil = 0;
  circuitBreakerReason = '';
}

/**
 * Worker pemroses antrean email sertifikat mahasiswa dengan arsitektur Anti-Spam & Anti-Banned:
 * 1. Single-Flight Concurrency: Mencegah overlapping pengiriman ke Google SMTP.
 * 2. Rolling 24h Quota Guard: Melacak batas pengiriman harian akun personal Gmail (500 email/hari).
 * 3. Jitter Pacing: Menambahkan jeda natural teracak (3.5s - 5.5s) agar transmisi organik.
 * 4. Circuit Breaker: Langsung pause otomatis jika Google mengembalikan 421 (rate limit) atau 550 (quota), sehingga akun terlindungi dari pemblokiran.
 */
export async function processEmailOutboxBatch(): Promise<number> {
  // 1. Cek Circuit Breaker
  if (Date.now() < circuitBreakerUntil) {
    const remainingMin = Math.ceil((circuitBreakerUntil - Date.now()) / 60000);
    if (Math.random() < 0.05) {
      console.warn(`[GMAIL_ANTI_BAN] Worker dijeda sementara (${remainingMin} menit tersisa). Alasan: ${circuitBreakerReason}`);
    }
    return 0;
  }

  // 2. Cegah konkurensi ganda dalam proses Node.js
  if (isBatchRunning) {
    nextBatchRequested = true;
    return 0;
  }

  isBatchRunning = true;

  try {
    const smtp = await getSmtpSettings();
    if (!smtp.enabled || !smtp.user || !smtp.pass) {
      return 0;
    }

    let client: any;
    try {
      client = await pool.connect();
      await client.query('BEGIN;');

      // 3. Recovery sweep: Kembalikan email menggantung status 'sending' > 5 menit
      await client.query(`
        UPDATE email_outbox
        SET status = 'pending', next_retry_at = now()
        WHERE status = 'sending'
          AND (next_retry_at < now() - INTERVAL '5 minutes' OR created_at < now() - INTERVAL '10 minutes');
      `);

      // 4. Perlindungan Kuota Harian Akun Gmail (Google Rolling 24-Hour Limit)
      // Standard personal @gmail.com memiliki batas hard ceiling 500 penerima/24 jam.
      const isGmail = smtp.host.includes('gmail.com') || smtp.user.includes('@gmail.com');
      if (isGmail) {
        const { rows: quotaRows } = await client.query(`
          SELECT COUNT(*)::int AS count_24h,
                 MIN(sent_at) AS oldest_sent_in_window
          FROM email_outbox
          WHERE status = 'sent' AND sent_at > now() - INTERVAL '24 hours';
        `);

        const sent24h = quotaRows[0]?.count_24h || 0;
        const MAX_GMAIL_SAFE_LIMIT = 480; // Margin aman sebelum Google menolak

        if (sent24h >= MAX_GMAIL_SAFE_LIMIT) {
          circuitBreakerUntil = Date.now() + 60 * 60 * 1000; // Jeda 1 jam
          circuitBreakerReason = `Kuota harian Gmail mendekati batas (${sent24h}/${MAX_GMAIL_SAFE_LIMIT} dalam 24 jam). Menunda antrean demi mencegah banned Google.`;
          console.warn(`[GMAIL_ANTI_BAN] ${circuitBreakerReason}`);
          await client.query('COMMIT;');
          return 0;
        }
      }

      // 5. Ambil antrean email yang siap dikirim (maksimal 5 item per batch)
      const query = `
        SELECT 
          o.id, o.certificate_id, o.recipient_email, o.recipient_name,
          o.subject, o.body_html, o.body_text, o.status, o.attempts,
          o.max_attempts, o.last_error, o.next_retry_at, o.created_at,
          o.email_type, o.session_id, o.student_id,
          sp.identifier, c.certificate_no
        FROM email_outbox o
        LEFT JOIN certificates c ON c.id = o.certificate_id
        LEFT JOIN results r ON r.id = c.result_id
        LEFT JOIN attempts a ON a.id = r.attempt_id
        LEFT JOIN session_enrollments se ON se.id = a.enrollment_id
        LEFT JOIN student_profiles sp ON sp.user_id = COALESCE(o.student_id, se.student_id)
        WHERE o.status = 'pending'
          AND o.next_retry_at <= now()
        ORDER BY o.created_at ASC
        LIMIT 5
        FOR UPDATE OF o SKIP LOCKED;
      `;

      const { rows } = await client.query(query);

      // Kunci status menjadi 'sending'
      if (rows.length > 0) {
        const ids = rows.map((r: any) => r.id);
        await client.query(
          `UPDATE email_outbox SET status = 'sending' WHERE id = ANY($1::uuid[]);`,
          [ids]
        );
      }

      await client.query('COMMIT;');

      if (rows.length === 0) return 0;

      let processedCount = 0;
      const baseDelayMs = Math.max(3000, smtp.delay_between_emails_ms || 3500);

      for (const item of rows as EmailOutboxItem[]) {
        const sendResult = await sendOutboxEmail(item, smtp);
        processedCount++;

        // 6. Tangani Circuit Breaker jika Google merespons limit
        if (sendResult.isQuotaError) {
          circuitBreakerUntil = Date.now() + 6 * 3600 * 1000; // Jeda 6 jam
          circuitBreakerReason = 'Google SMTP 550 5.4.5: Kuota pengiriman harian akun Gmail telah tercapai.';
          console.warn(`[GMAIL_CIRCUIT_BREAKER] ${circuitBreakerReason} Menghentikan sisa batch.`);
          break;
        }

        if (sendResult.isRateLimitError) {
          circuitBreakerUntil = Date.now() + 15 * 60 * 1000; // Jeda 15 menit
          circuitBreakerReason = 'Google SMTP 421: Rate limit / koneksi terlalu cepat terdeteksi.';
          console.warn(`[GMAIL_CIRCUIT_BREAKER] ${circuitBreakerReason} Menghentikan sisa batch.`);
          break;
        }

        // 7. Jeda Anti-Spam dengan Randomized Jitter (Menghindari Pola Bot)
        if (processedCount < rows.length) {
          const jitter = Math.floor(Math.random() * 2000); // 0 - 2000ms jitter
          const delay = baseDelayMs + jitter;
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }

      return processedCount;
    } catch (dbErr) {
      if (client) {
        await client.query('ROLLBACK;').catch(() => {});
      }
      console.error('[EMAIL_QUEUE_JOB] Kesalahan query antrean:', dbErr);
      return 0;
    } finally {
      if (client) {
        client.release();
      }
    }
  } finally {
    isBatchRunning = false;

    // Jika ada trigger tambahan yang masuk saat batch sedang berjalan, jadwalkan batch berikutnya
    if (nextBatchRequested && Date.now() >= circuitBreakerUntil) {
      nextBatchRequested = false;
      setTimeout(() => {
        processEmailOutboxBatch().catch(() => {});
      }, 1000);
    }
  }
}

/**
 * Menjalankan background worker antrean email dengan interval tertentu.
 */
export function startEmailQueueWorker(intervalMs: number = 4000): () => void {
  const timer = setInterval(async () => {
    try {
      const count = await processEmailOutboxBatch();
      if (count > 0) {
        console.log(`[EMAIL_QUEUE_JOB] Berhasil memproses ${count} email sertifikat.`);
      }
    } catch (err) {
      console.error('[EMAIL_QUEUE_JOB] Error di loop worker:', err);
    }
  }, intervalMs);

  return () => {
    clearInterval(timer);
    console.log('[EMAIL_QUEUE_JOB] Worker antrean email dihentikan.');
  };
}
