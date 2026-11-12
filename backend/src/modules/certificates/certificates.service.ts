import { PoolClient } from 'pg';
import PDFDocument from 'pdfkit';
import QRCode from 'qrcode';
import { pool } from '../../db/connection.js';
import { AppError } from '../../lib/errors.js';
import { generateVerificationCode } from '../../lib/hash.js';
import { logAudit } from '../audit/audit.service.js';
import { getInstitutionSettings } from '../settings/settings.service.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function getTemplateImagePath(): string | null {
  const candidates = [
    path.resolve(process.cwd(), 'frontend/src/assets/templete_sertifikat.jpg'),
    path.resolve(process.cwd(), '../frontend/src/assets/templete_sertifikat.jpg'),
    path.resolve(__dirname, '../../../../frontend/src/assets/templete_sertifikat.jpg'),
    path.resolve(__dirname, '../../../frontend/src/assets/templete_sertifikat.jpg'),
    path.resolve(process.cwd(), 'backend/image/template/templete_sertifikat.jpg'),
    path.resolve(process.cwd(), 'image/template/templete_sertifikat.jpg'),
    path.resolve(process.cwd(), '../backend/image/template/templete_sertifikat.jpg'),
    path.resolve(__dirname, '../../../image/template/templete_sertifikat.jpg'),
    path.resolve(__dirname, '../../../../image/template/templete_sertifikat.jpg'),
  ];
  for (const c of candidates) {
    if (fs.existsSync(c)) return c;
  }
  return null;
}

export async function generateCertificateNumber(client: PoolClient, year: number): Promise<string> {
  let certNo = '';
  let attempts = 0;
  while (attempts < 20) {
    attempts++;
    const { rows } = await client.query(
      `INSERT INTO certificate_counters (year, last_seq)
       VALUES ($1, 1)
       ON CONFLICT (year) DO UPDATE
       SET last_seq = certificate_counters.last_seq + 1
       RETURNING last_seq;`,
      [year]
    );

    const seq = rows[0].last_seq;
    const seqFormatted = String(seq).padStart(4, '0');
    certNo = `CERT-${year}-${seqFormatted}`;

    // Pastikan nomor sertifikat belum pernah terpakai (cegah bentrok dengan data seed/manual)
    const { rows: check } = await client.query(
      `SELECT 1 FROM certificates WHERE certificate_no = $1;`,
      [certNo]
    );
    if (check.length === 0) {
      break;
    }
  }
  return certNo;
}

