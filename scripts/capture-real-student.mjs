import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ASSETS_DIR = path.resolve('manual_book_assets');

// 1. Student login via API
const { pool } = await import('../backend/dist/db/connection.js');
const { hashPassword } = await import('../backend/dist/lib/hash.js');
const passHash = await hashPassword('Mahasiswa123!');

const studentCheck = await pool.query(
  "SELECT u.id, u.email, sp.identifier, sp.full_name FROM users u JOIN student_profiles sp ON sp.user_id = u.id WHERE u.role = 'mahasiswa' LIMIT 1;"
);

let studentEmail = studentCheck.rows[0].email;
await pool.query("UPDATE users SET password_hash = $1, status = 'active' WHERE id = $2;", [passHash, studentCheck.rows[0].id]);
await pool.end();

const sLoginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: studentEmail, password: 'Mahasiswa123!' })
});
const studentAuth = await sLoginRes.json();
console.log('✅ Student login response:', studentAuth.user?.email, 'token length:', studentAuth.token?.length);

const sToken = studentAuth.token;
const sUser = JSON.stringify(studentAuth.user);
const sProfile = JSON.stringify(studentAuth.profile || {
  identifier: studentCheck.rows[0].identifier,
  full_name: studentCheck.rows[0].full_name,
  institution: 'FIA Universitas Madura'
});

// Launch Chrome with CDP
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(ASSETS_DIR, 'chrome-cdp-student-clean');

const chromeProc = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=9233',
  `--user-data-dir=${userDataDir}`,
  '--window-size=1280,820',
  '--disable-gpu',
  'http://localhost:5173/'
]);

await new Promise(r => setTimeout(r, 2000));
const ver = await fetch('http://127.0.0.1:9233/json/version').then(r => r.json());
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
const targets = await fetch('http://127.0.0.1:9233/json/list').then(r => r.json());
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

// Initialize localStorage with student auth
await send(pageWs, 'Page.navigate', { url: 'http://localhost:5173/login' });
await new Promise(r => setTimeout(r, 1200));

await send(pageWs, 'Runtime.evaluate', {
  expression: `
    localStorage.setItem('cat_token', ${JSON.stringify(sToken)});
    localStorage.setItem('cat_user', ${JSON.stringify(sUser)});
    localStorage.setItem('cat_profile', ${JSON.stringify(sProfile)});
  `
});

const studentPages = [
  { name: '04_dashboard_peserta.png', url: 'http://localhost:5173/dashboard' },
  { name: '05_petunjuk_ujian.png', url: 'http://localhost:5173/instructions' },
  { name: '08_sertifikat_digital.png', url: 'http://localhost:5173/certificates' },
  { name: '10_profil_peserta.png', url: 'http://localhost:5173/profile' }
];

for (const item of studentPages) {
  console.log(`📸 Capturing student page: ${item.name}...`);
  await send(pageWs, 'Page.navigate', { url: item.url });
  await new Promise(r => setTimeout(r, 1500));

  // Ensure no install prompts or toasts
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
  console.log(`  💾 Saved student page: ${item.name} (${fs.statSync(outPath).size} bytes)`);
}

ws.close();
pageWs.close();
chromeProc.kill();
console.log('🎉 Student pages captured successfully with REAL student views!');
