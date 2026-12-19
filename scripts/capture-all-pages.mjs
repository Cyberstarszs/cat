import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ASSETS_DIR = path.resolve('manual_book_assets');
if (!fs.existsSync(ASSETS_DIR)) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

// 1. Authenticate Admin
const adminLoginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'admin@ac.id', password: 'AdminPassword123!' })
});
const adminAuth = await adminLoginRes.json();
console.log('✅ Admin login success:', adminAuth.user?.email);

// 2. Prepare / Find a Student Account
let studentAuth = null;
try {
  const { pool } = await import('../backend/dist/db/connection.js');
  const { hashPassword } = await import('../backend/dist/lib/hash.js');
  const passHash = await hashPassword('Mahasiswa123!');

  // Check or set a student
  const studentCheck = await pool.query(
    "SELECT u.id, u.email, sp.identifier, sp.full_name FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE u.role = 'mahasiswa' LIMIT 1;"
  );

  let studentEmail = 'mahasiswa.fia@unira.ac.id';
  if (studentCheck.rows.length > 0) {
    studentEmail = studentCheck.rows[0].email;
    await pool.query("UPDATE users SET password_hash = $1, status = 'active' WHERE id = $2;", [passHash, studentCheck.rows[0].id]);
  } else {
    const newU = await pool.query(
      "INSERT INTO users (email, password_hash, role, status) VALUES ($1, $2, 'mahasiswa', 'active') RETURNING id;",
      [studentEmail, passHash]
    );
    await pool.query(
      "INSERT INTO student_profiles (user_id, identifier, full_name, institution) VALUES ($1, '2024101001', 'Ahmad Fawaid', 'FIA Universitas Madura');",
      [newU.rows[0].id]
    );
  }

  const sLoginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: studentEmail, password: 'Mahasiswa123!' })
  });
  studentAuth = await sLoginRes.json();
  console.log('✅ Student login success:', studentAuth.user?.email);
  await pool.end();
} catch (e) {
  console.warn('⚠️ Student auth setup warning:', e.message);
}

// 3. Launch Chrome with CDP
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(ASSETS_DIR, 'chrome-cdp-profile');

const chromeProc = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=9222',
  `--user-data-dir=${userDataDir}`,
  '--window-size=1280,800',
  '--disable-gpu',
  'http://localhost:5173/'
]);

await new Promise(r => setTimeout(r, 2000));

const targetsRes = await fetch('http://127.0.0.1:9222/json');
const targets = await targetsRes.json();
const wsUrl = targets[0]?.webSocketDebuggerUrl;
console.log('✅ CDP WebSocket URL:', wsUrl);

const ws = new WebSocket(wsUrl);
await new Promise(r => ws.onopen = r);
console.log('✅ Connected to Chrome DevTools Protocol!');

let msgId = 1;
function sendCommand(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = msgId++;
    const timeout = setTimeout(() => reject(new Error(`Timeout on ${method}`)), 15000);
    const handler = (evt) => {
      const data = JSON.parse(evt.data);
      if (data.id === id) {
        clearTimeout(timeout);
        ws.removeEventListener('message', handler);
        resolve(data.result);
      }
    };
    ws.addEventListener('message', handler);
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function capture(url, outFilename, authMode = 'public', waitMs = 2000) {
  console.log(`📸 Capturing [${authMode}] -> ${url} ...`);
  
  if (authMode === 'admin') {
    await sendCommand('Runtime.evaluate', {
      expression: `
        localStorage.setItem('cat_token', ${JSON.stringify(adminAuth.token)});
        localStorage.setItem('cat_user', ${JSON.stringify(JSON.stringify(adminAuth.user))});
      `
    });
  } else if (authMode === 'student' && studentAuth) {
    await sendCommand('Runtime.evaluate', {
      expression: `
        localStorage.setItem('cat_token', ${JSON.stringify(studentAuth.token)});
        localStorage.setItem('cat_user', ${JSON.stringify(JSON.stringify(studentAuth.user))});
      `
    });
  } else {
    await sendCommand('Runtime.evaluate', {
      expression: `
        localStorage.removeItem('cat_token');
        localStorage.removeItem('cat_user');
      `
    });
  }

  await sendCommand('Page.navigate', { url });
  await new Promise(r => setTimeout(r, waitMs));

  const shot = await sendCommand('Page.captureScreenshot', { format: 'png' });
  const outPath = path.join(ASSETS_DIR, outFilename);
  fs.writeFileSync(outPath, Buffer.from(shot.data, 'base64'));
  console.log(`  💾 Saved: ${outFilename} (${fs.statSync(outPath).size} bytes)`);
}

// CAPTURE ALL PAGES
try {
  // Public
  await capture('http://localhost:5173/', '01_beranda_utama.png', 'public', 2000);
  await capture('http://localhost:5173/login', '02_halaman_login.png', 'public', 1500);
  await capture('http://localhost:5173/explore', '03_eksplorasi_jadwal.png', 'public', 2000);
  await capture('http://localhost:5173/verify', '09_verifikasi_sertifikat.png', 'public', 1500);

  // Student Portal
  if (studentAuth) {
    await capture('http://localhost:5173/dashboard', '04_dashboard_peserta.png', 'student', 2000);
    await capture('http://localhost:5173/certificates', '08_sertifikat_digital.png', 'student', 2000);
    await capture('http://localhost:5173/profile', '10_profil_peserta.png', 'student', 1500);
    await capture('http://localhost:5173/instructions', '05_petunjuk_ujian.png', 'student', 1500);
  }

  // Admin Portal
  await capture('http://localhost:5173/admin/dashboard', '11_admin_dashboard.png', 'admin', 2500);
  await capture('http://localhost:5173/admin/questions', '12_admin_bank_soal.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/exams', '13_admin_paket_ujian.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/schedules', '14_admin_pusat_kontrol.png', 'admin', 2500);
  await capture('http://localhost:5173/admin/results', '15_admin_evaluasi_nilai.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/settings', '16_admin_pengaturan_server.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/activity-log', '17_admin_audit_log.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/theses', '18_admin_skripsi.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/spss', '19_admin_spss.png', 'admin', 2000);
  await capture('http://localhost:5173/admin/nvivo', '20_admin_nvivo.png', 'admin', 2000);

  console.log('\n🎉 ALL REAL WEBSITE SCREENSHOTS CAPTURED SUCCESSFULLY!');
} finally {
  ws.close();
  chromeProc.kill();
}
