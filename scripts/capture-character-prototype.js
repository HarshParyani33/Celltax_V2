import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

function findBrowserPath() {
  const envCandidates = [
    process.env.CHROME_BIN,
    process.env.BROWSER_PATH,
    process.env.EDGE_BIN,
  ];
  for (const envPath of envCandidates) {
    if (envPath && fs.existsSync(envPath)) return envPath;
  }

  const standardCandidates = [
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Google\\Chrome\\Application\\chrome.exe'),
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    path.join(process.env.LOCALAPPDATA || '', 'Microsoft\\Edge\\Application\\msedge.exe'),
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ];

  for (const candidate of standardCandidates) {
    if (candidate && fs.existsSync(candidate)) return candidate;
  }

  const isWin = process.platform === 'win32';
  const pathCommands = isWin ? ['where.exe chrome', 'where.exe msedge'] : ['which google-chrome'];
  for (const cmd of pathCommands) {
    try {
      const stdout = execSync(cmd, { stdio: ['pipe', 'pipe', 'ignore'], encoding: 'utf8' }).trim();
      const firstLine = stdout.split(/\r?\n/)[0]?.trim();
      if (firstLine && fs.existsSync(firstLine)) return firstLine;
    } catch {}
  }
  throw new Error('No Chromium-based browser found.');
}

const BROWSER_PATH = findBrowserPath();
const USER_DATA_DIR = path.resolve('temp_chrome_proto_dir');
const DEBUG_PORT = 9341;
const PORT = process.env.PREVIEW_PORT || '5173';
const TARGET_URL = `http://127.0.0.1:${PORT}/test-room`;

let chromeProc = null;
let ws = null;
let reqId = 1;
const pendingRequests = new Map();
const consoleErrors = [];
const pageExceptions = [];
let glbLoaded = false;

function cdpSend(method, params = {}) {
  const id = reqId++;
  return new Promise((resolve, reject) => {
    pendingRequests.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function evalInBrowser(expr) {
  const res = await cdpSend('Runtime.evaluate', {
    expression: expr,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error('Browser eval error: ' + JSON.stringify(res.exceptionDetails));
  }
  return res.result?.value;
}

async function clickButtonContaining(text) {
  const clicked = await evalInBrowser(`(() => {
    const btns = Array.from(document.querySelectorAll('button'));
    const match = btns.find(b => b.textContent && b.textContent.toLowerCase().includes(${JSON.stringify(text.toLowerCase())}));
    if (match) { match.click(); return true; }
    return false;
  })()`);
  if (!clicked) {
    throw new Error(`Could not find button containing: ${text}`);
  }
}

async function saveShot(filename) {
  const res = await cdpSend('Page.captureScreenshot', { format: 'png' });
  const outPath = path.resolve('view', filename);
  fs.writeFileSync(outPath, Buffer.from(res.data, 'base64'));
  console.log(`  -> Captured ${filename}`);
}

async function getDebuggerUrl() {
  for (let i = 0; i < 30; i++) {
    try {
      const json = await new Promise((resolve, reject) => {
        const req = http.get(`http://127.0.0.1:${DEBUG_PORT}/json`, (res) => {
          let data = '';
          res.on('data', (chunk) => (data += chunk));
          res.on('end', () => resolve(data));
        });
        req.on('error', reject);
        req.end();
      });
      const list = JSON.parse(json);
      const page = list.find((item) => item.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {}
    await wait(250);
  }
  throw new Error('Failed to connect to Chrome DevTools port ' + DEBUG_PORT);
}

async function run() {
  try {
    console.log('Launching headless Chrome for prototype scene:', TARGET_URL);
    chromeProc = spawn(BROWSER_PATH, [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${USER_DATA_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1440,900',
      TARGET_URL,
    ]);

    const wsUrl = await getDebuggerUrl();
    ws = new WebSocket(wsUrl);
    await new Promise((resolve) => (ws.onopen = resolve));

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pendingRequests.has(msg.id)) {
        const { resolve, reject } = pendingRequests.get(msg.id);
        pendingRequests.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        if (msg.params.type === 'error') {
          consoleErrors.push(
            msg.params.args.map((a) => a.value || a.description || JSON.stringify(a)).join(' ')
          );
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        pageExceptions.push(msg.params.exceptionDetails?.exception?.description || 'Exception');
      } else if (msg.method === 'Network.responseReceived') {
        const url = msg.params.response?.url || '';
        const status = msg.params.response?.status;
        if (url.includes('player_investigator.glb') && status >= 200 && status < 400) {
          glbLoaded = true;
        }
      }
    };

    await cdpSend('Runtime.enable');
    await cdpSend('Page.enable');
    await cdpSend('Network.enable');

    await cdpSend('Page.navigate', { url: TARGET_URL });
    await wait(2400);

    for (let i = 0; i < 20 && !glbLoaded; i++) {
      await wait(200);
    }

    // 1. Front 4-character lineup
    await saveShot('prototype_lineup_front.png');

    // 2. Girl variations close-up
    await clickButtonContaining('Girl Focus');
    await wait(700);
    await saveShot('prototype_girl_closeup.png');

    // 3. Boy variations close-up
    await clickButtonContaining('Boy Focus');
    await wait(700);
    await saveShot('prototype_boy_closeup.png');

    // 4. Back details view
    await clickButtonContaining('Back Details');
    await wait(700);
    await saveShot('prototype_back_details.png');

    // 5. Walk animation mid-stride test in 3/4 view
    await clickButtonContaining('3/4 Studio');
    await clickButtonContaining('walk');
    await wait(650);
    await saveShot('prototype_walk_animation.png');

    if (consoleErrors.length > 0) throw new Error('Console errors: ' + consoleErrors.join(' | '));
    if (pageExceptions.length > 0) throw new Error('Page exceptions: ' + pageExceptions.join(' | '));
    console.log('--- PROTOTYPE TEST SCENE VERIFICATION PASSED CLEANLY ---');
  } finally {
    if (ws) ws.close();
    if (chromeProc) chromeProc.kill();
    try {
      if (fs.existsSync(USER_DATA_DIR)) fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
    } catch {}
  }
}

run().catch((err) => {
  console.error('[PROTOTYPE CAPTURE FAILED]:', err);
  process.exit(1);
});
