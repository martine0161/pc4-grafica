import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { chromium } from 'playwright';

const server = spawn(
  process.execPath,
  ['node_modules/vite/bin/vite.js', 'preview', '--port', '4177', '--strictPort'],
  { stdio: 'ignore' }
);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  await wait(2000);
  const browser = await chromium.launch({
    headless: true,
    args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-webgl'],
  });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });

  const consoleErrors = [];
  const failedRequests = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => consoleErrors.push(String(err)));
  page.on('response', (res) => {
    if (res.status() >= 400) failedRequests.push(`${res.status()} ${res.url()}`);
  });
  page.on('requestfailed', (req) => failedRequests.push(`FAILED ${req.url()}`));

  await page.goto('http://localhost:4177/?debug=1', { waitUntil: 'networkidle' });
  await wait(1500);

  await page.locator('#start-btn').click();
  await wait(400);
  await page.evaluate(() => {
    if (document.pointerLockElement) document.exitPointerLock();
  });

  // 1. Verify debug overlay & initial Estación Honorio Delgado spawn
  const debugBadge = page.locator('#debug-overlay-badge');
  assert.equal(await debugBadge.isVisible(), true, 'Debug overlay badge must be visible with ?debug=1');
  const initialDebug = await debugBadge.textContent();
  assert.ok(initialDebug?.includes('Zone:honorio'), `Expected Zone:honorio, got ${initialDebug}`);

  // 2. Verify Metropolitano boarding prompt and board with [E]
  const metroPrompt = page.locator('#metro-prompt');
  assert.equal(await metroPrompt.isVisible(), true, 'Metropolitano boarding prompt must be visible');
  await page.keyboard.press('KeyE');
  await wait(1200);
  const ridingText = await metroPrompt.textContent();
  assert.ok(ridingText?.includes('Viajando en Metropolitano'), `Expected riding state, got ${ridingText}`);

  // 3. Verify Puerta 4 is flat (Ground:0.00) and HUD active zone updates
  await page.locator('[data-zone="puerta4"]').click();
  await page.waitForFunction(() =>
    document.getElementById('debug-overlay-badge')?.textContent?.includes('Zone:puerta4')
  );
  const p4Debug = await debugBadge.textContent();
  assert.ok(p4Debug?.includes('Ground:0.00'), `Expected Ground:0.00 at Puerta 4, got ${p4Debug}`);

  // 4. Verify Pinacoteca interior floor height (Ground:0.90)
  await page.locator('[data-zone="pinacoteca"]').click();
  await page.waitForFunction(() =>
    document.getElementById('debug-overlay-badge')?.textContent?.includes('Zone:pinacoteca')
  );
  const pinDebug = await debugBadge.textContent();
  assert.ok(pinDebug?.includes('Ground:0.90'), `Expected Ground:0.90 at Pinacoteca, got ${pinDebug}`);

  assert.deepEqual(consoleErrors, [], `Unexpected console errors: ${consoleErrors.join('; ')}`);
  assert.deepEqual(failedRequests, [], `Unexpected failed requests: ${failedRequests.join('; ')}`);

  console.log('E2E walkthrough passed: Honorio Delgado -> Bus [E] -> Puerta 4 (Ground:0.00) -> Pinacoteca (Ground:0.90)');
  await browser.close();
}

try {
  await run();
} finally {
  server.kill();
}
