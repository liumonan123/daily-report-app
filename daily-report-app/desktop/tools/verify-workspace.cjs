const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const net = require('node:net');

const root = path.resolve(__dirname, '../..');
const results = [];

async function freePort() {
  const socket = net.createServer();
  socket.listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  return port;
}

async function verifyService(entry, temporaryRoot) {
  const dataDir = path.join(temporaryRoot, entry.replace(/[/.]/g, '-'));
  const child = spawn(process.execPath, [path.join(__dirname, 'isolated-runtime.cjs')], {
    cwd: path.dirname(path.join(root, entry)),
    env: { ...process.env, DATA_DIR: dataDir, REPORT_TEST_ENTRY: entry, REPORT_TEST_PORT: '0' },
    stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
    windowsHide: true
  });
  const stopped = once(child, 'exit');
  try {
    const [{ port }] = await once(child, 'message');
    const base = 'http://127.0.0.1:' + port;
    const html = await (await fetch(base)).text();
    assert.ok(html.includes('id="view-settings"'));
    assert.ok(!html.includes('css/glass.css'), 'Production must retain its existing appearance');
    const post = await fetch(base + '/api/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        date: '2031-02-03', startTime: '08:30', endTime: '09:00',
        project: 'SplitVerification', category: 'Test', summary: 'Source move',
        content: 'Isolated source relocation test', status: '已完成'
      })
    });
    assert.equal(post.status, 201);
    const stored = JSON.parse(await fs.readFile(path.join(dataDir, '2031-02-03.json'), 'utf8'));
    assert.equal(stored.length, 1);
    assert.equal(stored[0].hours, 0.5);
    const summary = await (await fetch(base + '/api/daily-summary?date=2031-02-03')).json();
    assert.equal(summary.grandTotal, 0.5);
    const css = await fetch(base + '/css/style.css');
    assert.equal(css.status, 200);
    results.push(entry + ': startup, original UI, isolated persistence and summary passed');
  } finally {
    child.kill();
    await stopped;
  }
}

async function main() {
  const manifest = JSON.parse((await fs.readFile(path.join(root, 'docs/reorganization-manifest.json'), 'utf8')).replace(/^\uFEFF/, ''));
  for (const source of manifest) {
    for (const client of ['web', 'desktop']) {
      const body = await fs.readFile(path.join(root, client, source.original));
      assert.equal(crypto.createHash('sha256').update(body).digest('hex').toUpperCase(), source.sha256);
    }
  }
  results.push('All 14 shared production source copies match the pre-move SHA-256 manifest');
  const temporaryRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'report-workspace-check-'));
  for (const entry of ['web/server.js', 'desktop/server.js', 'server.js']) {
    await verifyService(entry, temporaryRoot);
  }

  const { _electron } = require('playwright');
  const executablePath = require('../node_modules/electron');
  const testPort = await freePort();
  const base = 'http://127.0.0.1:' + testPort;
  const application = await _electron.launch({
    executablePath,
    args: [path.join(__dirname, 'isolated-runtime.cjs'), '--user-data-dir=' + path.join(temporaryRoot, 'profile')],
    env: {
      ...process.env, DATA_DIR: path.join(temporaryRoot, 'electron-data'),
      REPORT_TEST_ENTRY: 'desktop/server.js', REPORT_TEST_PORT: String(testPort)
    },
    timeout: 30000
  });
  try {
    const page = await application.firstWindow();
    await page.waitForLoadState('domcontentloaded');
    assert.ok(page.url().startsWith(base));
    assert.equal(await page.locator('#splashConfirm').count(), 1);
    await page.locator('#splashConfirm').click();
    await page.locator('#splashOverlay').waitFor({ state: 'hidden' });
    for (const tab of ['daily', 'weekly', 'text', 'tasks', 'settings', 'entry']) {
      await page.locator('.pill-nav-center [data-tab="' + tab + '"]').click();
      await page.locator('#view-' + tab).waitFor({ state: 'visible' });
    }
    assert.equal(await page.locator('link[href="css/glass.css"]').count(), 0);
    results.push('Relocated Electron entry renders all six unchanged production tabs on an isolated test port');
  } finally {
    await application.close();
  }
  const stillRunning = await fetch(base, { signal: AbortSignal.timeout(700) }).then(() => true, () => false);
  assert.equal(stillRunning, false, 'Test services must stop');
  results.push('All verification services and the Electron test window stopped');
  const report = { verifiedAt: new Date().toISOString(), temporaryRoot, results };
  await fs.writeFile(path.join(root, 'docs/workspace-verification.json'), JSON.stringify(report, null, 2));
  results.forEach(result => console.log('PASS: ' + result));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
