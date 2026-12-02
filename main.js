
const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow() {
  const iconPath = path.join(__dirname, 'assets', 'vayfox.ico');

  const win = new BrowserWindow({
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

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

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

ipcMain.handle('launch-minecraft', async (_, edition) => {
  try {
    if (edition === 'bedrock') {
      await shell.openExternal('minecraft://');
      return { success: true };
    }

    if (edition === 'java') {
      return {
        success: false,
        message: 'Java Edition başlatma sistemi henüz yapılandırılmadı.'
      };
    }

    return { success: false, message: 'Geçersiz sürüm.' };
  } catch (error) {
    return {
      success: false,
      message: error.message
    };
  }
});
