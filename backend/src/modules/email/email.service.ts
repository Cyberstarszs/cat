import nodemailer, { Transporter } from 'nodemailer';
import { PoolClient } from 'pg';
import { pool } from '../../db/connection.js';
import { env } from '../../config/env.js';
import { getSmtpSettings, getInstitutionSettings, SmtpSettings } from '../settings/settings.service.js';
import { generateCertificatePDFBuffer } from '../certificates/certificates.service.js';
import { generateNumeric6DigitPassword, hashPassword } from '../../lib/hash.js';

export interface EmailOutboxItem {
  id: string;
  certificate_id?: string | null;
  recipient_email: string;
  recipient_name: string;
  subject: string;
  body_html: string;
  body_text: string;
  status: 'pending' | 'sending' | 'sent' | 'failed';
  attempts: number;
  max_attempts: number;
  last_error?: string | null;
  next_retry_at: string;
  sent_at?: string | null;
  created_at: string;
  // Extra fields from join & session credentials
  email_type?: 'certificate' | 'session_credentials';
  session_id?: string | null;
  student_id?: string | null;
  identifier?: string;
  certificate_no?: string;
}

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

/**
 * Memasukkan email sertifikat mahasiswa ke antrean outbox (Idempoten).
 * Tidak memblokir pengerjaan ujian ataupun proses penerbitan sertifikat.
 */
