const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require('playwright');

const preview = path.resolve(__dirname, '../preview');
const output = path.join(preview, 'verification');
const tabs = ['entry', 'daily', 'weekly', 'text', 'tasks', 'settings'];
const results = [];
const errors = [];
const network = [];
const layoutDifferences = [];

async function settle(page) {
  await page.waitForFunction(() => !document.querySelector('.tab-enter, [aria-busy="true"]'));
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}

async function selectTab(page, tab) {
  const nav = await page.locator('.pill-nav-center').isVisible() ? '.pill-nav-center' : '.mobile-panel-tabs';
  await page.locator(nav + ' [data-tab="' + tab + '"]').click();
  await page.locator('#view-' + tab).waitFor({ state: 'visible' });
  await settle(page);
}

async function geometry(page) {
  return page.evaluate(() => {
    const nodes = [...document.querySelectorAll('.tab-content.active [id], .tab-content.active .card, .tab-content.active .date-nav')];
    return nodes.map((node, index) => {
      const rect = node.getBoundingClientRect();
      return { key: node.id || node.className + '-' + index, x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    }).filter(rect => rect.width && rect.height);
  });
}

async function assertInvalidAppearance(page, id) {
  const field = page.locator('#' + id);
  await field.focus();
  await page.waitForFunction(fieldId => {
    const style = getComputedStyle(document.getElementById(fieldId));
    return style.borderTopColor === 'rgb(183, 52, 62)' && style.backgroundColor === 'rgb(252, 233, 236)';
  }, id);
  await page.screenshot({ path: path.join(output, id + '-error-focus.png'), fullPage: true, animations: 'disabled' });
  await field.evaluate(node => node.blur());
  await page.waitForFunction(fieldId => {
    const style = getComputedStyle(document.getElementById(fieldId));
    return style.borderTopColor === 'rgb(183, 52, 62)' && style.backgroundColor === 'rgb(252, 233, 236)';
  }, id);
  await page.screenshot({ path: path.join(output, id + '-error-blur.png'), fullPage: true, animations: 'disabled' });
}

async function compareLayout(page, label) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => { if (document.activeElement instanceof HTMLElement) document.activeElement.blur(); });
  const themed = await geometry(page);
  await page.evaluate(() => { document.querySelector('link[href="css/glass.css"]').disabled = true; });
  await settle(page);
  const original = await geometry(page);
  await page.evaluate(() => { document.querySelector('link[href="css/glass.css"]').disabled = false; });
  await settle(page);
  for (const item of themed) {
    const before = original.find(candidate => candidate.key === item.key);
    if (!before) { layoutDifferences.push({ label, element: item.key, missing: true }); continue; }
    for (const dimension of ['x', 'y', 'width', 'height']) {
      if (Math.abs(item[dimension] - before[dimension]) > 1) {
        layoutDifferences.push({ label, element: item.key, dimension, original: before[dimension], preview: item[dimension] });
      }
    }
  }
}

