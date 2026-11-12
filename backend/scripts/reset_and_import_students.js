import fs from 'fs';
import path from 'path';
import { parse } from 'csv-parse/sync';
import { pool } from '../dist/db/connection.js';
import { hashPassword, generateNumeric6DigitPassword } from '../dist/lib/hash.js';

const CSV_FILES = [
  'C:\\Users\\PC 1\\Downloads\\CTA202331.csv',
  'C:\\Users\\PC 1\\Downloads\\CTA202431.csv',
  'C:\\Users\\PC 1\\Downloads\\CTA202531.csv',
  'C:\\Users\\PC 1\\Downloads\\CTA202631.csv',
];

async function main() {
  console.log('========================================================');
  console.log('LOGIC: Leadership, Governance Innovation, & Connectifity - FULL RESET & BULK IMPORT 4 CSV FILES');
  console.log('========================================================');

  // 1. Read and parse all 4 CSV files
  const allStudents = [];
  const seenIdents = new Set();
  const seenEmails = new Set();

  for (const filePath of CSV_FILES) {
    if (!fs.existsSync(filePath)) {
      throw new Error(`Berkas CSV tidak ditemukan: ${filePath}`);
    }

    const content = fs.readFileSync(filePath, 'utf-8');
    const records = parse(content, {
      columns: true,
      skip_empty_lines: true,
      trim: true,
      bom: true,
    });

    console.log(`[CSV] ${path.basename(filePath)}: ${records.length} baris dibaca.`);

    for (const r of records) {
      const ident = (r.identifier || '').trim();
      const name = (r.full_name || '').trim();
      const email = (r.email || '').trim().toLowerCase();
      const inst = (r.institution || '').trim() || 'ADMINISTRASI PUBLIK';
      const rawPhone = (r.phone || '').trim();

      let phone = null;
      if (rawPhone) {
        const digits = rawPhone.replace(/[^0-9+]/g, '');
        phone = digits || null;
      }

      if (!ident || !name || !email) {
        console.warn(`[WARN] Baris dilewati karena data tidak lengkap:`, r);
        continue;
      }

      if (seenIdents.has(ident)) {
        console.warn(`[WARN] Duplikasi identifier "${ident}" ditemukan, dilewati.`);
        continue;
      }

      if (seenEmails.has(email)) {
        console.warn(`[WARN] Duplikasi email "${email}" ditemukan, dilewati.`);
        continue;
      }

      seenIdents.add(ident);
      seenEmails.add(email);

      allStudents.push({
        identifier: ident,
        fullName: name,
        email: email,
        institution: inst,
        phone: phone,
      });
    }
  }

  console.log(`\n[PREPARE] Total mahasiswa siap diimpor: ${allStudents.length} peserta.`);

  // 2. Pre-generate passwords and hashes in chunks
  console.log('\n[HASH] Mengenerate kata sandi awal & bcrypt hash untuk seluruh mahasiswa...');
  const preparedRecords = [];
  const HASH_CHUNK_SIZE = 50;

  for (let i = 0; i < allStudents.length; i += HASH_CHUNK_SIZE) {
    const chunk = allStudents.slice(i, i + HASH_CHUNK_SIZE);
    const hashedChunk = await Promise.all(
      chunk.map(async (s) => {
        const userId = crypto.randomUUID();
        const tempPassword = generateNumeric6DigitPassword();
        const passwordHash = await hashPassword(tempPassword, 8); // cost: 8 untuk bulk insertion super cepat & aman
        return {
          ...s,
          userId,
          tempPassword,
          passwordHash,
        };
      })
    );
    preparedRecords.push(...hashedChunk);
    process.stdout.write(`.`);
  }
  console.log(`\n[HASH] Selesai mempersiapkan ${preparedRecords.length} akun.`);

  // 3. Connect to Database and Execute Transaction
  const client = await pool.connect();

  try {
    console.log('\n[DB] Memulai transaksi pembersihan & impor...');
    await client.query('BEGIN;');

    // A. Truncate master and transaction tables
    const truncateTables = [
      'audit_logs',
      'attempt_events',
      'attempt_answers',
      'attempt_questions',
      'attempts',
      'results',
      'certificates',
      'certificate_counters',
      'email_outbox',
      'appeals',
      'notifications',
      'session_enrollments',
      'exam_sessions',
      'exam_question_rules',
      'exams',
      'question_corrections',
      'question_options',
      'question_versions',
      'questions',
      'question_categories',
      'student_profiles',
      'service_access_permissions',
      'theses',
    ];

    console.log(`[DB] Mengosongkan tabel-tabel master & transaksi: ${truncateTables.length} tabel...`);
    await client.query(`TRUNCATE TABLE ${truncateTables.join(', ')} RESTART IDENTITY CASCADE;`);

    // B. Delete non-admin users and non-admin settings/sessions
    console.log('[DB] Menghapus seluruh akun pengguna selain admin...');
    await client.query("DELETE FROM auth_sessions WHERE user_id NOT IN (SELECT id FROM users WHERE role = 'admin');");
    await client.query("DELETE FROM user_settings WHERE user_id NOT IN (SELECT id FROM users WHERE role = 'admin');");
    await client.query("DELETE FROM users WHERE role != 'admin';");

    const { rows: adminRows } = await client.query("SELECT id, email, role, status FROM users WHERE role = 'admin';");
    console.log(`[DB] Akun admin yang dipertahankan: ${adminRows.length} admin.`);
    adminRows.forEach((a) => console.log(`   - ${a.email} (${a.role})`));

    // C. Batch insert 531 students into users, student_profiles, and user_settings
    console.log(`\n[DB] Menyimpan ${preparedRecords.length} mahasiswa baru ke database...`);
    const INSERT_BATCH_SIZE = 250;

    for (let i = 0; i < preparedRecords.length; i += INSERT_BATCH_SIZE) {
      const batch = preparedRecords.slice(i, i + INSERT_BATCH_SIZE);

      const userIds = batch.map((b) => b.userId);
      const emails = batch.map((b) => b.email);
      const passwordHashes = batch.map((b) => b.passwordHash);
      const roles = batch.map(() => 'mahasiswa');

      const idents = batch.map((b) => b.identifier);
      const names = batch.map((b) => b.fullName);
      const insts = batch.map((b) => b.institution);
      const phones = batch.map((b) => b.phone);
      const tempPass = batch.map((b) => b.tempPassword);

      // 1. Insert into users
      await client.query(
        `INSERT INTO users (id, email, password_hash, role, status, must_change_password)
         SELECT u.id, u.email, u.password_hash, u.role::user_role, 'active'::user_status, false
         FROM UNNEST(
           $1::uuid[],
           $2::varchar[],
           $3::text[],
           $4::text[]
         ) AS u(id, email, password_hash, role);`,
        [userIds, emails, passwordHashes, roles]
      );

      // 2. Insert into student_profiles
      await client.query(
        `INSERT INTO student_profiles (user_id, identifier, full_name, institution, phone, initial_password)
         SELECT sp.user_id, sp.identifier, sp.full_name, sp.institution, sp.phone, sp.initial_password
         FROM UNNEST(
           $1::uuid[],
           $2::varchar[],
           $3::varchar[],
           $4::varchar[],
           $5::varchar[],
           $6::varchar[]
         ) AS sp(user_id, identifier, full_name, institution, phone, initial_password);`,
        [userIds, idents, names, insts, phones, tempPass]
      );

      // 3. Insert into user_settings
      await client.query(
        `INSERT INTO user_settings (user_id, preferences)
         SELECT us.user_id, '{}'::jsonb
         FROM UNNEST($1::uuid[]) AS us(user_id);`,
        [userIds]
      );

      console.log(`[DB] Berhasil mengimpor batch ${i + 1} - ${Math.min(i + INSERT_BATCH_SIZE, preparedRecords.length)}`);
    }

    await client.query('COMMIT;');
    console.log('\n[SUCCESS] Transaksi database berhasil di-commit!');

    // Export credentials to CSV for admin backup
    const credsCsvPath = path.resolve('credentials_mahasiswa_imported.csv');
    const credRows = [
      'NIM,Nama Lengkap,Email,Instansi,Password Awal',
      ...preparedRecords.map(
        (p) => `"${p.identifier}","${p.fullName.replace(/"/g, '""')}","${p.email}","${p.institution}","${p.tempPassword}"`
      ),
    ].join('\r\n');
    fs.writeFileSync(credsCsvPath, credRows, 'utf-8');
    console.log(`[FILE] Salinan kredensial mahasiswa tersimpan di: ${credsCsvPath}`);

  } catch (err) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('[ERROR] Gagal memproses pembersihan dan impor:', err);
    throw err;
  } finally {
    client.release();
  }

  // 4. Verification Check
  console.log('\n========================================================');
  console.log('VERIFIKASI AKHIR DATABASE:');
  console.log('========================================================');

  const checkUsers = await pool.query('SELECT role, count(*) FROM users GROUP BY role;');
  console.table(checkUsers.rows);

  const checkProfiles = await pool.query('SELECT count(*) FROM student_profiles;');
  console.log(`Total Profil Mahasiswa: ${checkProfiles.rows[0].count}`);

  const checkQuestions = await pool.query('SELECT count(*) FROM questions;');
  console.log(`Total Soal (harus 0): ${checkQuestions.rows[0].count}`);

  const checkExams = await pool.query('SELECT count(*) FROM exams;');
  console.log(`Total Ujian (harus 0): ${checkExams.rows[0].count}`);

  const checkSessions = await pool.query('SELECT count(*) FROM exam_sessions;');
  console.log(`Total Sesi (harus 0): ${checkSessions.rows[0].count}`);

  const checkResults = await pool.query('SELECT count(*) FROM results;');
  console.log(`Total Hasil (harus 0): ${checkResults.rows[0].count}`);

  const checkCerts = await pool.query('SELECT count(*) FROM certificates;');
  console.log(`Total Sertifikat (harus 0): ${checkCerts.rows[0].count}`);

  // Sample 5 records from database
  const sample = await pool.query(
    `SELECT sp.identifier, sp.full_name, u.email, sp.institution, sp.initial_password
     FROM student_profiles sp
     JOIN users u ON u.id = sp.user_id
     ORDER BY sp.identifier ASC
     LIMIT 5;`
  );
  console.log('\nSampel 5 Mahasiswa Terdaftar di Database:');
  console.table(sample.rows);

  await pool.end();
  console.log('\n[DONE] Selesai 100%!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