export async function queueCertificateEmail(
  certificateId: string,
  client?: PoolClient
): Promise<string | null> {
  const executor = client || pool;

  const query = `
    SELECT 
      c.id AS certificate_id, c.certificate_no, c.verification_code,
      r.score,
      sp.full_name AS student_name, sp.identifier,
      u.email,
      e.title AS exam_title,
      s.name AS session_name
    FROM certificates c
    JOIN results r ON r.id = c.result_id
    JOIN attempts a ON a.id = r.attempt_id
    JOIN session_enrollments se ON se.id = a.enrollment_id
    JOIN users u ON u.id = se.student_id
    JOIN student_profiles sp ON sp.user_id = u.id
    JOIN exam_sessions s ON s.id = se.session_id
    JOIN exams e ON e.id = s.exam_id
    WHERE c.id = $1 AND c.status = 'valid';
  `;

  const { rows } = await executor.query(query, [certificateId]);
  if (rows.length === 0) return null;

  const data = rows[0];
  const recipientEmail = data.email?.trim();
  if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
    console.warn(`[EMAIL_QUEUE] Dilewati: Mahasiswa ${data.student_name} (${data.identifier}) tidak memiliki format email valid (${recipientEmail}).`);
    return null;
  }

  const institution = await getInstitutionSettings();
  const verifyUrl = `${env.BASE_URL.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '')}/verify/${data.verification_code}`;

  const subject = `[${institution.cert_no_prefix || 'CAT FIA UNIRA'}] Sertifikat Kelulusan Uji Kompetensi - ${data.student_name} (${data.identifier})`;

  // HTML Body dengan inline CSS & table layout anti-spam (kompatibel penuh dengan seluruh versi Gmail web & mobile)
  const bodyHtml = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 20px 10px; background-color: #f6f3f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #24212b;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="table-layout: fixed;">
    <tr>
      <td align="center">
        <!-- Container Box -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5dfea; overflow: hidden; box-shadow: 0 4px 14px rgba(53,33,72,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #432468; background: linear-gradient(135deg, #352148 0%, #583682 60%, #6e46a3 100%); padding: 32px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0 0 6px 0; font-size: 19px; font-weight: 700; letter-spacing: 0.5px; color: #ffffff;">SERTIFIKAT KELULUSAN UJI KOMPETENSI</h1>
              <p style="margin: 0; font-size: 13px; opacity: 0.92; color: #f2eefa;">${institution.faculty_name} — ${institution.university_name}</p>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 28px 24px;">
              <div style="font-size: 15px; font-weight: 700; margin-bottom: 12px; color: #24212b;">Yth. Saudara/i ${data.student_name},</div>
              <p style="font-size: 13.5px; line-height: 1.6; color: #524d5b; margin: 0 0 20px 0;">
                Selamat! Anda telah dinyatakan <strong style="color: #287a58;">LULUS</strong> pada pelaksanaan Uji Kompetensi Berbasis Komputer (CAT). 
                Berikut rincian kelulusan dan dokumen sertifikat resmi Anda:
              </p>

              <!-- Credentials Table Info -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #faf9fc; border: 1px solid #eae2f5; border-radius: 8px; margin: 0 0 24px 0; font-size: 13px;">
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Nama Lengkap</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #24212b; text-align: right; border-bottom: 1px dashed #e6e0ee;">${data.student_name}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">NIM / No. Identitas</td>
                  <td style="padding: 10px 16px; font-weight: 700; font-family: monospace; color: #24212b; text-align: right; border-bottom: 1px dashed #e6e0ee;">${data.identifier}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Paket Ujian</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #24212b; text-align: right; border-bottom: 1px dashed #e6e0ee;">${data.exam_title}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Sesi Ujian</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #24212b; text-align: right; border-bottom: 1px dashed #e6e0ee;">${data.session_name}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Nilai Akhir</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #287a58; font-size: 15px; text-align: right; border-bottom: 1px dashed #e6e0ee;">${data.score} / 100</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Nomor Sertifikat</td>
                  <td style="padding: 10px 16px; font-weight: 700; font-family: monospace; color: #583682; text-align: right; border-bottom: 1px dashed #e6e0ee;">${data.certificate_no}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; font-weight: 500;">Status Kelulusan</td>
                  <td style="padding: 10px 16px; text-align: right;">
                    <span style="display: inline-block; background-color: #eaf4ef; color: #287a58; padding: 4px 10px; border-radius: 20px; font-weight: 700; font-size: 12px;">LULUS KOMPETEN</span>
                  </td>
                </tr>
              </table>

              <p style="font-size: 13px; line-height: 1.6; color: #524d5b; margin: 0 0 20px 0;">
                Dokumen resmi sertifikat PDF bertanda tangan digital dan dilengkapi QR Code resmi telah dilampirkan langsung pada email ini. 
                Anda dan pihak terkait dapat memverifikasi keabsahan dokumen secara publik melalui tombol berikut:
              </p>

              <!-- Action Button -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 20px 0 10px 0;">
                <tr>
                  <td align="center">
                    <a href="${verifyUrl}" target="_blank" style="display: inline-block; background-color: #583682; color: #ffffff !important; text-decoration: none; padding: 13px 28px; border-radius: 6px; font-size: 13px; font-weight: 700; letter-spacing: 0.3px;">
                      Verifikasi Keaslian Sertifikat &rarr;
                    </a>
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f7f4fa; border-top: 1px solid #e7e0ec; padding: 20px 24px; text-align: center; font-size: 11.5px; color: #7f788b; line-height: 1.6;">
              <div style="font-weight: 600; color: #524d5b;">Sistem Uji Kompetensi LOGIC: Leadership, Governance, Innovation, & Connectifity</div>
              <div>${institution.faculty_name} — ${institution.university_name}</div>
              <div style="margin-top: 4px;">Alamat: Jl. Raya Panglegur KM 3.5, Pamekasan, Jawa Timur</div>
              <div style="font-size: 10.5px; color: #9f97ab; margin-top: 10px; border-top: 1px dashed #e0d7e6; padding-top: 8px;">
                Email transaksional ini dikirimkan secara otomatis oleh sistem akademik. Harap tidak membalas langsung ke email ini.
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();

  // Plain-text alternative (Wajib untuk rasio spam filter yang sehat)
  const bodyText = `
SERTIFIKAT KELULUSAN UJI KOMPETENSI
${institution.faculty_name} — ${institution.university_name}
===============================================================

Yth. Saudara/i ${data.student_name},

Selamat! Anda telah dinyatakan LULUS pada ujian kompetensi CAT.
Rincian Sertifikat Anda:
- Nama: ${data.student_name}
- NIM / Identitas: ${data.identifier}
- Ujian: ${data.exam_title}
- Sesi Ujian: ${data.session_name}
- Skor Akhir: ${data.score} / 100
- Nomor Sertifikat: ${data.certificate_no}
- Status: LULUS KOMPETEN

Dokumen sertifikat resmi dalam format PDF telah dilampirkan pada email ini.
Verifikasi keabsahan sertifikat dapat diakses melalui tautan resmi berikut:
${verifyUrl}

===============================================================
LOGIC: Leadership, Governance, Innovation, & Connectifity • FIA Universitas Madura
(Email transaksional ini dikirimkan otomatis oleh sistem akademik)
  `.trim();

  const insertQuery = `
    INSERT INTO email_outbox (
      certificate_id, recipient_email, recipient_name,
      subject, body_html, body_text, status, attempts, next_retry_at
    )
    VALUES ($1, $2, $3, $4, $5, $6, 'pending', 0, now())
    ON CONFLICT DO NOTHING
    RETURNING id;
  `;

  const { rows: inserted } = await executor.query(insertQuery, [
    certificateId,
    recipientEmail,
    data.student_name,
    subject,
    bodyHtml,
    bodyText,
  ]);

  if (inserted.length > 0) {
    console.log(`[EMAIL_QUEUE] Berhasil mengantrekan sertifikat ${data.certificate_no} untuk ${recipientEmail}`);
    // Trigger pemrosesan antrean segera secara asinkron tanpa memblokir request pengerjaan ujian
    import('../../jobs/email-queue.job.js')
      .then(({ processEmailOutboxBatch }) => processEmailOutboxBatch())
      .catch((err) => console.error('[EMAIL_QUEUE] Immediate outbox process error:', err));
    return inserted[0].id;
  }

  return null;
}

