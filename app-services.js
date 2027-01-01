const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');
const net = require('node:net');
const { spawn } = require('node:child_process');
const { app, dialog, shell } = require('electron');

const DEFAULT_SERVERS = [
  { id: 'keremprosmp', name: 'KeremProSMP', host: '192.168.0.151', port: 19300, edition: 'Java / Bedrock' }
];
const safeId = value => String(value || '').toLowerCase().replace(/[^a-z0-9-_]/g, '-').slice(0, 48) || 'profile';
const clean = (value, max = 120) => typeof value === 'string' ? value.trim().slice(0, max) : '';
const dataPath = name => path.join(app.getPath('userData'), name + '.json');
async function readJson(name, fallback) {
  try { return JSON.parse(await fs.readFile(dataPath(name), 'utf8')); } catch { return fallback; }
}
async function writeJson(name, data) {
  await fs.mkdir(app.getPath('userData'), { recursive: true });
  await fs.writeFile(dataPath(name), JSON.stringify(data, null, 2), 'utf8');
}
async function fetchText(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(25000) });
  if (!response.ok) throw new Error('HTTP ' + response.status + ' · ' + url);
  return response.text();
}
async function download(url, destination, allowedHosts) {
  const parsed = new URL(url);
  if (parsed.protocol !== 'https:' || !allowedHosts.includes(parsed.hostname)) throw new Error('Güvenli olmayan indirme adresi engellendi.');
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw new Error('İndirme başarısız: HTTP ' + response.status);
  const buffer = Buffer.from(await response.arrayBuffer());
  if (buffer.length > 700 * 1024 * 1024) throw new Error('Dosya boyutu sınırı aşıldı.');
  await fs.writeFile(destination, buffer);
}
function safeJoin(root, relative) {
  const cleanPath = String(relative || '').replace(/\\/g, '/');
  if (!cleanPath || cleanPath.startsWith('/') || /^[a-z]:/i.test(cleanPath) || cleanPath.split('/').some(p => p === '..' || p === '')) {
    throw new Error('Mod paketinde geçersiz dosya yolu bulundu.');
  }
  const target = path.resolve(root, ...cleanPath.split('/'));
  if (!target.startsWith(path.resolve(root) + path.sep)) throw new Error('Dosya hedefi klasörün dışına çıkıyor.');
  return target;
}
function tcpPing(host, port, timeout = 2500) {
  return new Promise(resolve => {
    const socket = new net.Socket();
    const start = Date.now();
    let done = false;
    const finish = result => { if (done) return; done = true; socket.destroy(); resolve(result); };
    socket.setTimeout(timeout);
    socket.once('connect', () => finish({ online: true, latency: Date.now() - start }));
    socket.once('timeout', () => finish({ online: false, latency: null }));
    socket.once('error', () => finish({ online: false, latency: null }));
    socket.connect(port, host);
  });
}
async function runInstaller(javaPath, jar, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(javaPath || 'java', ['-jar', jar, ...args], { windowsHide: true, stdio: 'ignore' });
    const timer = setTimeout(() => { child.kill(); reject(new Error('Yükleyici 5 dakika içinde tamamlanmadı.')); }, 300000);
    child.once('error', error => { clearTimeout(timer); reject(new Error('Java başlatılamadı. Java 17 veya üzeri kurulu olmalı. ' + error.message)); });
    child.once('exit', code => { clearTimeout(timer); code === 0 ? resolve() : reject(new Error('Yükleyici hata koduyla kapandı: ' + code)); });
  });
}

