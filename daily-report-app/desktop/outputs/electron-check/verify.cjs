const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { _electron } = require('playwright');

const executablePath = path.resolve(process.argv[2]);
const outputDir = __dirname;
const baseURL = 'http://127.0.0.1:3456';
const testDate = '2031-02-03';
const testContent = 'Electron desktop local persistence verification';
let application;
let secondInstance;
const results = [];

async function serviceRunning() {
  try {
    await fetch(baseURL, { signal: AbortSignal.timeout(1000) });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  assert.equal(await serviceRunning(), false, 'Port 3456 is already in use; do not touch the running service');
  const testRoot = await fs.mkdtemp(path.join(os.tmpdir(), 'daily-report-electron-'));
  const dataDir = path.join(testRoot, 'data');
  const profileDir = path.join(testRoot, 'profile');
  const env = { ...process.env, DATA_DIR: dataDir };
  const args = [`--user-data-dir=${profileDir}`];
  const pageErrors = [];

  async function launch() {
    application = await _electron.launch({ executablePath, args, env, timeout: 30000 });
    const page = await application.firstWindow();
    page.on('pageerror', error => pageErrors.push(error.message));
    await page.waitForLoadState('domcontentloaded');
    await page.locator('#splashConfirm').click();
    await page.locator('#splashOverlay').waitFor({ state: 'hidden' });
    await page.locator('#entryDate').fill(testDate);
    await page.locator('#entryDate').dispatchEvent('change');
    return page;
  }

  let page = await launch();
  const desktop = await application.evaluate(({ app, BrowserWindow }) => ({
    packaged: app.isPackaged,
    windows: BrowserWindow.getAllWindows().length,
    preferences: BrowserWindow.getAllWindows()[0].webContents.getLastWebPreferences()
  }));
  assert.equal(desktop.packaged, true);
  assert.equal(desktop.windows, 1);
  assert.equal(desktop.preferences.nodeIntegration, false);
  assert.equal(desktop.preferences.contextIsolation, true);
  assert.equal(desktop.preferences.sandbox, true);
  assert.equal(await page.evaluate(() => typeof require), 'undefined');
  results.push('Packaged EXE opens one isolated desktop window');

  await page.locator('#inputStart').fill('08:30');
  await page.locator('#inputEnd').fill('09:00');
  await page.locator('#inputProject').fill('DesktopTest');
  await page.locator('#inputCategory').fill('DesktopTest');
  await page.locator('#inputSummary').fill('ElectronDesktop');
  await page.locator('#inputContent').fill(testContent);
  const saveResponse = page.waitForResponse(response =>
    response.url() === `${baseURL}/api/records` && response.request().method() === 'POST');
  await page.locator('#btnAddRecord').click();
  assert.equal((await saveResponse).status(), 201);
  await page.waitForFunction(content =>
    document.querySelector('#entryRecordList').textContent.includes(content), testContent);
  const recordFile = path.join(dataDir, `${testDate}.json`);
  const stored = JSON.parse(await fs.readFile(recordFile, 'utf8'));
  assert.equal(stored.length, 1);
  assert.equal(stored[0].content, testContent);
  assert.equal(stored[0].hours, 0.5);
  results.push('Desktop form saves a JSON record to the isolated local data directory');

  for (const tab of ['daily', 'weekly', 'text', 'tasks', 'settings', 'entry']) {
    await page.locator(`.pill-tab-btn[data-tab="${tab}"]`).first().click();
    await page.locator(`#view-${tab}`).waitFor({ state: 'visible' });
  }
  await page.screenshot({ path: path.join(outputDir, 'desktop.png') });
  results.push('All six report/task/settings tabs render');

  secondInstance = spawn(executablePath, args, { env, stdio: 'ignore', windowsHide: true });
  const secondExit = once(secondInstance, 'exit');
  const timeout = setTimeout(() => secondInstance.kill(), 10000);
  const [exitCode] = await secondExit;
  clearTimeout(timeout);
  secondInstance = null;
  assert.equal(exitCode, 0, 'Duplicate launch must exit normally');
  assert.equal(await application.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().length), 1);
  assert.equal(await serviceRunning(), true);
  results.push('Duplicate launch exits without creating another window or service');

  await application.close();
  application = null;
  assert.equal(await serviceRunning(), false);
  results.push('Closing the desktop app stops its local service');

  page = await launch();
  await page.waitForFunction(content =>
    document.querySelector('#entryRecordList').textContent.includes(content), testContent);
  const response = await fetch(`${baseURL}/api/records?date=${testDate}`);
  const reloaded = await response.json();
  assert.equal(reloaded.records.length, 1);
  assert.equal(reloaded.records[0].id, stored[0].id);
  await page.screenshot({ path: path.join(outputDir, 'desktop-after-restart.png') });
  assert.deepEqual(pageErrors, []);
  results.push('Restart reloads the same saved record without JavaScript errors');

  await application.close();
  application = null;
  assert.equal(await serviceRunning(), false);

  process.env.DATA_DIR = dataDir;
  const { startServer, stopServer } = require('../../server');
  await startServer();
  try {
    await launch();
    await application.close();
    application = null;
    assert.equal(await serviceRunning(), true);
    results.push('Closing a desktop window preserves a pre-existing compatible local service');
  } finally {
    await stopServer();
  }

  const result = { executablePath, dataDir, results };
  await fs.writeFile(path.join(outputDir, 'result.json'), JSON.stringify(result, null, 2));
  for (const resultText of results) console.log(`PASS: ${resultText}`);
  console.log(`Evidence: ${outputDir}`);
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (secondInstance) secondInstance.kill();
  if (application) await application.close().catch(() => {});
});