async function main() {
  await fs.mkdir(output, { recursive: true });
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 960 }, locale: 'zh-CN', timezoneId: 'Asia/Shanghai' });
    page.on('pageerror', error => errors.push(error.message));
    page.on('request', request => { if (/^https?:/.test(request.url())) network.push(request.url()); });
    await page.goto(pathToFileURL(path.join(preview, 'index.html')).href);
    await page.waitForFunction(() => document.querySelectorAll('#entryRecordList .timeline-item').length > 0);
    await page.screenshot({ path: path.join(output, 'startup-1440.png'), fullPage: true, animations: 'disabled' });
    await page.locator('#splashConfirm').click();
    await page.locator('#splashOverlay').waitFor({ state: 'hidden' });
    results.push('Standalone file opens with synthetic records and the themed startup reminder');

    for (const viewport of [{ width: 1440, height: 960 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      for (const tab of tabs) {
        await selectTab(page, tab);
        await compareLayout(page, viewport.width + '-' + tab);
        await page.locator('.app-panel').evaluate(node => { node.scrollTop = 0; });
        await page.screenshot({ path: path.join(output, tab + '-' + viewport.width + '.png'), fullPage: true, animations: 'disabled' });
        if (tab === 'tasks' || tab === 'settings') {
          await page.locator('.app-panel').evaluate(node => { node.scrollTop = node.scrollHeight; });
          await page.screenshot({ path: path.join(output, tab + '-bottom-' + viewport.width + '.png'), fullPage: true, animations: 'disabled' });
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        assert.equal(overflow, false, 'Document must fit at ' + viewport.width + ' on ' + tab);
      }
    }
    for (const viewport of [{ width: 1280, height: 800 }, { width: 1024, height: 768 }]) {
      await page.setViewportSize(viewport);
      await selectTab(page, 'entry');
      await compareLayout(page, viewport.width + '-entry');
      await page.screenshot({ path: path.join(output, 'entry-' + viewport.width + '.png'), fullPage: true, animations: 'disabled' });
    }
    results.push('All six tabs captured at 1440px and 390px; entry also checked at 1280px and 1024px');
    assert.deepEqual(layoutDifferences, [], 'Color/material changes must preserve control geometry');
    results.push('Original and glass-theme control positions and sizes match within one CSS pixel');

    await page.setViewportSize({ width: 1440, height: 960 });
    await selectTab(page, 'entry');
    await page.locator('#btnAddRecord').click();
    await page.waitForFunction(() => document.querySelector('#entryFormStatus').classList.contains('is-error'));
    await assertInvalidAppearance(page, 'inputProject');
    results.push('Existing required-field validation remains active');
    const initialCount = await page.locator('#entryRecordList .timeline-item').count();
    await page.locator('#inputTemplate').selectOption('daily');
    assert.equal(await page.locator('#inputProject').inputValue(), '公司内部');
    await page.locator('#btnAddRecord').click();
    await page.waitForFunction(count => document.querySelectorAll('#entryRecordList .timeline-item').length === count + 1, initialCount);
    await page.locator('#entryRecordList [data-entry-action="edit"]').last().click();
    await page.locator('#inputContent').fill('Preview edit verification');
    await page.locator('#btnModifyRecord').click();
    await page.waitForFunction(() => document.querySelector('#entryRecordList').textContent.includes('Preview edit verification'));
    page.once('dialog', dialog => dialog.accept());
    await page.locator('#entryRecordList [data-entry-action="delete"]').last().click();
    await page.waitForFunction(count => document.querySelectorAll('#entryRecordList .timeline-item').length === count, initialCount);
    results.push('Template, add, edit and delete work against preview memory');

    await selectTab(page, 'tasks');
    await page.locator('#btnSaveTask').click();
    await assertInvalidAppearance(page, 'taskTitle');
    const taskCount = await page.locator('.task-item').count();
    await page.locator('#taskTitle').fill('Preview task verification');
    await page.locator('#taskProgress').focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#taskProgress').getAttribute('aria-valuenow'), '25');
    await page.locator('#btnSaveTask').click();
    await page.waitForFunction(count => document.querySelectorAll('.task-item').length === count + 1, taskCount);
    const task = page.locator('.task-item').filter({ hasText: 'Preview task verification' });
    await task.locator('[title="编辑"]').click();
    await page.locator('#taskTitle').fill('Edited preview task verification');
    await page.locator('#btnSaveTask').click();
    await page.waitForFunction(() => document.querySelector('#pendingTaskList').textContent.includes('Edited preview task verification'));
    page.once('dialog', dialog => dialog.accept());
    await page.locator('.task-item').filter({ hasText: 'Edited preview task verification' }).locator('[title="删除"]').click();
    await page.waitForFunction(count => document.querySelectorAll('.task-item').length === count, taskCount);
    results.push('Task creation, editing, deletion and keyboard progress control work');

    await selectTab(page, 'settings');
    await page.locator('#pushChannel').selectOption('wecom');
    assert.equal(await page.locator('#wecomConfig').isVisible(), true);
    assert.equal(await page.locator('#serverchanConfig').isVisible(), false);
    await page.locator('#pushEnabled').check();
    await page.locator('#btnSavePush').click();
    assert.equal(await page.locator('#pushWecomWebhook').getAttribute('aria-invalid'), 'true');
    await assertInvalidAppearance(page, 'pushWecomWebhook');
    await page.locator('#pushEnabled').uncheck();
    await page.locator('#btnSavePush').click();
    await page.waitForFunction(() => document.querySelector('#pushStatus').classList.contains('is-success'));
    await page.locator('.secret-toggle[data-target="pushWecomWebhook"]').click();
    assert.equal(await page.locator('#pushWecomWebhook').getAttribute('type'), 'text');
    await page.locator('#btnTestPush').click();
    await page.waitForFunction(() => document.querySelector('#pushStatus').classList.contains('is-error'));
    results.push('Settings channel, validation, save, secret visibility and test feedback remain usable');
    results.push('Record, task and settings invalid fields retain red borders and pale-red fill, focused and blurred');

    await selectTab(page, 'text');
    assert.ok((await page.locator('#textContent').inputValue()).includes('工作周报'));
    await page.locator('#btnCopyText').click();
    await page.waitForFunction(() => document.querySelector('#toastRegion').textContent.includes('已复制'));
    results.push('Text report and existing copy feedback work');

    await page.emulateMedia({ reducedMotion: 'reduce' });
    await selectTab(page, 'entry');
    const motion = await page.locator('.pill-nav-center').evaluate(node => getComputedStyle(node, '::before').transitionDuration);
    assert.ok(parseFloat(motion) <= 0.001, 'Reduced-motion navigation must settle within 1ms');
    await page.locator('#btnAddRecord').hover();
    assert.equal(await page.locator('#btnAddRecord').evaluate(node => getComputedStyle(node).transform), 'none');
    results.push('Reduced motion removes navigation travel and button movement');

    await page.reload();
    await page.waitForFunction(() => document.querySelectorAll('#entryRecordList .timeline-item').length > 0);
    await page.locator('#splashConfirm').click();
    await page.locator('#splashOverlay').waitFor({ state: 'hidden' });
    assert.equal(await page.locator('#entryRecordList .timeline-item').count(), initialCount);
    results.push('Reload restores the original synthetic dataset');
    assert.deepEqual(network, [], 'Preview must not contact HTTP APIs or external services');
    assert.deepEqual(errors, [], 'Preview must not produce JavaScript errors');
    results.push('No HTTP requests, production-data access or JavaScript errors');
  } finally {
    await browser.close();
    await fs.writeFile(path.join(output, 'result.json'), JSON.stringify({ results, errors, network, layoutDifferences }, null, 2));
  }
  results.forEach(result => console.log('PASS: ' + result));
}

main().catch(error => { console.error(error); process.exitCode = 1; });
