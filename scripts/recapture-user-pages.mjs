import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ASSETS_DIR = path.resolve('manual_book_assets');
if (!fs.existsSync(ASSETS_DIR)) {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
}

// 1. Prepare / Find a Student Account
let studentAuth = null;
try {
  const { pool } = await import('../backend/dist/db/connection.js');
  const { hashPassword } = await import('../backend/dist/lib/hash.js');
  const passHash = await hashPassword('Mahasiswa123!');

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

// Launch Chrome with CDP
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(ASSETS_DIR, 'chrome-cdp-clean-student');

const chromeProc = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=9232',
  `--user-data-dir=${userDataDir}`,
  '--window-size=1280,820',
  '--disable-gpu',
  'http://localhost:5173/'
]);

await new Promise(r => setTimeout(r, 2000));
const ver = await fetch('http://127.0.0.1:9232/json/version').then(r => r.json());
const ws = new globalThis.WebSocket(ver.webSocketDebuggerUrl);
await new Promise(r => ws.onopen = r);

let id = 1;
function send(wsConn, method, params = {}) {
  return new Promise(resolve => {
    const curId = id++;
    const handler = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id === curId) {
        wsConn.removeEventListener('message', handler);
        resolve(msg.result);
      }
    };
    wsConn.addEventListener('message', handler);
    wsConn.send(JSON.stringify({ id: curId, method, params }));
  });
}

const target = await send(ws, 'Target.createTarget', { url: 'http://localhost:5173/' });
const targets = await fetch('http://127.0.0.1:9232/json/list').then(r => r.json());
const pageTarget = targets.find(t => t.id === target.targetId);
const pageWs = new globalThis.WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise(r => pageWs.onopen = r);

await send(pageWs, 'Page.enable');
await send(pageWs, 'Runtime.enable');
await send(pageWs, 'Emulation.setDeviceMetricsOverride', {
  width: 1280,
  height: 820,
  deviceScaleFactor: 1.25,
  mobile: false
});

const pagesToCapture = [
  { name: '01_beranda_utama.png', url: 'http://localhost:5173/', auth: false },
  { name: '02_halaman_login.png', url: 'http://localhost:5173/login', auth: false },
  { name: '03_eksplorasi_jadwal.png', url: 'http://localhost:5173/explore', auth: false },
  { name: '04_dashboard_peserta.png', url: 'http://localhost:5173/dashboard', auth: true },
  { name: '05_petunjuk_ujian.png', url: 'http://localhost:5173/instructions', auth: true },
  { name: '08_sertifikat_digital.png', url: 'http://localhost:5173/certificates', auth: true },
  { name: '09_verifikasi_sertifikat.png', url: 'http://localhost:5173/verify', auth: false },
  { name: '10_profil_peserta.png', url: 'http://localhost:5173/profile', auth: true }
];

for (const item of pagesToCapture) {
  console.log(`📸 Capturing: ${item.name} (${item.url})...`);
  await send(pageWs, 'Page.navigate', { url: item.url });
  await new Promise(r => setTimeout(r, 1200));

  if (item.auth && studentAuth) {
    const sToken = studentAuth.tokens?.accessToken || studentAuth.token || '';
    const sUser = JSON.stringify(studentAuth.user || {});
    await send(pageWs, 'Runtime.evaluate', {
      expression: `
        localStorage.setItem('token', '${sToken}');
        localStorage.setItem('accessToken', '${sToken}');
        localStorage.setItem('user', '${sUser.replace(/'/g, "\\'")}');
        localStorage.setItem('cat_access_token', '${sToken}');
        localStorage.setItem('cat_user_role', 'student');
      `
    });
    await send(pageWs, 'Page.navigate', { url: item.url });
    await new Promise(r => setTimeout(r, 1500));
  }

  // Ensure no install banners or floating toasts
  await send(pageWs, 'Runtime.evaluate', {
    expression: `
      document.querySelectorAll('div').forEach(el => {
        if (el.textContent && (el.textContent.includes('Pasang Aplikasi') || el.textContent.includes('PWA'))) {
          el.remove();
        }
      });
    `
  });

  const snap = await send(pageWs, 'Page.captureScreenshot', { format: 'png' });
  const outPath = path.join(ASSETS_DIR, item.name);
  fs.writeFileSync(outPath, Buffer.from(snap.data, 'base64'));
  console.log(`  💾 Saved: ${item.name} (${fs.statSync(outPath).size} bytes)`);
}

ws.close();
pageWs.close();
chromeProc.kill();
console.log('🎉 RECAPTURE CLEAN USER PAGES FINISHED!');
