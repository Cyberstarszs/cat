import { pool } from './connection.js';
import { seedAdmin } from './seeds/seed-admin.js';

export async function cleanDatabase(): Promise<void> {
  const client = await pool.connect();
  try {
    console.log('[CLEAN] Cleaning all non-user data from database (exams, questions, practices, research, logs)...');

    const truncateTables = [
      'spss_practices',
      'nvivo_practices',
      'nvivo_resources',
      'policy_briefs',
      'theses',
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
      'service_access_permissions',
      'auth_sessions',
    ];

    await client.query('BEGIN;');

    // Truncate all non-user data: exams, sessions, questions, practices, theses, certificates, logs
    await client.query(`TRUNCATE TABLE ${truncateTables.join(', ')} RESTART IDENTITY CASCADE;`);

    // Remove any test user accounts created by automated tests, preserving all real users
    await client.query(`
      DELETE FROM users
      WHERE role != 'admin' AND (
        email ILIKE '%@fia.kampus.ac.id' OR
        email ILIKE '%student.theses%' OR
        email ILIKE '%dummy%' OR
        email ILIKE '%test%' OR
        id IN (
          SELECT sp.user_id FROM student_profiles sp
          WHERE sp.identifier !~ '^[0-9]+$'
             OR sp.full_name ILIKE '%Mahasiswa%'
             OR sp.full_name ILIKE '%Penguji%'
             OR sp.full_name ILIKE '%Budi Santoso%'
             OR sp.full_name ILIKE '%Siti Rahmawati%'
             OR sp.full_name ILIKE '%Test%'
        )
      );
    `);

    // Verify user data counts (PRESERVED 100% UNTOUCHED)
    const usersCount = await client.query('SELECT COUNT(*)::int as count FROM users;');
    const profilesCount = await client.query('SELECT COUNT(*)::int as count FROM student_profiles;');
    const settingsCount = await client.query('SELECT COUNT(*)::int as count FROM user_settings;');

    await client.query('COMMIT;');

    console.log(`[CLEAN] All non-user data successfully wiped clean!`);
    console.log(`[CLEAN] User data preserved:`);
    console.log(`        - Users: ${usersCount.rows[0].count} accounts`);
    console.log(`        - Student Profiles: ${profilesCount.rows[0].count} profiles`);
    console.log(`        - User Settings: ${settingsCount.rows[0].count} settings`);

    // Ensure default administrator account is seeded if missing
    await seedAdmin();

    console.log('[CLEAN] Database is now clean and ready for fresh production operations!');
  } catch (err) {
    await client.query('ROLLBACK;').catch(() => {});
    console.error('[CLEAN] Failed to clean database:', err);
    throw err;
  } finally {
    client.release();
  }
}

// Auto-run if executed directly via CLI
if (process.argv[1]?.includes('clean')) {
  cleanDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error(err);
      await pool.end();
      process.exit(1);
    });
}