export async function issueCertificateForResult(
  resultId: string,
  adminActorId?: string | null,
  client?: PoolClient,
  actorRole: 'admin' | 'student' | 'mahasiswa' | 'umum' = 'admin'
): Promise<any> {
  const executor = client || pool;

  // Verifikasi apakah hasil benar-benar ada dan lulus (passed = true, INV-09)
  const { rows: resRows } = await executor.query(
    `SELECT passed, status FROM results WHERE id = $1;`,
    [resultId]
  );
  if (resRows.length === 0) {
    throw new AppError('NOT_FOUND', 'Hasil ujian tidak ditemukan.');
  }
  if (!resRows[0].passed) {
    throw new AppError('FORBIDDEN', 'Sertifikat hanya dapat diterbitkan untuk peserta yang lulus.');
  }

  // Cek apakah sertifikat sudah ada untuk result_id ini (idempoten & hindari constraint violation)
  const { rows: existing } = await executor.query(
    `SELECT * FROM certificates WHERE result_id = $1;`,
    [resultId]
  );
  if (existing.length > 0) {
    if (existing[0].status === 'valid') {
      try {
        const { queueCertificateEmail } = await import('../email/email.service.js');
        await queueCertificateEmail(existing[0].id, client);
      } catch (emailErr) {
        console.error('[CERTIFICATE] Gagal mengantrekan pengiriman email sertifikat:', emailErr);
      }
      return existing[0];
    }
    // Jika sertifikat sebelumnya pernah dicabut, reaktivasi statusnya tanpa melanggar UNIQUE (result_id)
    const { rows: reactivated } = await executor.query(
      `UPDATE certificates
       SET status = 'valid',
           revoked_at = NULL,
           revoked_reason = NULL,
           revoke_source = NULL,
           issued_at = now()
       WHERE id = $1
       RETURNING *;`,
      [existing[0].id]
    );
    try {
      const { queueCertificateEmail } = await import('../email/email.service.js');
      await queueCertificateEmail(reactivated[0].id, client);
    } catch (emailErr) {
      console.error('[CERTIFICATE] Gagal mengantrekan pengiriman email sertifikat:', emailErr);
    }
    return reactivated[0];
  }

  // Dapatkan tahun saat ini
  const year = new Date().getFullYear();
  let certNo: string;

  if (client) {
    certNo = await generateCertificateNumber(client, year);
  } else {
    const c = await pool.connect();
    try {
      await c.query('BEGIN;');
      certNo = await generateCertificateNumber(c, year);
      await c.query('COMMIT;');
    } catch (err) {
      await c.query('ROLLBACK;');
      throw err;
    } finally {
      c.release();
    }
  }

  const verifyCode = generateVerificationCode();

  const { rows } = await executor.query(
    `INSERT INTO certificates (
      result_id, certificate_no, verification_code, status, issued_by
    ) VALUES ($1, $2, $3, 'valid', $4)
    ON CONFLICT (result_id) DO UPDATE
    SET status = 'valid',
        revoked_at = NULL,
        revoked_reason = NULL,
        revoke_source = NULL,
        issued_at = now()
    RETURNING *;`,
    [resultId, certNo, verifyCode, adminActorId || null]
  );

  await logAudit(
    {
      actorId: adminActorId,
      actorRole: adminActorId ? actorRole : null,
      action: 'certificates.issue',
      entityType: 'certificates',
      entityId: rows[0].id,
      afterData: rows[0],
    },
    client
  );

  // Otomatis masukkan pengiriman sertifikat ke email kampus mahasiswa (Asinkron & Idempoten)
  try {
    const { queueCertificateEmail } = await import('../email/email.service.js');
    await queueCertificateEmail(rows[0].id, client);
  } catch (emailErr) {
    console.error('[CERTIFICATE] Gagal mengantrekan pengiriman email sertifikat:', emailErr);
  }

  return rows[0];
}

export async function revokeCertificate(
  certificateId: string,
  reason: string,
  source: 'manual' | 'regrade',
  adminActorId?: string | null,
  client?: PoolClient,
  actorRole: 'admin' | 'student' | 'mahasiswa' | 'umum' = 'admin'
) {
  const executor = client || pool;

  const { rows } = await executor.query(
    `UPDATE certificates
     SET status = 'revoked',
         revoked_at = now(),
         revoke_source = $1,
         revoked_reason = $2
     WHERE id = $3 AND status = 'valid'
     RETURNING *;`,
    [source, reason.trim(), certificateId]
  );

  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Sertifikat tidak ditemukan atau sudah dicabut.');
  }

  await logAudit(
    {
      actorId: adminActorId,
      actorRole: adminActorId ? actorRole : null,
      action: 'certificates.revoke',
      entityType: 'certificates',
      entityId: certificateId,
      reason,
      afterData: rows[0],
    },
    client
  );

  return rows[0];
}

