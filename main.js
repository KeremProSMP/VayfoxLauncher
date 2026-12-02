const { app, BrowserWindow, ipcMain, shell } = require('electron');
const path = require('path');
function createWindow() {
  const win = new BrowserWindow({
    width: 1180, height: 760, minWidth: 900, minHeight: 620,
    autoHideMenuBar: true, backgroundColor: '#f4f5f7',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false }
  });
  win.loadFile('index.html');
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
ipcMain.handle('launch-minecraft', async (_, edition) => {
  const url = edition === 'bedrock' ? 'minecraft://' : 'minecraft://';
  return shell.openExternal(url);
});