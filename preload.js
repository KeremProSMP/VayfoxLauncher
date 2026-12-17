
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('vayfox', {
  launchMinecraft: edition =>
    ipcRenderer.invoke('launch-minecraft', edition),

  getNews: () =>
    ipcRenderer.invoke('get-news'),

  getServers: () =>
    ipcRenderer.invoke('get-servers'),

  askAI: question =>
    ipcRenderer.invoke('ai:ask', question),

  checkForUpdates: () =>
    ipcRenderer.invoke('check-for-updates'),

  downloadUpdate: () =>
    ipcRenderer.invoke('download-update'),

  installUpdate: () =>
    ipcRenderer.invoke('install-update'),

  onUpdateStatus: callback => {
    const listener = (_, data) => callback(data);

    ipcRenderer.on('update-status', listener);

    return () =>
      ipcRenderer.removeListener('update-status', listener);
  }
});