export async function verifyCertificatePublic(code: string) {
  const query = `
    SELECT 
      c.certificate_no, c.verification_code, c.status, c.issued_at,
      c.revoked_at, c.revoked_reason,
      r.score, r.passed,
      sp.full_name AS student_name, sp.identifier, sp.institution,
      e.title AS exam_title
    FROM certificates c
    JOIN results r ON r.id = c.result_id
    JOIN attempts a ON a.id = r.attempt_id
    JOIN session_enrollments se ON se.id = a.enrollment_id
    JOIN student_profiles sp ON sp.user_id = se.student_id
    JOIN exam_sessions s ON s.id = se.session_id
    JOIN exams e ON e.id = s.exam_id
    WHERE c.verification_code = $1 OR c.certificate_no = $1;
  `;

  const { rows } = await pool.query(query, [code.trim()]);
  if (rows.length === 0) {
    throw new AppError('NOT_FOUND', 'Sertifikat dengan kode verifikasi tersebut tidak ditemukan.');
  }

  const cert = rows[0];
  return {
    is_valid: cert.status === 'valid',
    certificate_no: cert.certificate_no,
    verification_code: cert.verification_code,
    status: cert.status,
    issued_at: cert.issued_at,
    revoked_at: cert.revoked_at,
    revoked_reason: cert.revoked_reason,
    recipient: {
      name: cert.student_name,
      identifier: cert.identifier,
      institution: cert.institution || 'Umum',
    },
    exam: {
      title: cert.exam_title,
      score: cert.score,
      passed: cert.passed,
    },
  };
}

