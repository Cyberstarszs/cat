import cp from 'child_process';
import fs from 'fs';

const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const p = cp.spawn(chromePath, [
  '--headless=new',
  '--remote-debugging-port=9238',
  '--user-data-dir=C:\\Users\\PC 1\\cat\\manual_book_assets\\chrome-verify-comp',
  '--disable-gpu',
  '--no-first-run',
  '--window-size=1200,1600'
]);

await new Promise(r => setTimeout(r, 1500));
const ver = await fetch('http://127.0.0.1:9238/json/version').then(r => r.json());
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

const target = await send(ws, 'Target.createTarget', { url: 'file:///C:/Users/PC%201/cat/MANUAL-BOOK-USER.html' });
const targets = await fetch('http://127.0.0.1:9238/json/list').then(r => r.json());
const pageTarget = targets.find(t => t.id === target.targetId);
const pageWs = new globalThis.WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise(r => pageWs.onopen = r);

await send(pageWs, 'Page.enable');
await send(pageWs, 'Runtime.enable');
await new Promise(r => setTimeout(r, 2000));

const testPages = [1, 4, 6, 7, 9, 10];
for (const pageNum of testPages) {
  const evalRes = await send(pageWs, 'Runtime.evaluate', {
    expression: `(() => {
      const el = document.querySelectorAll('.page')[${pageNum - 1}];
      const r = el.getBoundingClientRect();
      return {
        x: r.left + window.scrollX,
        y: r.top + window.scrollY,
        width: r.width,
        height: r.height
      };
    })()`,
    returnByValue: true
  });
  const rect = evalRes.result.value;
  const snap = await send(pageWs, 'Page.captureScreenshot', {
    clip: { x: rect.x, y: rect.y, width: rect.width, height: rect.height, scale: 1 },
    captureBeyondViewport: true
  });
  fs.writeFileSync(`C:/Users/PC 1/.gemini/antigravity-cli/brain/48a5b4d0-7fd8-43c4-a64f-78a1b2a48ee5/comp_page${pageNum}.png`, Buffer.from(snap.data, 'base64'));
  console.log(`Captured comp_page${pageNum}.png: ${fs.statSync(`C:/Users/PC 1/.gemini/antigravity-cli/brain/48a5b4d0-7fd8-43c4-a64f-78a1b2a48ee5/comp_page${pageNum}.png`).size} bytes`);
}

ws.close();
pageWs.close();
p.kill();
console.log('All comprehensive preview captures completed!');