/**
 * Memasukkan email kredensial & jadwal sesi mahasiswa ke antrean outbox (Anti-Spam & Idempoten).
 * Tidak memblokir alur penambahan peserta (asinkron).
 */
export async function queueSessionCredentialsBatch(
  sessionId: string,
  studentIds: string[],
  client?: PoolClient
): Promise<number> {
  if (!studentIds || studentIds.length === 0) return 0;
  const executor = client || pool;

  // 1. Ambil data sesi & paket ujian
  const sessionRes = await executor.query(
    `SELECT s.id, s.name, s.code, s.starts_at, s.ends_at,
            e.title AS exam_title, e.duration_minutes
     FROM exam_sessions s
     JOIN exams e ON e.id = s.exam_id
     WHERE s.id = $1;`,
    [sessionId]
  );
  if (sessionRes.rows.length === 0) return 0;
  const session = sessionRes.rows[0];

  // 2. Ambil data profil mahasiswa & akun login
  const studentsRes = await executor.query(
    `SELECT sp.user_id, sp.identifier, sp.full_name, sp.initial_password, u.email
     FROM student_profiles sp
     JOIN users u ON u.id = sp.user_id
     WHERE sp.user_id = ANY($1::uuid[]) AND u.deleted_at IS NULL;`,
    [studentIds]
  );

  const institution = await getInstitutionSettings();
  const loginUrl = `${env.BASE_URL.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '')}/login`;

  const formatWib = (dateStr: string) => {
    try {
      return new Intl.DateTimeFormat('id-ID', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Jakarta',
      }).format(new Date(dateStr)) + ' WIB';
    } catch {
      return dateStr;
    }
  };

  const scheduleText = `${formatWib(session.starts_at)} s/d ${formatWib(session.ends_at)}`;
  let queuedCount = 0;

  for (const st of studentsRes.rows) {
    const recipientEmail = st.email?.trim();
    if (!recipientEmail || !EMAIL_REGEX.test(recipientEmail)) {
      console.warn(`[EMAIL_QUEUE] Kredensial dilewati: ${st.full_name} (${st.identifier}) tidak memiliki format email valid (${recipientEmail}).`);
      continue;
    }

    // Pastikan kata sandi selalu ada & sinkron
    let passwordToUse = st.initial_password;
    if (!passwordToUse) {
      passwordToUse = generateNumeric6DigitPassword();
      const pwdHash = await hashPassword(passwordToUse);
      await executor.query(
        `UPDATE student_profiles SET initial_password = $1 WHERE user_id = $2;`,
        [passwordToUse, st.user_id]
      );
      await executor.query(
        `UPDATE users SET password_hash = $1 WHERE id = $2;`,
        [pwdHash, st.user_id]
      );
    }

    const subject = `[CAT FIA UNIRA] Jadwal & Akun Login Ujian: ${session.name} - ${st.full_name} (${st.identifier})`;

    // HTML Body dengan layout anti-spam profesional
    const bodyHtml = `
<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${subject}</title>
</head>
<body style="margin: 0; padding: 20px 10px; background-color: #f6f3f9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #24212b;">
  <table border="0" cellpadding="0" cellspacing="0" width="100%" style="table-layout: fixed;">
    <tr>
      <td align="center">
        <!-- Container Box -->
        <table border="0" cellpadding="0" cellspacing="0" width="100%" style="max-width: 620px; background-color: #ffffff; border-radius: 12px; border: 1px solid #e5dfea; overflow: hidden; box-shadow: 0 4px 14px rgba(53,33,72,0.06);">
          
          <!-- Header -->
          <tr>
            <td style="background-color: #432468; background: linear-gradient(135deg, #352148 0%, #583682 60%, #6e46a3 100%); padding: 30px 24px; text-align: center; color: #ffffff;">
              <h1 style="margin: 0 0 6px 0; font-size: 18px; font-weight: 700; letter-spacing: 0.5px; color: #ffffff;">JADWAL & AKUN LOGIN UJIAN CAT</h1>
              <p style="margin: 0; font-size: 13px; opacity: 0.92; color: #f2eefa;">${institution.faculty_name} — ${institution.university_name}</p>
            </td>
          </tr>

          <!-- Content Body -->
          <tr>
            <td style="padding: 28px 24px;">
              <div style="font-size: 15px; font-weight: 700; margin-bottom: 12px; color: #24212b;">Yth. Saudara/i ${st.full_name},</div>
              <p style="font-size: 13.5px; line-height: 1.6; color: #524d5b; margin: 0 0 20px 0;">
                Anda telah resmi terdaftar sebagai peserta pelaksanaan <strong>Uji Kompetensi Berbasis Komputer (CAT)</strong>. 
                Simpan informasi jadwal dan akun login di bawah ini untuk mengakses sistem ujian:
              </p>

              <!-- Session Details Table -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="background-color: #faf9fc; border: 1px solid #eae2f5; border-radius: 8px; margin: 0 0 20px 0; font-size: 13px;">
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Paket Ujian</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #24212b; text-align: right; border-bottom: 1px dashed #e6e0ee;">${session.exam_title}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Sesi Ujian</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #583682; text-align: right; border-bottom: 1px dashed #e6e0ee;">${session.name} (${session.code})</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; border-bottom: 1px dashed #e6e0ee; font-weight: 500;">Waktu Pelaksanaan</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #0f172a; text-align: right; border-bottom: 1px dashed #e6e0ee;">${scheduleText}</td>
                </tr>
                <tr>
                  <td style="padding: 10px 16px; color: #625c6e; font-weight: 500;">Lokasi / Ruang</td>
                  <td style="padding: 10px 16px; font-weight: 700; color: #24212b; text-align: right;">Lab Komputer FIA</td>
                </tr>
              </table>

              <!-- Credential Highlight Box -->
              <div style="background-color: #f6f3fa; border: 1.5px solid #d8cde6; border-radius: 8px; padding: 18px 20px; margin: 0 0 24px 0; text-align: center;">
                <div style="font-size: 11px; font-weight: 700; color: #583682; text-transform: uppercase; letter-spacing: 1px; margin-bottom: 8px;">Kredensial Login Resmi Peserta</div>
                
                <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 0 auto; max-width: 380px; text-align: left;">
                  <tr>
                    <td style="padding: 6px 10px; font-size: 13px; color: #595562;">Username / NIM:</td>
                    <td style="padding: 6px 10px; font-size: 15px; font-weight: 700; font-family: monospace; color: #24212b; text-align: right;">${st.identifier}</td>
                  </tr>
                  <tr>
                    <td style="padding: 6px 10px; font-size: 13px; color: #595562;">Kata Sandi / Password:</td>
                    <td style="padding: 6px 10px; font-size: 18px; font-weight: 700; font-family: monospace; letter-spacing: 2px; color: #583682; text-align: right;">${passwordToUse}</td>
                  </tr>
                </table>

                <div style="font-size: 11px; color: #7f788b; margin-top: 10px;">
                  Gunakan NIM dan kata sandi di atas untuk login ke portal ujian.
                </div>
              </div>

              <!-- Action Button -->
              <table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin: 10px 0 25px 0;">
                <tr>
                  <td align="center">
                    <a href="${loginUrl}" target="_blank" style="display: inline-block; background-color: #583682; color: #ffffff !important; text-decoration: none; padding: 13px 28px; border-radius: 6px; font-size: 13.5px; font-weight: 700; letter-spacing: 0.3px;">
                      Masuk ke Portal Ujian CAT &rarr;
                    </a>
                  </td>
                </tr>
              </table>

              <!-- Rules & Guidelines -->
              <div style="background-color: #fff9ea; border-left: 3px solid #d97706; padding: 12px 16px; border-radius: 4px; font-size: 12px; line-height: 1.6; color: #78350f;">
                <strong>Tata Tertib Peserta:</strong>
                <ul style="margin: 6px 0 0 0; padding-left: 18px;">
                  <li>Hadir di laboratorium ujian paling lambat 15 menit sebelum sesi dimulai.</li>
                  <li>Membawa Kartu Tanda Mahasiswa (KTM) atau identitas resmi lainnya.</li>
                  <li>Kata sandi bersifat rahasia dan tidak diperkenankan dipindahtangankan.</li>
                </ul>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #f7f4fa; border-top: 1px solid #e7e0ec; padding: 20px 24px; text-align: center; font-size: 11.5px; color: #7f788b; line-height: 1.6;">
              <div style="font-weight: 600; color: #524d5b;">Sistem Uji Kompetensi LOGIC: Leadership, Governance, Innovation, & Connectifity</div>
              <div>${institution.faculty_name} — ${institution.university_name}</div>
              <div style="margin-top: 4px;">Alamat: Jl. Raya Panglegur KM 3.5, Pamekasan, Jawa Timur</div>
              <div style="font-size: 10.5px; color: #9f97ab; margin-top: 10px; border-top: 1px dashed #e0d7e6; padding-top: 8px;">
                Email transaksional resmi ini dikirimkan otomatis oleh sistem akademik.
              </div>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>
    `.trim();

    // Plain-text alternative
    const bodyText = `
JADWAL & AKUN LOGIN UJIAN CAT
${institution.faculty_name} — ${institution.university_name}
===============================================================

Yth. Saudara/i ${st.full_name},

Anda telah terdaftar sebagai peserta Uji Kompetensi Berbasis Komputer (CAT).
Berikut rincian jadwal dan akun kredensial Anda:

Rincian Ujian:
- Paket Ujian: ${session.exam_title}
- Sesi Ujian: ${session.name} (${session.code})
- Waktu Pelaksanaan: ${scheduleText}
- Lokasi / Ruang: Lab Komputer FIA

Kredensial Login:
- Username / NIM: ${st.identifier}
- Kata Sandi / Password: ${passwordToUse}
- Tautan Portal Login: ${loginUrl}

Tata Tertib:
1. Hadir di lab komputer 15 menit sebelum sesi dimulai.
2. Membawa KTM / kartu identitas resmi.
3. Jagalah kerahasiaan kata sandi Anda.

===============================================================
LOGIC • FIA Universitas Madura
(Email transaksional resmi dari sistem akademik)
    `.trim();

    const insertQuery = `
      INSERT INTO email_outbox (
        session_id, student_id, email_type,
        recipient_email, recipient_name,
        subject, body_html, body_text, status, attempts, next_retry_at
      )
      VALUES ($1, $2, 'session_credentials', $3, $4, $5, $6, $7, 'pending', 0, now())
      ON CONFLICT (session_id, student_id) WHERE email_type = 'session_credentials'
      DO UPDATE SET
        recipient_email = EXCLUDED.recipient_email,
        recipient_name = EXCLUDED.recipient_name,
        subject = EXCLUDED.subject,
        body_html = EXCLUDED.body_html,
        body_text = EXCLUDED.body_text,
        status = 'pending',
        attempts = 0,
        next_retry_at = now()
      RETURNING id;
    `;

    const { rows: inserted } = await executor.query(insertQuery, [
      sessionId,
      st.user_id,
      recipientEmail,
      st.full_name,
      subject,
      bodyHtml,
      bodyText,
    ]);

    if (inserted.length > 0) {
      queuedCount++;
    }
  }

  if (queuedCount > 0) {
    console.log(`[EMAIL_QUEUE] Berhasil mengantrekan ${queuedCount} email kredensial untuk sesi ${session.name}`);
    import('../../jobs/email-queue.job.js')
      .then(({ processEmailOutboxBatch }) => processEmailOutboxBatch())
      .catch((err) => console.error('[EMAIL_QUEUE] Immediate credentials outbox process error:', err));
  }

  return queuedCount;
}

