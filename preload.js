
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

  chooseModFolder: () => ipcRenderer.invoke('mods:choose-folder'),

  searchMods: filters => ipcRenderer.invoke('mods:search', filters),

  installMod: details => ipcRenderer.invoke('mods:install', details),

  listLocalMods: details => ipcRenderer.invoke('mods:list-local', details),

  manageLocalMod: details => ipcRenderer.invoke('mods:manage-local', details),

  openExternal: url => ipcRenderer.invoke('open-external', url),

  listProfiles: () => ipcRenderer.invoke('profiles:list'),
  saveProfile: data => ipcRenderer.invoke('profiles:save', data),
  activateProfile: id => ipcRenderer.invoke('profiles:activate', id),
  deleteProfile: id => ipcRenderer.invoke('profiles:delete', id),
  chooseProfileFolder: () => ipcRenderer.invoke('profiles:choose-folder'),
  listServers: () => ipcRenderer.invoke('servers:list'),
  saveServer: data => ipcRenderer.invoke('servers:save', data),
  deleteServer: id => ipcRenderer.invoke('servers:delete', id),
  pingServer: data => ipcRenderer.invoke('servers:ping', data),
  getPerformanceStats: () => ipcRenderer.invoke('performance:stats'),
  saveAppearance: data => ipcRenderer.invoke('appearance:save', data),
  loadAppearance: () => ipcRenderer.invoke('appearance:load'),
  installLoader: data => ipcRenderer.invoke('loader:install', data),
  chooseModpack: () => ipcRenderer.invoke('modpack:choose'),
  installModpack: data => ipcRenderer.invoke('modpack:install', data),
  openFolder: folder => ipcRenderer.invoke('open-folder', folder),

  onUpdateStatus: callback => {
    const listener = (_, data) => callback(data);

    ipcRenderer.on('update-status', listener);

    return () =>
      ipcRenderer.removeListener('update-status', listener);
  }
});
