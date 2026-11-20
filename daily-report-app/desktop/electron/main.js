const { app, BrowserWindow, dialog, shell } = require('electron');
const http = require('http');
const path = require('path');
const { spawn } = require('child_process');
const { startServer, stopServer, PORT } = require('../server');

const SERVER_URL = `http://127.0.0.1:${PORT}`;
let mainWindow = null;
let isQuitting = false;
let ownsServer = false;

function handleInstallerEvent() {
  const event = process.argv[1];
  if (process.platform !== 'win32' ||
      !['--squirrel-install', '--squirrel-updated', '--squirrel-uninstall', '--squirrel-obsolete'].includes(event)) {
    return false;
  }

  if (event === '--squirrel-obsolete') {
    app.quit();
    return true;
  }

  const updateExe = path.resolve(path.dirname(process.execPath), '..', 'Update.exe');
  const action = event === '--squirrel-uninstall' ? '--removeShortcut' : '--createShortcut';
  const update = spawn(updateExe, [action, path.basename(process.execPath)], { windowsHide: true });
  update.once('error', () => app.quit());
  update.once('close', () => app.quit());
  return true;
}

function isExistingReportServer() {
  return new Promise(resolve => {
    const request = http.get(SERVER_URL, response => {
      let body = '';
      response.setEncoding('utf8');
      response.on('data', chunk => body += chunk);
      response.on('end', () => {
        resolve(response.statusCode === 200 && body.includes('日报与周报管理'));
      });
    });
    request.setTimeout(1500, () => {
      request.destroy();
      resolve(false);
    });
    request.on('error', () => resolve(false));
  });
}

function focusMainWindow() {
  if (!mainWindow) return;
  if (mainWindow.isMinimized()) mainWindow.restore();
  mainWindow.focus();
}

function createMainWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 960,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    title: '日报与周报管理工具',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url) && !url.startsWith(SERVER_URL)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (url !== SERVER_URL && !url.startsWith(`${SERVER_URL}/`)) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.loadURL(SERVER_URL);
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

async function startApplication() {
  try {
    if (!await isExistingReportServer()) {
      await startServer();
      ownsServer = true;
    }
    createMainWindow();
  } catch (error) {
    dialog.showErrorBox(
      '日报与周报管理工具启动失败',
      `本地服务无法启动。\n\n${error.message}\n\n请检查 3456 端口是否已被其他程序占用。`
    );
    app.quit();
  }
}

if (!handleInstallerEvent()) {
  const gotSingleInstanceLock = app.requestSingleInstanceLock();
  if (!gotSingleInstanceLock) {
    app.quit();
  } else {
    app.on('second-instance', focusMainWindow);

    app.whenReady().then(startApplication);

    app.on('activate', () => {
      if (!mainWindow) startApplication();
      else focusMainWindow();
    });

    app.on('window-all-closed', () => {
      if (process.platform !== 'darwin') app.quit();
    });

    app.on('before-quit', event => {
      if (isQuitting) return;
      event.preventDefault();
      isQuitting = true;
      const stop = ownsServer ? stopServer() : Promise.resolve();
      stop
        .catch(error => console.error('服务器停止失败:', error.message))
        .finally(() => app.exit(0));
    });
  }
}
