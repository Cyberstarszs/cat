import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const ASSETS_DIR = path.resolve('manual_book_assets');

// 1. Login as saddamadja8@gmail.com
const loginRes = await fetch('http://localhost:3000/api/v1/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'saddamadja8@gmail.com', password: 'Mahasiswa123!' })
});
const auth = await loginRes.json();
console.log('✅ Exam Student login:', auth.user?.email);

const sToken = auth.token;
const sUser = JSON.stringify(auth.user);
const sProfile = JSON.stringify(auth.profile || {});

// 2. Launch Chrome
const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const userDataDir = path.join(ASSETS_DIR, 'chrome-cdp-exam-clean');

const chromeProc = spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=9236',
  `--user-data-dir=${userDataDir}`,
  '--window-size=1280,820',
  '--disable-gpu',
  'http://localhost:5173/'
]);

await new Promise(r => setTimeout(r, 2000));
const ver = await fetch('http://127.0.0.1:9236/json/version').then(r => r.json());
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
const targets = await fetch('http://127.0.0.1:9236/json/list').then(r => r.json());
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

// Set auth in localStorage
await send(pageWs, 'Page.navigate', { url: 'http://localhost:5173/login' });
await new Promise(r => setTimeout(r, 1000));

await send(pageWs, 'Runtime.evaluate', {
  expression: `
    localStorage.setItem('cat_token', ${JSON.stringify(sToken)});
    localStorage.setItem('cat_user', ${JSON.stringify(sUser)});
    localStorage.setItem('cat_profile', ${JSON.stringify(sProfile)});
  `
});

// Navigate to Exam Room!
const examUrl = 'http://localhost:5173/exam?attemptId=3fe32ef9-5df0-411f-94a9-6f810afb6357';
console.log('Navigating to:', examUrl);
await send(pageWs, 'Page.navigate', { url: examUrl });
await new Promise(r => setTimeout(r, 3500));

// Remove ONLY the z-[9999] overlay!
await send(pageWs, 'Runtime.evaluate', {
  expression: `
    const overlay = document.querySelector('.z-\\\\[9999\\\\]') || Array.from(document.querySelectorAll('div')).find(el => el.textContent && el.textContent.includes('Mode Layar Penuh Diwajibkan') && el.classList.contains('fixed'));
    if (overlay) overlay.remove();
  `
});

await new Promise(r => setTimeout(r, 800));

// Capture REAL Exam Room!
const snapExam = await send(pageWs, 'Page.captureScreenshot', { format: 'png' });
const examPath = path.join(ASSETS_DIR, '06_ruang_ujian.png');
fs.writeFileSync(examPath, Buffer.from(snapExam.data, 'base64'));
console.log(`✅ Saved REAL EXAM SCREENSHOT: ${examPath} (${fs.statSync(examPath).size} bytes)`);

// Also save to brain directory
fs.copyFileSync(examPath, 'C:/Users/PC 1/.gemini/antigravity-cli/brain/48a5b4d0-7fd8-43c4-a64f-78a1b2a48ee5/exam_room.png');

ws.close();
pageWs.close();
chromeProc.kill();
console.log('🎉 Done!');