let cachedTransporter: Transporter | null = null;
let lastSmtpConfigKey = '';

/**
 * Membuat nodemailer transporter berdasarkan pengaturan SMTP institusi (Singleton/Pooled)
 */
export function createSmtpTransporter(smtp: SmtpSettings) {
  if (!smtp.host || !smtp.user || !smtp.pass) {
    return null; // Mock / Dev mode fallback
  }

  const passClean = smtp.pass.replace(/\s+/g, '');
  const configKey = `${smtp.host}:${smtp.port}:${smtp.secure}:${smtp.user.trim()}:${passClean}`;

  if (cachedTransporter && lastSmtpConfigKey === configKey) {
    return cachedTransporter;
  }

  if (cachedTransporter) {
    try {
      cachedTransporter.close();
    } catch {
      // ignore
    }
    cachedTransporter = null;
  }

  cachedTransporter = nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port || 587,
    secure: smtp.secure || false,
    auth: {
      user: smtp.user.trim(),
      pass: passClean,
    },
    pool: true,
    maxConnections: 3,
    maxMessages: 50,
    rateDelta: 60000,
    rateLimit: smtp.rate_limit_per_minute || 20,
    tls: {
      rejectUnauthorized: false, // Memudahkan kompatibilitas server email internal kampus
    },
  });

  lastSmtpConfigKey = configKey;
  return cachedTransporter;
}