export async function generateCertificatePDFBuffer(
  certificateId: string,
  baseUrl: string = 'http://localhost:3000'
): Promise<Buffer> {
  const query = `
    SELECT 
      c.certificate_no, c.verification_code, c.status, c.issued_at,
      r.score,
      sp.full_name AS student_name, sp.identifier, sp.institution,
      e.title AS exam_title
    FROM certificates c
    JOIN results r ON r.id = c.result_id
    JOIN attempts a ON a.id = r.attempt_id
    JOIN session_enrollments se ON se.id = a.enrollment_id
    JOIN student_profiles sp ON sp.user_id = se.student_id
    JOIN exam_sessions s ON s.id = se.session_id
    JOIN exams e ON e.id = s.exam_id
    WHERE c.id = $1;
  `;

  const { rows } = await pool.query(query, [certificateId]);
  if (rows.length === 0) throw new AppError('NOT_FOUND');

  const cert = rows[0];
  const settings = await getInstitutionSettings();
  const cleanBase = baseUrl.replace(/\/api\/v1\/?$/, '').replace(/\/+$/, '');
  const verifyUrl = `${cleanBase}/verify/${cert.verification_code}`;

  const qrBuffer = await QRCode.toBuffer(verifyUrl, { width: 300, margin: 1, errorCorrectionLevel: 'H' });
  const templatePath = getTemplateImagePath();

  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({
      size: [1439, 1057],
      margin: 0,
      info: {
        Title: `Sertifikat Uji Kompetensi - ${cert.student_name || 'Peserta'}`,
        Author: `${settings.faculty_name || 'Fakultas Ilmu Administrasi'} - ${settings.university_name || 'Universitas Madura'}`,
        Subject: `Sertifikat Kelulusan Uji Kompetensi CAT - ${cert.certificate_no || ''}`,
        Keywords: 'CAT, FIA, UNIRA, Sertifikat, Kelulusan, Kompetensi',
        Creator: 'Sistem CAT LOGIC FIA Universitas Madura',
        Producer: 'PDFKit Engine v0.20',
        CreationDate: new Date(cert.issued_at || Date.now()),
      },
      compress: true,
    });

    const buffers: Buffer[] = [];
    doc.on('data', buffers.push.bind(buffers));
    doc.on('end', () => resolve(Buffer.concat(buffers)));
    doc.on('error', reject);

    if (templatePath && fs.existsSync(templatePath)) {
      // 1. Gambar latar belakang template resmi (1439 x 1057 px)
      doc.image(templatePath, 0, 0, { width: 1439, height: 1057 });

      // 2. Nama Lengkap Peserta (Tepat di bawah "Dengan ini menyatakan bahwa :", persis seperti tampilan web)
      const studentName = (cert.student_name || 'PESERTA UJI KOMPETENSI').toUpperCase();
      let nameSize = 52;
      if (studentName.length > 36) nameSize = 34;
      else if (studentName.length > 28) nameSize = 40;
      else if (studentName.length > 20) nameSize = 46;

      doc.fontSize(nameSize).font('Helvetica-Bold').fillColor('#340E63')
         .text(studentName, 0, 406, { align: 'center', width: 1439, lineBreak: false });

      // 3. Nama Ujian / Asesmen (Tepat di bawah "telah mengikuti dan menyelesaikan :", persis seperti tampilan web)
      const examTitle = (cert.exam_title || 'ASESMEN KOMPETENSI').toUpperCase();
      let examSize = 36;
      if (examTitle.length > 50) examSize = 26;
      else if (examTitle.length > 36) examSize = 30;
      else if (examTitle.length > 24) examSize = 34;

      doc.fontSize(examSize).font('Helvetica-Bold').fillColor('#340E63')
         .text(examTitle, 0, 526, { align: 'center', width: 1439, lineBreak: false });

      // 4. Nilai Asesmen (Tepat di dalam badge pita ungu - Center Y = 715, persis seperti tampilan web)
      const scoreNum = Number(cert.score);
      const scoreFormatted = Number.isInteger(scoreNum) ? String(scoreNum) : scoreNum.toFixed(1);
      doc.fontSize(32).font('Helvetica-Bold').fillColor('#FFFFFF')
         .text(`NILAI ASESMEN: ${scoreFormatted}/100`, 0, 703, { align: 'center', width: 1439, lineBreak: false });

      // 5. Kota & Tanggal Penerbitan (Kanan atas garis ungu, Y = 856, sejajar Dr. Abdurrahman)
      const issuedDate = new Date(cert.issued_at || Date.now());
      const dateFormatted = issuedDate.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
      doc.fontSize(22).font('Helvetica-Oblique').fillColor('#1E1B26')
         .text(`${settings.cert_city || 'Pamekasan'}, ${dateFormatted}`, 750, 856, { align: 'right', width: 608, lineBreak: false });

      // 6. Barcode / QR Code Keabsahan (Di kiri bawah, Y = 788, sejajar Kepala Lab persis seperti tampilan web)
      doc.rect(120, 784, 164, 164).fill('#FFFFFF');
      doc.image(qrBuffer, 124, 788, { width: 156, height: 156 });

      // 7. Nomor Sertifikat (Tepat di bawah QR Code, satu baris tanpa terpotong, persis seperti tampilan web)
      doc.fontSize(18).font('Helvetica-Bold').fillColor('#1E1B26')
         .text(cert.certificate_no, 52, 956, { align: 'center', width: 300, lineBreak: false });

      // 8. Tanda Jika Dicabut (Watermark)
      if (cert.status === 'revoked') {
        doc.save();
        doc.rotate(-25, { origin: [719.5, 528.5] });
        doc.fontSize(60).font('Helvetica-Bold').fillColor('#ef4444', 0.5)
           .text('DICABUT / TIDAK BERLAKU', 719.5 - 350, 528.5 - 30);
        doc.restore();
      }
    } else {
      // Fallback
      doc.rect(20, 20, doc.page.width - 40, doc.page.height - 40).lineWidth(3).stroke('#1e3a8a');
      doc.fontSize(22).font('Helvetica-Bold').fillColor('#1e3a8a').text('SERTIFIKAT KELULUSAN UJI KOMPETENSI', { align: 'center' });
      doc.fontSize(22).font('Helvetica-Bold').fillColor('#0f172a').text(cert.student_name, { align: 'center' });
      doc.fontSize(17).font('Helvetica-Bold').fillColor('#1e3a8a').text(cert.exam_title, { align: 'center' });
      doc.fontSize(14).font('Helvetica-Bold').fillColor('#059669').text(`Nilai Akhir: ${cert.score} / 100`, { align: 'center' });
      doc.image(qrBuffer, 55, doc.page.height - 165, { width: 80, height: 80 });
    }

    doc.end();
  });
}