function registerAppServices({ ipcMain }) {
  ipcMain.handle('profiles:list', async () => readJson('profiles', { activeId: 'default', items: [{ id: 'default', name: 'Varsayılan', gameVersion: '1.21.4', loader: 'Vanilla', gameDir: path.join(app.getPath('appData'), '.minecraft'), ramMb: 4096 }] }));
  ipcMain.handle('profiles:save', async (_, raw = {}) => {
    const state = await readJson('profiles', { activeId: 'default', items: [] });
    const name = clean(raw.name, 48);
    if (!name) throw new Error('Profil adı boş olamaz.');
    const id = safeId(raw.id || name);
    const item = { id, name, gameVersion: clean(raw.gameVersion, 20) || '1.21.4', loader: ['Vanilla','Forge','Fabric','NeoForge','Quilt'].includes(raw.loader) ? raw.loader : 'Vanilla', gameDir: clean(raw.gameDir, 1000) || path.join(app.getPath('appData'), '.minecraft'), ramMb: Math.max(1024, Math.min(16384, Number(raw.ramMb) || 4096)) };
    const items = Array.isArray(state.items) ? state.items : [];
    const index = items.findIndex(p => p.id === id);
    if (index >= 0) items[index] = item; else items.push(item);
    state.items = items; state.activeId = id;
    await writeJson('profiles', state);
    return { success: true, state };
  });
  ipcMain.handle('profiles:activate', async (_, id) => {
    const state = await readJson('profiles', { activeId: 'default', items: [] });
    if (!state.items.some(p => p.id === id)) throw new Error('Profil bulunamadı.');
    state.activeId = id; await writeJson('profiles', state); return { success: true, state };
  });
  ipcMain.handle('profiles:delete', async (_, id) => {
    if (id === 'default') throw new Error('Varsayılan profil silinemez.');
    const state = await readJson('profiles', { activeId: 'default', items: [] });
    state.items = state.items.filter(p => p.id !== id);
    if (state.activeId === id) state.activeId = 'default';
    await writeJson('profiles', state); return { success: true, state };
  });
  ipcMain.handle('profiles:choose-folder', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openDirectory','createDirectory'] });
    return result.canceled ? { canceled: true } : { success: true, folder: result.filePaths[0] };
  });

  ipcMain.handle('servers:list', async () => readJson('servers', DEFAULT_SERVERS));
  ipcMain.handle('servers:save', async (_, raw = {}) => {
    const items = await readJson('servers', DEFAULT_SERVERS);
    const name = clean(raw.name, 48), host = clean(raw.host, 253);
    const port = Math.max(1, Math.min(65535, Math.floor(Number(raw.port) || 25565)));
    if (!name || !host || /[^a-zA-Z0-9.:-]/.test(host)) throw new Error('Sunucu adı veya adresi geçersiz.');
    const id = safeId(raw.id || name);
    const item = { id, name, host, port, edition: ['Java','Bedrock','Java / Bedrock'].includes(raw.edition) ? raw.edition : 'Java' };
    const index = items.findIndex(s => s.id === id);
    if (index >= 0) items[index] = item; else items.push(item);
    await writeJson('servers', items); return { success: true, servers: items };
  });
  ipcMain.handle('servers:delete', async (_, id) => {
    const items = (await readJson('servers', DEFAULT_SERVERS)).filter(s => s.id !== id);
    await writeJson('servers', items); return { success: true, servers: items };
  });
  ipcMain.handle('servers:ping', async (_, raw = {}) => {
    const host = clean(raw.host, 253), port = Math.max(1, Math.min(65535, Number(raw.port) || 25565));
    if (!host || /[^a-zA-Z0-9.:-]/.test(host)) throw new Error('Sunucu adresi geçersiz.');
    return tcpPing(host, port);
  });

  ipcMain.handle('performance:stats', async () => {
    const total = os.totalmem(), free = os.freemem();
    return { platform: os.platform(), arch: os.arch(), cpu: os.cpus()?.[0]?.model || 'Bilinmiyor', cores: os.cpus()?.length || 0, ramTotal: total, ramFree: free, ramUsed: total - free, processRam: process.memoryUsage().rss, uptime: os.uptime() };
  });

  ipcMain.handle('appearance:save', async (_, raw = {}) => {
    const allowed = ['dark','light','ocean','purple'];
    const settings = { theme: allowed.includes(raw.theme) ? raw.theme : 'dark', accent: ['blue','cyan','violet','green'].includes(raw.accent) ? raw.accent : 'blue' };
    await writeJson('appearance', settings); return { success: true, settings };
  });
  ipcMain.handle('appearance:load', async () => readJson('appearance', { theme: 'dark', accent: 'blue' }));

  ipcMain.handle('loader:install', async (_, raw = {}) => {
    const loader = ['Fabric','Quilt','Forge','NeoForge'].includes(raw.loader) ? raw.loader : '';
    const gameVersion = clean(raw.gameVersion, 20), gameDir = clean(raw.gameDir, 1000), javaPath = clean(raw.javaPath, 1000) || 'java';
    if (!loader || !/^\d+\.\d+(\.\d+)?$/.test(gameVersion) || !gameDir) throw new Error('Yükleyici, Minecraft sürümü ve oyun klasörünü kontrol et.');
    const temp = path.join(app.getPath('temp'), 'vayfox-loader');
    await fs.mkdir(temp, { recursive: true });
    let jarUrl = '', args = [];
    if (loader === 'Fabric') {
      const list = JSON.parse(await fetchText('https://meta.fabricmc.net/v2/versions/installer'));
      const version = list.find(v => v.stable)?.version || list[0]?.version;
      jarUrl = 'https://maven.fabricmc.net/net/fabricmc/fabric-installer/' + version + '/fabric-installer-' + version + '.jar';
      args = ['client','-dir',gameDir,'-mcversion',gameVersion,'-loader','latest','-noprofile'];
    } else if (loader === 'Quilt') {
      const list = JSON.parse(await fetchText('https://meta.quiltmc.org/v3/versions/installer'));
      const version = list[0]?.version;
      jarUrl = 'https://maven.quiltmc.org/repository/release/org/quiltmc/quilt-installer/' + version + '/quilt-installer-' + version + '.jar';
      args = ['install','client',gameVersion,'latest','--install-dir',gameDir];
    } else if (loader === 'Forge') {
      const xml = await fetchText('https://maven.minecraftforge.net/net/minecraftforge/forge/maven-metadata.xml');
      const versions = [...xml.matchAll(/<version>([^<]+)<\/version>/g)].map(m => m[1]).filter(v => v.startsWith(gameVersion + '-'));
      const version = versions[versions.length - 1];
      if (!version) throw new Error('Bu Minecraft sürümü için Forge sürümü bulunamadı.');
      jarUrl = 'https://maven.minecraftforge.net/net/minecraftforge/forge/' + version + '/forge-' + version + '-installer.jar';
      args = ['--installClient', gameDir];
    } else {
      const xml = await fetchText('https://maven.neoforged.net/releases/net/neoforged/neoforge/maven-metadata.xml');
      const match = gameVersion.match(/^(\d+)\.(\d+)\.(\d+)$/);
      if (!match) throw new Error('Minecraft sürümü NeoForge ile eşleştirilemedi.');
      const prefix = match[2] + '.' + match[3] + '.';
      const versions = [...xml.matchAll(/<version>([^<]+)<\/version>/g)].map(m => m[1]).filter(v => v.startsWith(prefix));
      const version = versions[versions.length - 1];
      if (!version) throw new Error('Bu Minecraft sürümü için NeoForge bulunamadı.');
      jarUrl = 'https://maven.neoforged.net/releases/net/neoforged/neoforge/' + version + '/neoforge-' + version + '-installer.jar';
      args = ['--installClient', gameDir];
    }
    const jar = path.join(temp, loader.toLowerCase() + '-installer.jar');
    const host = loader === 'Fabric' ? ['maven.fabricmc.net'] : loader === 'Quilt' ? ['maven.quiltmc.org'] : loader === 'Forge' ? ['maven.minecraftforge.net'] : ['maven.neoforged.net'];
    await download(jarUrl, jar, host);
    await runInstaller(javaPath, jar, args);
    return { success: true, loader, gameVersion, message: loader + ' yükleyicisi kuruldu.' };
  });

  ipcMain.handle('modpack:choose', async () => {
    const result = await dialog.showOpenDialog({ properties: ['openFile'], filters: [{ name: 'Minecraft Modpack', extensions: ['mrpack','zip'] }] });
    return result.canceled ? { canceled: true } : { success: true, file: result.filePaths[0] };
  });

  ipcMain.handle('modpack:install', async (_, raw = {}) => {
    const source = clean(raw.file, 1000);
    const target = clean(raw.targetDir, 1000);
    const apiKey = clean(raw.curseforgeKey, 300);
    const ext = path.extname(source).toLowerCase();
    if (!source || !target || !['.mrpack','.zip'].includes(ext)) throw new Error('Bir .mrpack veya CurseForge .zip dosyası ve kurulum klasörü seçmelisin.');
    if (ext === '.zip' && !apiKey) throw new Error('CurseForge mod paketi için API anahtarı gerekli.');
    const yauzl = require('yauzl');
    const extractDir = path.join(app.getPath('temp'), 'vayfox-mrpack-' + Date.now());
    await fs.mkdir(extractDir, { recursive: true });
    try {
      let unpackedBytes = 0, archiveEntries = 0;
      await new Promise((resolve, reject) => {
        yauzl.open(source, { lazyEntries: true }, (error, zip) => {
          if (error || !zip) return reject(error || new Error('Mod paketi açılamadı.'));
          zip.readEntry();
          zip.on('entry', entry => {
            archiveEntries++;
            unpackedBytes += Number(entry.uncompressedSize || 0);
            if (archiveEntries > 20000 || unpackedBytes > 2 * 1024 * 1024 * 1024 || Number(entry.uncompressedSize || 0) > 500 * 1024 * 1024) { zip.close(); reject(new Error('Mod paketi arşiv boyutu veya dosya sayısı sınırını aşıyor.')); return; }
            if (/\/$/.test(entry.fileName)) { zip.readEntry(); return; }
            let dest;
            try { dest = safeJoin(extractDir, entry.fileName); } catch (e) { zip.close(); reject(e); return; }
            zip.openReadStream(entry, (streamError, stream) => {
              if (streamError) { zip.close(); reject(streamError); return; }
              fs.mkdir(path.dirname(dest), { recursive: true }).then(() => {
                const output = require('node:fs').createWriteStream(dest);
                stream.pipe(output);
                output.on('finish', () => zip.readEntry());
                output.on('error', reject);
              }).catch(reject);
            });
          });
          zip.on('end', resolve); zip.on('error', reject);
        });
      });
      await fs.mkdir(target, { recursive: true });
      let installed = 0, manifest, loader = 'Vanilla', gameVersion = '', name = 'Mod Paketi';
      if (ext === '.mrpack') {
        manifest = JSON.parse(await fs.readFile(path.join(extractDir, 'modrinth.index.json'), 'utf8'));
        if (manifest.game !== 'minecraft' || !Array.isArray(manifest.files)) throw new Error('Modrinth mod paketi manifesti geçersiz.');
        gameVersion = manifest.dependencies?.minecraft || '';
        name = clean(manifest.name, 48) || name;
        loader = Object.keys(manifest.dependencies || {}).find(k => ['fabric','forge','quilt','neoforge'].includes(k)) || 'Vanilla';
        for (const file of manifest.files) {
          if (!Array.isArray(file.downloads) || !file.downloads.length) continue;
          const dest = safeJoin(target, file.path);
          await fs.mkdir(path.dirname(dest), { recursive: true });
          await download(file.downloads[0], dest, ['cdn.modrinth.com','edge.forgecdn.net','mediafilez.forgecdn.net']);
          if (file.hashes?.sha1) {
            const crypto = require('node:crypto');
            const digest = crypto.createHash('sha1').update(await fs.readFile(dest)).digest('hex');
            if (digest !== file.hashes.sha1) { await fs.unlink(dest); throw new Error('Mod paketi dosya doğrulaması başarısız: ' + file.path); }
          }
          installed++;
        }
        await copySafeTree(path.join(extractDir, 'overrides'), target);
      } else {
        manifest = JSON.parse(await fs.readFile(path.join(extractDir, 'manifest.json'), 'utf8'));
        if (!Array.isArray(manifest.files) || !manifest.minecraft?.version) throw new Error('CurseForge manifest.json geçersiz.');
        gameVersion = manifest.minecraft.version;
        name = clean(manifest.name, 48) || name;
        const loaderEntry = (manifest.minecraft.modLoaders || []).find(x => x.primary) || (manifest.minecraft.modLoaders || [])[0];
        loader = loaderEntry?.id?.split('-')[0] || 'Vanilla';
        for (const file of manifest.files) {
          if (file.required === false) continue;
          const endpoint = 'https://api.curseforge.com/v1/mods/' + encodeURIComponent(file.projectID) + '/files/' + encodeURIComponent(file.fileID);
          const response = await fetch(endpoint, { headers: { 'x-api-key': apiKey, 'Accept': 'application/json' }, signal: AbortSignal.timeout(25000) });
          if (!response.ok) throw new Error('CurseForge dosyası alınamadı: HTTP ' + response.status);
          const details = await response.json();
          const url = details.data?.downloadUrl;
          if (!url) throw new Error('CurseForge bu mod dosyası için indirme adresi sağlamadı.');
          const dest = safeJoin(target, file.fileName);
          await fs.mkdir(path.dirname(dest), { recursive: true });
          await download(url, dest, ['edge.forgecdn.net','mediafilez.forgecdn.net']);
          installed++;
        }
        const overrides = clean(manifest.overrides, 100) || 'overrides';
        await copySafeTree(path.join(extractDir, overrides), target);
      }
      return { success: true, profile: { name, gameVersion, loader, installedFiles: installed }, installedFiles: installed };
    } finally { await fs.rm(extractDir, { recursive: true, force: true }).catch(() => {}); }
  });

  ipcMain.handle('open-folder', async (_, folder) => {
    const value = clean(folder, 1000);
    if (!value) throw new Error('Klasör yolu boş.');
    const error = await shell.openPath(path.resolve(value));
    return error ? { success: false, message: error } : { success: true };
  });
}
async function copySafeTree(source, target) {
  try {
    const entries = await fs.readdir(source, { withFileTypes: true });
    for (const entry of entries) {
      const from = path.join(source, entry.name);
      const to = safeJoin(target, entry.name);
      if (entry.isDirectory()) { await fs.mkdir(to, { recursive: true }); await copySafeTree(from, to); }
      else if (entry.isFile()) { await fs.mkdir(path.dirname(to), { recursive: true }); await fs.copyFile(from, to); }
    }
  } catch (error) { if (error.code !== 'ENOENT') throw error; }
}
module.exports = { registerAppServices };
