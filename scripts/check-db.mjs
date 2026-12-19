import { pool } from '../backend/dist/db/connection.js';

async function check() {
  const u = await pool.query("SELECT * FROM users WHERE id = 'b7d20acf-f870-4856-9ec0-55b5169bed22';");
  console.log('User:', u.rows[0]);
  
  // Update this attempt to 'in_progress' and deadline in future
  await pool.query(`
    UPDATE attempts 
    SET status = 'in_progress', started_at = NOW(), deadline_at = NOW() + INTERVAL '50 minutes', submitted_at = NULL 
    WHERE id = '3fe32ef9-5df0-411f-94a9-6f810afb6357';
  `);
  console.log('Updated attempt 3fe32ef9-5df0-411f-94a9-6f810afb6357 to in_progress!');
  
  // Set password for this user
  const { hashPassword } = await import('../backend/dist/lib/hash.js');
  const passHash = await hashPassword('Mahasiswa123!');
  await pool.query("UPDATE users SET password_hash = $1, status = 'active' WHERE id = 'b7d20acf-f870-4856-9ec0-55b5169bed22';", [passHash]);
  
  await pool.end();
}

check().catch(console.error);
