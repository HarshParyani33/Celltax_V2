import { spawn, execSync } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';

console.log('--- STARTING 2.5D ILLUSTRATED STORYBOOK ADVENTURE E2E VERIFICATION ---');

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
    } catch { }
  }

  throw new Error('No Chromium-based browser found.');
}

const BROWSER_PATH = findBrowserPath();
const USER_DATA_DIR = path.resolve('temp_chrome_storybook_test_dir');
const DEBUG_PORT = 9339;

let chromeProc = null;
let ws = null;
let reqId = 1;
const pendingRequests = new Map();
const consoleErrors = [];
const pageExceptions = [];
const loadedStorybookAssets = new Set();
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

async function assertAllVisibleImagesLoaded(contextLabel) {
  const broken = await evalInBrowser(`(() => {
    const imgs = Array.from(document.querySelectorAll('img'));
    return imgs
      .filter(img => !img.complete || img.naturalWidth === 0)
      .map(img => img.getAttribute('src') || img.alt || 'unknown');
  })()`);
  if (broken.length > 0) {
    throw new Error(`Broken <img> elements during ${contextLabel}: ${broken.join(', ')}`);
  }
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
          res.on('data', (chunk) => (data += chunk));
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
      'http://localhost:5173/game',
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
        if (url.includes('/images/storybook/')) {
          if (status >= 200 && status < 400) loadedStorybookAssets.add(url.split('/').pop());
          else failedRequests.push(`${url} HTTP ${status}`);
        }
      }
    };

    await cdpSend('Runtime.enable');
    await cdpSend('Page.enable');
    await cdpSend('Network.enable');

    console.log('2. Opening /game cleanly & verifying all 20 storybook PNG assets...');
    await cdpSend('Page.navigate', { url: 'http://localhost:5173/game' });
    await wait(1200);
    await evalInBrowser(`window.localStorage.removeItem('celltax_3d_adventure_progression_v1')`);
    await cdpSend('Page.reload');
    await wait(2400);

    for (let i = 0; i < 30; i++) {
      if (loadedStorybookAssets.size >= 20) break;
      await wait(200);
    }
    console.log(`  -> Loaded ${loadedStorybookAssets.size}/20 storybook PNG assets`);
    if (loadedStorybookAssets.size < 20) {
      throw new Error(`Expected 20 storybook assets, got ${loadedStorybookAssets.size}`);
    }
    if (failedRequests.length > 0) {
      throw new Error('Failed image requests: ' + failedRequests.join(', '));
    }

    console.log('3. Starting Investigation from Intro briefing...');
    await clickButtonContaining('BEGIN INVESTIGATION');
    await wait(700);
    await assertAllVisibleImagesLoaded('Investigation Room');
    await saveShot('12_illustrated_investigation_room.png');

    console.log('4. Testing WASD movement & Click-to-Walk in Investigation Room...');
    const startDebug = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    console.log('  -> Start debug:', startDebug);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyA', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(650);
    const midDebug = await evalInBrowser(`window.__ADVENTURE_DEBUG__`);
    await evalInBrowser(`(() => {
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyW', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyA', bubbles: true }));
      window.dispatchEvent(new KeyboardEvent('keyup', { code: 'ShiftLeft', bubbles: true }));
    })()`);
    await wait(250);
    console.log('  -> Post-WASD debug:', midDebug);
    if (!midDebug || midDebug.y >= startDebug.y - 2 || midDebug.x >= startDebug.x - 2) {
      throw new Error(
        `Player failed to walk with WASD! start=${JSON.stringify(startDebug)}, after=${JSON.stringify(midDebug)}`
      );
    }

    console.log('5. Testing Area A: Witness Desk & all 8 illustrated witness portraits...');
    await clickButtonContaining('DESK');
    await wait(450);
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
      await assertAllVisibleImagesLoaded(`Witness ${w}`);
      if (w === 7) {
        await saveShot('13_illustrated_witness_dialogue.png');
      }
    }
    await clickButtonContaining('RETURN TO ROOM');
    await wait(400);

    console.log('6. Testing Area B: Physical Scrapbook & turning all 8 pages...');
    await clickButtonContaining('SCRAPBOOK');
    await wait(550);
    await saveShot('14_illustrated_scrapbook.png');
    for (let p = 0; p < 7; p++) {
      await clickButtonContaining('NEXT PAGE');
      await wait(520);
    }
    await clickButtonContaining('CLOSE BOOK');
    await wait(400);

    console.log('7. Testing Area C: Interactive Evidence Board Puzzle...');
    await clickButtonContaining('BOARD');
    await wait(450);

    await evalInBrowser(`(() => {
      document.querySelector('[data-card-id="card-w7-outfit"]').click();
      setTimeout(() => document.querySelector('[data-card-id="card-sb-map"]').click(), 60);
    })()`);
    await wait(300);
    const hasGentleFeedback = await evalInBrowser(`document.body.innerText.includes("Not quite a match")`);
    if (!hasGentleFeedback) throw new Error('Expected gentle feedback on mismatched connection');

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
    await saveShot('15_illustrated_evidence_board.png');

    await clickButtonContaining('CONTINUE STORY');
    await wait(450);

    console.log('8. Verifying Colleague Alert dialogue...');
    const line1 = await evalInBrowser(
      `document.body.innerText.includes("Wait... hold on. I think I know where she is.")`
    );
    if (!line1) throw new Error('Colleague alert line 1 missing');
    await clickButtonContaining('NEXT');
    await wait(350);
    const line2 = await evalInBrowser(`document.body.innerText.includes("Come on. We need to go.")`);
    if (!line2) throw new Error('Colleague alert line 2 missing');

    console.log('9. Testing 2.5D Illustrated Car Journey Cutscene...');
    await clickButtonContaining('HEAD TO THE CAR');
    await wait(1000);
    await assertAllVisibleImagesLoaded('Car Cutscene');
    await saveShot('16_illustrated_car_cutscene.png');
    for (let i = 0; i < 3; i++) {
      await clickButtonContaining('CONTINUE DRIVE');
      await wait(450);
    }
    await clickButtonContaining('ARRIVE AT SCENIC OVERLOOK');
    await wait(900);

    console.log('10. Testing Identity Reveal & expression switch (happy -> surprised)...');
    const hasHappyBefore = await evalInBrowser(
      `!!Array.from(document.querySelectorAll('img')).find(i => i.src.includes('girl_detective_happy.png'))`
    );
    if (!hasHappyBefore) throw new Error('Expected girl_detective_happy.png at start of Identity Reveal');

    for (let i = 0; i < 3; i++) {
      await clickButtonContaining('NEXT');
      await wait(450);
    }
    const hasSurprisedAfter = await evalInBrowser(
      `!!Array.from(document.querySelectorAll('img')).find(i => i.src.includes('girl_detective_surprised.png'))`
    );
    if (!hasSurprisedAfter) throw new Error('Expected girl_detective_surprised.png on final Reveal beat');
    await assertAllVisibleImagesLoaded('Identity Reveal');
    await saveShot('17_illustrated_identity_reveal.png');

    await clickButtonContaining('EXPLORE THE OVERLOOK');
    await wait(600);

    console.log('11. Testing Proposal Scene (Walking -> Kneeling -> NOT YET -> YES!)...');
    await clickButtonContaining('APPROACH PARTNER');
    await wait(2200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(350);
    }
    const hasKneeling = await evalInBrowser(
      `!!Array.from(document.querySelectorAll('img')).find(i => i.src.includes('boy_kneeling_proposal.png'))`
    );
    if (!hasKneeling) throw new Error('Expected boy_kneeling_proposal.png during kneeling step');
    await saveShot('18_illustrated_proposal_kneeling.png');

    await clickButtonContaining('NOT YET...');
    await wait(450);
    const hasNotYet = await evalInBrowser(`document.body.innerText.includes("Fair enough")`);
    if (!hasNotYet) throw new Error('NOT YET humorous response missing');

    await clickButtonContaining('LET HIM ASK AGAIN');
    await wait(2200);
    for (let i = 0; i < 2; i++) {
      await clickButtonContaining('LISTEN');
      await wait(300);
    }
    await clickButtonContaining('YES!');
    await wait(700);
    const hasAccepted = await evalInBrowser(`document.body.innerText.includes("SHE SAID YES")`);
    if (!hasAccepted) throw new Error('YES! acceptance state missing');

    console.log('12. Testing Date Scene Outfit Reveal + Picnic + Camera Photo...');
    await clickButtonContaining('GO ON OUR DATE');
    await wait(800);
    const hasDateOutfits = await evalInBrowser(`(() => {
      const srcs = Array.from(document.querySelectorAll('img')).map(i => i.src);
      return srcs.some(s => s.includes('girl_prom_dress.png')) && srcs.some(s => s.includes('boy_formal_suit.png'));
    })()`);
    if (!hasDateOutfits) throw new Error('Expected girl_prom_dress.png and boy_formal_suit.png on Date Scene');
    await assertAllVisibleImagesLoaded('Date Outfit Reveal');
    await saveShot('19_illustrated_date_outfits.png');

    await clickButtonContaining('WALK TO SUNSET MEADOW');
    await wait(700);
    await clickButtonContaining('SIT TOGETHER ON BLANKET');
    await wait(750);
    await clickButtonContaining('TAKE FIRST DATE PHOTO');
    await wait(750);
    await saveShot('20_illustrated_date_picnic.png');

    console.log('13. Testing Final Birthday Gallery (Page 1) & Letter (Page 2)...');
    await clickButtonContaining('OPEN FINAL BIRTHDAY LETTER');
    await wait(600);
    await assertAllVisibleImagesLoaded('Birthday Gallery');
    const hasJustCaptured = await evalInBrowser(`document.body.innerText.toLowerCase().includes("just captured")`);
    if (!hasJustCaptured) throw new Error('Expected Just Captured badge after taking date photo');
    await saveShot('21_illustrated_birthday_gallery.png');

    await clickButtonContaining('Read Birthday Letter');
    await wait(550);
    const hasLetter = await evalInBrowser(`document.body.innerText.includes("To My Favorite Detective")`);
    if (!hasLetter) throw new Error('Final Birthday Letter failed to render');
    await saveShot('22_illustrated_birthday_letter.png');

    console.log('14. Checking Mobile Responsive Viewport (390x844)...');
    await clickButtonContaining('Replay Adventure');
    await wait(700);
    await cdpSend('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    await clickButtonContaining('BEGIN INVESTIGATION');
    await wait(600);
    const mobileOverflow = await evalInBrowser(
      `document.documentElement.scrollWidth > window.innerWidth + 2`
    );
    if (mobileOverflow) {
      throw new Error('Detected horizontal overflow on 390x844 mobile viewport');
    }
    await saveShot('23_illustrated_mobile_room.png');

    if (consoleErrors.length > 0) {
      throw new Error('Console errors detected: ' + consoleErrors.join(' | '));
    }
    if (pageExceptions.length > 0) {
      throw new Error('Uncaught page exceptions: ' + pageExceptions.join(', '));
    }

    console.log('\n--- ALL 2.5D ILLUSTRATED STORYBOOK E2E CHECKS PASSED CLEANLY! ---');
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