export interface SendEmailResult {
  success: boolean;
  error?: string;
  isQuotaError?: boolean;
  isRateLimitError?: boolean;
  isBadRecipient?: boolean;
}

/**
 * Mengirim satu item email outbox (baik sertifikat dengan PDF maupun kredensial login sesi)
 */
export async function sendOutboxEmail(
  item: EmailOutboxItem,
  smtp: SmtpSettings
): Promise<SendEmailResult> {
  try {
    let attachments: any[] = [];

    // Jika tipe email adalah sertifikat dan memiliki certificate_id, generate buffer PDF sertifikat
    if (item.certificate_id) {
      const pdfBuffer = await generateCertificatePDFBuffer(item.certificate_id, env.BASE_URL);
      attachments = [
        {
          filename: `Sertifikat_CAT_${item.identifier || 'FIA'}.pdf`,
          content: pdfBuffer,
          contentType: 'application/pdf',
          contentDisposition: 'attachment',
        },
      ];
    }

    // Transporter SMTP (Pooled)
    const transporter = createSmtpTransporter(smtp);

    const cleanFromName = (smtp.from_name || 'CAT FIA UNIRA').replace(/^"+|"+$/g, '').trim();
    const senderEmail = (smtp.from_email && smtp.from_email.includes('@')) ? smtp.from_email.trim() : smtp.user.trim();
    const fromAddress = `"${cleanFromName}" <${senderEmail}>`;

    if (!transporter) {
      // Mock Mode: jika SMTP belum dikonfigurasi password-nya
      console.log(`[EMAIL_WORKER][MOCK] Mengirim email (${item.email_type || 'sertifikat'}) ke ${item.recipient_email} (${item.subject})`);
      await new Promise((r) => setTimeout(r, 400));

      await pool.query(
        `UPDATE email_outbox
         SET status = 'sent', sent_at = now(), last_error = NULL
         WHERE id = $1;`,
        [item.id]
      );
      return { success: true };
    }

    // Kirim via SMTP asli dengan header transaksional anti-spam
    const domain = senderEmail.split('@')[1] || 'gmail.com';
    const messageId = `<${item.email_type || 'outbox'}-${item.id}-${Date.now()}@${domain}>`;
    const entityRef = item.certificate_id
      ? `CERT-${item.certificate_id}`
      : `SESSION-${item.session_id || item.id}`;

    await transporter.sendMail({
      from: fromAddress,
      to: `"${item.recipient_name}" <${item.recipient_email}>`,
      replyTo: `"${cleanFromName}" <${senderEmail}>`,
      envelope: {
        from: senderEmail,
        to: [item.recipient_email],
      },
      messageId,
      subject: item.subject,
      text: item.body_text,
      html: item.body_html,
      headers: {
        'Auto-Submitted': 'auto-generated',
        'X-Auto-Response-Suppress': 'OOF, AutoReply',
        'X-Entity-Ref-ID': entityRef,
      },
      attachments,
    });

    await pool.query(
      `UPDATE email_outbox
       SET status = 'sent', sent_at = now(), last_error = NULL
       WHERE id = $1;`,
      [item.id]
    );

    console.log(`[EMAIL_WORKER] Berhasil mengirim email (${item.email_type || 'outbox'}) ke ${item.recipient_email}`);
    return { success: true };
  } catch (err: any) {
    const errorMsg = err?.message || String(err);
    console.error(`[EMAIL_WORKER] Gagal mengirim email outbox ${item.id} ke ${item.recipient_email}:`, errorMsg);

    const isQuotaError = /daily.*limit|limit.*exceeded|550 5\.4\.5/i.test(errorMsg);
    const isRateLimitError = /rate.*limit|too many|421|try again later|concurrent/i.test(errorMsg);
    const isBadRecipient = /user unknown|no such user|550 5\.1\.1|invalid recipient|mailbox unavailable/i.test(errorMsg);

    let delaySeconds = 60;
    let newStatus = 'pending';
    let nextAttempts = item.attempts + 1;

    if (isBadRecipient) {
      // Email alamat penerima tidak valid di server tujuan (Hard Bounce)
      // Wajib hentikan retry seketika untuk menjaga reputasi domain / anti-bounce penalty Google
      newStatus = 'failed';
      nextAttempts = item.max_attempts;
      delaySeconds = 86400;
    } else if (isQuotaError) {
      // Kuota harian 500 Google tercapai: jeda 6 jam
      delaySeconds = 6 * 3600;
      newStatus = 'pending';
    } else if (isRateLimitError) {
      // Burst rate limit: jeda 15 menit
      delaySeconds = 15 * 60;
      newStatus = 'pending';
    } else {
      // Error transient biasa: exponential backoff teratur
      delaySeconds = Math.min(1800, Math.pow(2, nextAttempts) * 15);
      newStatus = nextAttempts >= item.max_attempts ? 'failed' : 'pending';
    }

    await pool.query(
      `UPDATE email_outbox
       SET status = $1,
           attempts = $2,
           last_error = $3,
           next_retry_at = now() + ($4 || ' seconds')::interval
       WHERE id = $5;`,
      [newStatus, nextAttempts, errorMsg.substring(0, 500), delaySeconds, item.id]
    );

    return { 
      success: false, 
      error: errorMsg,
      isQuotaError,
      isRateLimitError,
      isBadRecipient,
    };
  }
}

