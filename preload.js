const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('vayfox', {
  launchMinecraft: edition => ipcRenderer.invoke('launch-minecraft', edition)
});