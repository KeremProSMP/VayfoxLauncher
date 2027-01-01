
const {
  app,
  BrowserWindow,
  ipcMain,
  shell,
  dialog
} = require('electron');

const path = require('path');
const fs = require('fs');
const { autoUpdater } = require('electron-updater');
const { registerModCenter } = require('./mod-center-main');
const { registerAppServices } = require('./app-services');

const NEWS_URL =
  'https://raw.githubusercontent.com/KeremProSMP/VayfoxLauncher/main/news.json';

const VAYFOX_AI_URL =
  'https://vayfox-ai-server.hakantiyatro.workers.dev/chat';

let mainWindow;

registerModCenter({ ipcMain, dialog, getWindow: () => mainWindow });
registerAppServices({ ipcMain });

ipcMain.handle('open-external', async (_, url) => {
  try {
    const parsed = new URL(String(url));
    if (parsed.protocol !== 'https:') throw new Error('Yalnızca güvenli HTTPS bağlantıları açılabilir.');
    await shell.openExternal(parsed.toString());
    return { success: true };
  } catch (error) {
    return { success: false, message: error.message };
  }
});
function sendUpdateStatus(data) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send('update-status', data);
  }
}

function createWindow() {
  const iconPath = path.join(__dirname, 'assets', 'vayfox.ico');

  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 1000,
    minHeight: 650,
    center: true,
    autoHideMenuBar: true,
    backgroundColor: '#090a0e',
    title: 'Vayfox Launcher',

    ...(fs.existsSync(iconPath) ? { icon: iconPath } : {}),

    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'index.html'));

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

function setupUpdater() {
  autoUpdater.autoDownload = false;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.allowPrerelease = false;

  autoUpdater.on('checking-for-update', () =>
    sendUpdateStatus({ status: 'checking' })
  );

  autoUpdater.on('update-available', info =>
    sendUpdateStatus({
      status: 'available',
      version: info.version
    })
  );

  autoUpdater.on('update-not-available', info =>
    sendUpdateStatus({
      status: 'not-available',
      version: info.version
    })
  );

  autoUpdater.on('download-progress', progress =>
    sendUpdateStatus({
      status: 'downloading',
      percent: Math.round(progress.percent)
    })
  );

  autoUpdater.on('update-downloaded', info =>
    sendUpdateStatus({
      status: 'downloaded',
      version: info.version
    })
  );

  autoUpdater.on('error', error =>
    sendUpdateStatus({
      status: 'error',
      message: error.message
    })
  );
}

app.whenReady().then(() => {
  setupUpdater();
  createWindow();

  setTimeout(() => {
    if (app.isPackaged) {
      autoUpdater.checkForUpdates().catch(error => {
        sendUpdateStatus({
          status: 'error',
          message: error.message
        });
      });
    }
  }, 3000);

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// MINECRAFT
ipcMain.handle('launch-minecraft', async (_, edition) => {
  try {
    if (edition === 'bedrock') {
      await shell.openExternal('minecraft://');
      return { success: true };
    }

    if (edition === 'java') {
      return {
        success: false,
        message: 'Java Edition başlatma sistemi henüz eklenmedi.'
      };
    }

    return {
      success: false,
      message: 'Geçersiz Minecraft sürümü.'
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
});

// DUYURULAR
ipcMain.handle('get-news', async () => {
  try {
    const response = await fetch(NEWS_URL, {
      signal: AbortSignal.timeout(10000)
    });

    if (!response.ok) {
      throw new Error('HTTP ' + response.status);
    }

    const data = await response.json();

    return {
      success: true,
      announcements: Array.isArray(data.announcements)
        ? data.announcements
        : []
    };
  } catch (error) {
    return {
      success: false,
      message: error.message,
      announcements: []
    };
  }
});

// SUNUCULAR
ipcMain.handle('get-servers', async () => [
  {
    name: 'KeremProSMP',
    address: '192.168.0.151',
    port: 19300,
    version: 'Java / Bedrock'
  }
]);

// VAYFOX AI - CLOUDFLARE WORKERS AI
ipcMain.handle('ai:ask', async (_, question) => {
  const message = typeof question === 'string'
    ? question.trim()
    : '';

  if (!message) {
    return {
      success: false,
      answer: 'Önce bir mesaj yazmalısın.'
    };
  }

  if (message.length > 4000) {
    return {
      success: false,
      answer: 'Mesaj en fazla 4000 karakter olabilir.'
    };
  }

  try {
    const response = await fetch(VAYFOX_AI_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        message: message
      }),
      signal: AbortSignal.timeout(45000)
    });

    let data;

    try {
      data = await response.json();
    } catch {
      throw new Error('AI sunucusu geçerli JSON göndermedi.');
    }

    if (
      !response.ok ||
      data?.success !== true ||
      typeof data?.answer !== 'string' ||
      !data.answer.trim()
    ) {
      throw new Error(
        data?.error || 'Vayfox AI cevap veremedi.'
      );
    }

    return {
      success: true,
      answer: data.answer.trim(),
      category: 'Vayfox AI',
      confidence: 100,
      model: data.model || 'Cloudflare Workers AI'
    };

  } catch (error) {
    console.error('Vayfox AI bağlantı hatası:', error);

    return {
      success: false,
      answer:
        'Vayfox AI sunucusuna bağlanamadım. İnternet bağlantını kontrol edip tekrar dene.\n\nAyrıntı: ' +
        (error.message || String(error)),
      category: 'Bağlantı hatası',
      confidence: 0
    };
  }
});

// GÜNCELLEMELER
ipcMain.handle('check-for-updates', async () => {
  try {
    if (!app.isPackaged) {
      return {
        success: false,
        message: 'Kurulu EXE sürümünde çalışır.'
      };
    }

    const result = await autoUpdater.checkForUpdates();

    return {
      success: true,
      version: result?.updateInfo?.version || null
    };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
});

ipcMain.handle('download-update', async () => {
  try {
    if (!app.isPackaged) {
      return {
        success: false,
        message: 'Kurulu EXE sürümünde çalışır.'
      };
    }

    await autoUpdater.downloadUpdate();

    return { success: true };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
});

ipcMain.handle('install-update', () => {
  if (!app.isPackaged) {
    return {
      success: false,
      message: 'Kurulu EXE sürümünde çalışır.'
    };
  }

  autoUpdater.quitAndInstall();

  return { success: true };
});