/**
 * Uji coba koneksi SMTP (Dipanggil dari panel Admin Settings)
 */
export async function testSmtpConnection(
  smtp: SmtpSettings,
  testRecipient?: string
): Promise<{ success: boolean; message: string }> {
  if (!smtp.host || !smtp.user || !smtp.pass) {
    return {
      success: false,
      message: 'Konfigurasi SMTP belum lengkap. Masukkan host, user, dan password SMTP kampus terlebih dahulu.',
    };
  }

  const transporter = createSmtpTransporter(smtp);
  if (!transporter) {
    return { success: false, message: 'Gagal menginisialisasi modul SMTP transporter.' };
  }

  try {
    // 1. Verifikasi koneksi & handshake autentikasi
    await transporter.verify();

    // 2. Jika ada alamat penerima uji coba, kirim email test
    if (testRecipient && testRecipient.includes('@')) {
      const cleanFromName = (smtp.from_name || 'CAT FIA UNIRA').replace(/^"+|"+$/g, '').trim();
      const senderEmail = (smtp.from_email && smtp.from_email.includes('@')) ? smtp.from_email.trim() : smtp.user.trim();
      const fromAddress = `"${cleanFromName}" <${senderEmail}>`;

      await transporter.sendMail({
        from: fromAddress,
        to: testRecipient.trim(),
        replyTo: `"${cleanFromName}" <${senderEmail}>`,
        subject: '[TEST] Uji Koneksi Pengiriman Email CAT FIA UNIRA',
        text: 'Ini adalah email uji coba untuk memverifikasi bahwa server SMTP kampus telah terkonfigurasi dengan benar.',
        html: `
          <div style="font-family: sans-serif; padding: 20px; color: #24212b;">
            <h2 style="color: #583682;">Koneksi SMTP Berhasil!</h2>
            <p>Pengaturan email kampus untuk pengiriman sertifikat LOGIC: Leadership, Governance, Innovation, & Connectifity Fakultas Ilmu Administrasi (FIA) Universitas Madura telah aktif dan berjalan normal.</p>
            <p style="font-size: 12px; color: #8e859b;">Waktu Pengujian: ${new Date().toLocaleString('id-ID')}</p>
          </div>
        `,
        headers: {
          'Auto-Submitted': 'auto-generated',
          'X-Auto-Response-Suppress': 'OOF, AutoReply',
        },
      });
      return {
        success: true,
        message: `Koneksi SMTP terhubung dan email uji coba berhasil dikirimkan ke ${testRecipient}!`,
      };
    }

    return {
      success: true,
      message: 'Koneksi ke server SMTP kampus berhasil diverifikasi (Handshake Sukses)!',
    };
  } catch (err: any) {
    return {
      success: false,
      message: `Gagal menghubungkan ke server SMTP: ${err?.message || String(err)}`,
    };
  }
}
