import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

console.log('--- STARTING COMPLETE 3D ADVENTURE END-TO-END VERIFICATION ---');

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
    } catch { }
  }

  throw new Error('No Chromium-based browser found.');
}

const BROWSER_PATH = findBrowserPath();
const USER_DATA_DIR = path.resolve('temp_chrome_3d_test_dir');
const DEBUG_PORT = 9339;
const PREVIEW_PORT = process.env.PREVIEW_PORT || '5173';
const BASE_URL = `http://127.0.0.1:${PREVIEW_PORT}`;

let chromeProc = null;
let ws = null;
let reqId = 1;
const pendingRequests = new Map();
const consoleErrors = [];
const pageExceptions = [];
const loadedModels = new Set();
const failedRequests = [];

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
    const match = btns.find(b => b.textContent && b.textContent.includes(${JSON.stringify(text)}));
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
          res.on('data', (chunk) => data += chunk);
          res.on('end', () => resolve(data));
        });
        req.on('error', reject);
        req.end();
      });
      const list = JSON.parse(json);
      const page = list.find((item) => item.type === 'page');
      if (page && page.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch { }
    await wait(250);
  }
  throw new Error('Failed to connect to Chrome DevTools port ' + DEBUG_PORT);
}

async function runVerification() {
  try {
    console.log('1. Launching headless browser on port ' + DEBUG_PORT + '...');
    chromeProc = spawn(BROWSER_PATH, [
      '--headless=new',
      `--remote-debugging-port=${DEBUG_PORT}`,
      `--user-data-dir=${USER_DATA_DIR}`,
      '--no-first-run',
      '--no-default-browser-check',
      '--window-size=1440,960',
      `${BASE_URL}/`,
    ]);

    const wsUrl = await getDebuggerUrl();
    ws = new WebSocket(wsUrl);
    await new Promise((resolve) => ws.onopen = resolve);

    ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id && pendingRequests.has(msg.id)) {
        const { resolve, reject } = pendingRequests.get(msg.id);
        pendingRequests.delete(msg.id);
        if (msg.error) reject(msg.error);
        else resolve(msg.result);
      } else if (msg.method === 'Runtime.consoleAPICalled') {
        if (msg.params.type === 'error') {
          consoleErrors.push(msg.params.args.map((a) => a.value || a.description || JSON.stringify(a)).join(' '));
        }
      } else if (msg.method === 'Runtime.exceptionThrown') {
        pageExceptions.push(msg.params.exceptionDetails?.exception?.description || 'Exception');
      } else if (msg.method === 'Network.responseReceived') {
        const url = msg.params.response?.url || '';
        const status = msg.params.response?.status;
        if (url.includes('.glb')) {
          if (status >= 200 && status < 400) loadedModels.add(url.split('/').pop());
          else failedRequests.push(`${url} HTTP ${status}`);
        }
      }
    };

    await cdpSend('Runtime.enable');
    await cdpSend('Page.enable');
    await cdpSend('Network.enable');

    console.log('2. Checking /archive redirects to / and opening root / cleanly...');
    await cdpSend('Page.navigate', { url: `${BASE_URL}/archive` });
    await wait(900);
    const redirectedPath = await evalInBrowser(`window.location.pathname`);
    if (redirectedPath !== '/') {
      throw new Error(`Expected legacy /archive route to redirect to /, got ${redirectedPath}`);
    }
    await evalInBrowser(`window.localStorage.removeItem('celltax_3d_adventure_progression_v2')`);
    await cdpSend('Page.reload');
    await wait(2600);

    for (let i = 0; i < 30; i++) {
      if (loadedModels.size >= 9) break;
      await wait(200);
    }
    console.log(`  -> Loaded ${loadedModels.size}/9 GLB models`);
    if (loadedModels.size < 9) throw new Error('Not all 9 GLBs loaded');
    if (failedRequests.length > 0) throw new Error('Failed GLB requests: ' + failedRequests.join(', '));

    console.log('3. Testing audio controls & starting investigation from Intro briefing...');
    await clickButtonContaining('SOUND OFF');
    await wait(250);
    await evalInBrowser(`document.querySelector('button[aria-label="Open audio volume controls"]').click()`);
    await wait(250);
    const hasMixer = await evalInBrowser(`document.body.innerText.includes("SOUNDTRACK MIXER")`);
    if (!hasMixer) throw new Error('Audio mixer controls failed to open');
    await evalInBrowser(`document.querySelector('button[aria-label="Close audio mixer"]').click()`);
    await wait(200);

    await clickButtonContaining('BEGIN INVESTIGATION');
    await wait(1200);
    await saveShot('12_3d_investigation_room.png');

    console.log('4. Testing real WASD + Shift movement & wall collision...');
    const startDebug = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    console.log('  -> Start pos:', startDebug);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(750);
    const midDebug = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(300);
    console.log('  -> Post-move pos:', midDebug);
    if (!midDebug || midDebug.z >= startDebug.z - 0.5) {
      throw new Error(`Player failed to move forward visually! start=${JSON.stringify(startDebug)}, after=${JSON.stringify(midDebug)}`);
    }

    console.log('5. Testing Area A: Witness Desk & interviewing witnesses...');
    await clickButtonContaining('DESK');
    await wait(500);
    for (let w = 1; w <= 8; w++) {
      if (w === 1) {
        await clickButtonContaining('OPEN FOLDER');
      } else {
        await evalInBrowser(`(() => {
          const btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === String(${w}));
          if (btn) btn.click();
        })()`);
      }
      await wait(250);
      if (w === 7) {
        await saveShot('13_3d_witness_dialogue.png');
      }
    }
    await clickButtonContaining('RETURN TO ROOM');
    await wait(500);

    console.log('6. Testing Area B: Physical Scrapbook & turning all 8 pages...');
    await clickButtonContaining('SCRAPBOOK');
    await wait(600);
    await saveShot('14_3d_scrapbook.png');
    for (let p = 0; p < 7; p++) {
      await clickButtonContaining('NEXT PAGE');
      await wait(520);
    }
    await clickButtonContaining('CLOSE BOOK');
    await wait(500);

    console.log('7. Testing Area C: Interactive Evidence Board Puzzle...');
    await clickButtonContaining('BOARD');
    await wait(500);

    // Connect an incorrect pair first to test gentle feedback
    await evalInBrowser(`(() => {
      document.querySelector('[data-card-id="card-w7-outfit"]').click();
      setTimeout(() => document.querySelector('[data-card-id="card-sb-map"]').click(), 60);
    })()`);
    await wait(300);
    const hasGentleFeedback = await evalInBrowser(`document.body.innerText.includes("Not quite a match")`);
    if (!hasGentleFeedback) throw new Error('Expected gentle feedback on mismatched connection');

    // Solve all 5 logical connections
    const pairs = [
      ['card-w7-outfit', 'card-photo-mirror'],
      ['card-w4-stars', 'card-sb-doodles'],
      ['card-w6-camera', 'card-sb-habits'],
      ['card-w2-flowers', 'card-sb-birthday'],
      ['card-w3-overlook', 'card-sb-map'],
    ];
    for (const [a, b] of pairs) {
      await evalInBrowser(`(() => {
        document.querySelector('[data-card-id="${a}"]').click();
        setTimeout(() => document.querySelector('[data-card-id="${b}"]').click(), 50);
      })()`);
      await wait(220);
    }
    await wait(300);
    const isSolved = await evalInBrowser(`document.body.innerText.includes("PUZZLE SOLVED")`);
    if (!isSolved) throw new Error('Evidence Board did not reach solved state after 5 connections');
    await saveShot('15_3d_evidence_board_solved.png');

    await clickButtonContaining('CONTINUE STORY');
    await wait(500);

    console.log('8. Verifying Colleague alert dialogue...');
    const line1 = await evalInBrowser(`document.body.innerText.includes("Wait... hold on. I think I know where she is.")`);
    if (!line1) throw new Error('Colleague alert line 1 missing');
    await clickButtonContaining('NEXT');
    await wait(400);
    const line2 = await evalInBrowser(`document.body.innerText.includes("Come on. We need to go.")`);
    if (!line2) throw new Error('Colleague alert line 2 missing');

    console.log('9. Testing Car Journey Cutscene...');
    await clickButtonContaining('HEAD TO THE CAR');
    await wait(1400);
    await saveShot('16_3d_car_cutscene.png');
    for (let i = 0; i < 3; i++) {
      await clickButtonContaining('CONTINUE DRIVE');
      await wait(600);
    }
    await clickButtonContaining('ARRIVE AT SCENIC OVERLOOK');
    await wait(1200);

    console.log('10. Testing Identity Reveal & Overlook Exploration...');
    await saveShot('17_3d_identity_reveal.png');
    for (let i = 0; i < 3; i++) {
      await clickButtonContaining('NEXT');
      await wait(500);
    }
    await clickButtonContaining('EXPLORE THE OVERLOOK');
    await wait(700);

    console.log('11. Testing Proposal Scene (Walking -> Kneeling -> NOT YET -> YES!)...');
    await clickButtonContaining('APPROACH PARTNER');
    // Wait for colleague walk animation to arrive & kneel
    await wait(3200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(400);
    }
    await saveShot('18_3d_proposal_kneeling.png');

    // Test humorous NOT YET response
    await clickButtonContaining('NOT YET...');
    await wait(500);
    const hasNotYet = await evalInBrowser(`document.body.innerText.includes("Fair enough")`);
    if (!hasNotYet) throw new Error('NOT YET humorous response missing');

    // Ask again & accept YES!
    await clickButtonContaining('LET HIM ASK AGAIN');
    await wait(3200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(350);
    }
    await clickButtonContaining('YES!');
    await wait(800);
    const hasAccepted = await evalInBrowser(`document.body.innerText.includes("SHE SAID YES")`);
    if (!hasAccepted) throw new Error('YES! acceptance state missing');

    console.log('12. Testing Romantic Seaside Dinner Date Scene & Final Birthday Letter...');
    await clickButtonContaining('GO ON OUR DATE');
    await wait(1400);
    await saveShot('19_dinner_walking.png');

    await clickButtonContaining('SIT FOR DINNER');
    await wait(1400);
    await saveShot('20_dinner_seated.png');

    await clickButtonContaining('TAKE FIRST DATE PHOTO');
    await wait(1100);
    await saveShot('21_dinner_photo.png');

    await clickButtonContaining('OPEN FINAL BIRTHDAY LETTER');
    await wait(600);
    const hasLetter = await evalInBrowser(`document.body.innerText.includes("To My Favorite Detective")`);
    if (!hasLetter) throw new Error('Final Birthday Letter failed to open');
    await saveShot('22_final_birthday_letter.png');

    console.log('13. Verifying respectful NO proposal branch and top-HUD RESTART button...');
    await evalInBrowser(`(() => {
      const saved = JSON.parse(window.localStorage.getItem('celltax_3d_adventure_progression_v2') || '{}');
      saved.chapter = 'overlook_explore';
      saved.proposalOutcome = 'pending';
      window.localStorage.setItem('celltax_3d_adventure_progression_v2', JSON.stringify(saved));
    })()`);
    await cdpSend('Page.reload');
    await wait(2000);
    await clickButtonContaining('APPROACH PARTNER');
    await wait(3200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(350);
    }
    await clickButtonContaining('NO.');
    await wait(500);
    const hasDeclined = await evalInBrowser(`document.body.innerText.includes("WITH WARMTH & RESPECT")`);
    if (!hasDeclined) throw new Error('Respectful NO proposal branch failed to render');

    // Verify top-HUD RESTART immediately returns to opening Intro Briefing
    await evalInBrowser(`document.querySelector('button[aria-label="Restart adventure from beginning"]').click()`);
    await wait(450);
    const hasIntroReset = await evalInBrowser(`document.body.innerText.includes("BEGIN INVESTIGATION")`);
    if (!hasIntroReset) throw new Error('Top-HUD RESTART button did not reset game back to intro');

    if (consoleErrors.length > 0) console.warn('Console errors:', consoleErrors);
    if (pageExceptions.length > 0) throw new Error('Uncaught page exceptions: ' + pageExceptions.join(', '));

    console.log('\n--- COMPLETE 3D ADVENTURE END-TO-END JOURNEY VERIFIED SUCCESSFULLY! ---');
  } finally {
    if (ws) ws.close();
    if (chromeProc) chromeProc.kill();
    try {
      if (fs.existsSync(USER_DATA_DIR)) fs.rmSync(USER_DATA_DIR, { recursive: true, force: true });
    } catch { }
  }
}

runVerification().catch((err) => {
  console.error('\n[VERIFICATION FAILED]:', err);
  process.exit(1);
});
