
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vayfox', {
  // Minecraft
  launchMinecraft: (edition) =>
    ipcRenderer.invoke('launch-minecraft', edition),

  // Online duyurular
  getNews: () =>
    ipcRenderer.invoke('get-news'),

  // Online sunucular
  getServers: () =>
    ipcRenderer.invoke('get-servers'),

  // Vayfox AI
  askAI: (question) =>
    ipcRenderer.invoke('ai:ask', question),

  // Güncelleme sistemi
  checkForUpdates: () =>
    ipcRenderer.invoke('check-for-updates'),

  downloadUpdate: () =>
    ipcRenderer.invoke('download-update'),

  installUpdate: () =>
    ipcRenderer.invoke('install-update'),

  // Güncelleme durumlarını dinle
  onUpdateStatus: (callback) => {
    const listener = (_, data) => callback(data);

    ipcRenderer.on('update-status', listener);

    return () => {
      ipcRenderer.removeListener('update-status', listener);
    };
  }
});
