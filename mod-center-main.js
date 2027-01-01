const fs = require('node:fs/promises');
const path = require('node:path');

const MODRINTH_API = 'https://api.modrinth.com/v2';
const CURSEFORGE_API = 'https://api.curseforge.com/v1';
const CURSEFORGE_CLASS = { mods: 6, resourcepacks: 12, shaders: 6552 };
const MODRINTH_TYPE = { mods: 'mod', resourcepacks: 'resourcepack', shaders: 'shader' };
const LOADERS = {
  Forge: { modrinth: 'forge', curseforge: 1 },
  Fabric: { modrinth: 'fabric', curseforge: 4 },
  Quilt: { modrinth: 'quilt', curseforge: 5 },
  NeoForge: { modrinth: 'neoforge', curseforge: 6 }
};

function cleanText(value, max = 100) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
function safeName(value) {
  return cleanText(value, 180).replace(/[<>:"/\\|?*\x00-\x1F]/g, '_').replace(/[. ]+$/g, '') || 'vayfox-download';
}
function jsonArray(value) {
  try { return JSON.parse(value); } catch { return []; }
}
async function fetchJson(url, options = {}) {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(25000) });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error('Kaynak sunucu HTTP ' + response.status + (body ? ': ' + body.slice(0, 180) : ''));
  }
  return response.json();
}
function normalizeModrinth(item, category) {
  return {
    id: item.project_id,
    title: item.title,
    description: item.description || '',
    icon: item.icon_url || '',
    downloads: item.downloads || 0,
    author: item.author || 'Bilinmiyor',
    slug: item.slug,
    source: 'modrinth',
    category,
    url: 'https://modrinth.com/' + MODRINTH_TYPE[category] + '/' + encodeURIComponent(item.slug)
  };
}
function normalizeCurseForge(item, category) {
  return {
    id: String(item.id),
    title: item.name,
    description: item.summary || '',
    icon: item.logo?.url || '',
    downloads: item.downloadCount || 0,
    author: item.authors?.[0]?.name || 'Bilinmiyor',
    slug: item.slug,
    source: 'curseforge',
    category,
    url: item.links?.websiteUrl || 'https://www.curseforge.com/minecraft/' + category + '/' + encodeURIComponent(item.slug)
  };
}

function registerModCenter({ ipcMain, dialog, getWindow }) {
  ipcMain.handle('mods:choose-folder', async () => {
    const result = await dialog.showOpenDialog(getWindow(), {
      title: 'Minecraft oyun klasörünü seç',
      properties: ['openDirectory', 'createDirectory']
    });
    if (result.canceled || !result.filePaths[0]) return { success: false, canceled: true };
    return { success: true, folder: result.filePaths[0] };
  });

  ipcMain.handle('mods:search', async (_, raw = {}) => {
    try {
      const category = ['mods', 'resourcepacks', 'shaders'].includes(raw.category) ? raw.category : 'mods';
      const provider = ['modrinth', 'curseforge', 'both'].includes(raw.provider) ? raw.provider : 'both';
      const query = cleanText(raw.query, 100);
      const gameVersion = cleanText(raw.gameVersion, 30);
      const loader = Object.hasOwn(LOADERS, raw.loader) ? raw.loader : '';
      const curseforgeKey = cleanText(raw.curseforgeKey, 300);
      const results = [];
      const errors = [];

      if (provider === 'modrinth' || provider === 'both') {
        try {
          const facets = [[`project_type:${MODRINTH_TYPE[category]}`]];
          if (gameVersion) facets.push([`versions:${gameVersion}`]);
          if (loader && category === 'mods') facets.push([`categories:${LOADERS[loader].modrinth}`]);
          const params = new URLSearchParams({
            query, limit: '24', index: 'relevance', facets: JSON.stringify(facets)
          });
          const data = await fetchJson(MODRINTH_API + '/search?' + params.toString(), {
            headers: { 'User-Agent': 'VayfoxLauncher/1.3.0 (mod-center)' }
          });
          results.push(...(data.hits || []).map(item => normalizeModrinth(item, category)));
        } catch (error) { errors.push('Modrinth: ' + error.message); }
      }

      if (provider === 'curseforge' || provider === 'both') {
        if (!curseforgeKey) {
          errors.push('CurseForge araması için CurseForge API anahtarı gerekiyor. Anahtarı yalnızca bu oturumda kullanabilirsin.');
        } else {
          try {
            const params = new URLSearchParams({
              gameId: '432', classId: String(CURSEFORGE_CLASS[category]),
              searchFilter: query, pageSize: '24', sortField: 'Popularity', sortOrder: 'desc'
            });
            if (gameVersion) params.set('gameVersion', gameVersion);
            if (loader && category === 'mods') params.set('modLoaderType', String(LOADERS[loader].curseforge));
            const data = await fetchJson(CURSEFORGE_API + '/mods/search?' + params.toString(), {
              headers: { 'x-api-key': curseforgeKey, 'Accept': 'application/json' }
            });
            results.push(...(data.data || []).map(item => normalizeCurseForge(item, category)));
          } catch (error) { errors.push('CurseForge: ' + error.message); }
        }
      }

      return { success: true, results, errors };
    } catch (error) {
      return { success: false, message: error.message, results: [] };
    }
  });

  ipcMain.handle('mods:install', async (_, raw = {}) => {
    try {
      const source = raw.source === 'curseforge' ? 'curseforge' : 'modrinth';
      const category = ['mods', 'resourcepacks', 'shaders'].includes(raw.category) ? raw.category : 'mods';
      const projectId = cleanText(String(raw.projectId || ''), 100);
      const gameFolder = cleanText(raw.gameFolder, 1000);
      const gameVersion = cleanText(raw.gameVersion, 30);
      const loader = Object.hasOwn(LOADERS, raw.loader) ? raw.loader : '';
      const curseforgeKey = cleanText(raw.curseforgeKey, 300);
      if (!projectId || !gameFolder) throw new Error('Önce Minecraft klasörünü seçmelisin.');

      let downloadUrl = '';
      let fileName = '';
      if (source === 'modrinth') {
        const params = new URLSearchParams();
        if (gameVersion) params.set('game_versions', JSON.stringify([gameVersion]));
        if (loader && category === 'mods') params.set('loaders', JSON.stringify([LOADERS[loader].modrinth]));
        const suffix = params.toString() ? '?' + params.toString() : '';
        const versions = await fetchJson(MODRINTH_API + '/project/' + encodeURIComponent(projectId) + '/version' + suffix, {
          headers: { 'User-Agent': 'VayfoxLauncher/1.3.0 (mod-center)' }
        });
        const version = versions.find(v => v.files?.some(f => f.primary)) || versions.find(v => v.files?.length);
        const file = version?.files?.find(f => f.primary) || version?.files?.[0];
        if (!file?.url) throw new Error('Seçilen Minecraft sürümü ve yükleyici için uyumlu dosya bulunamadı.');
        downloadUrl = file.url;
        fileName = file.filename;
      } else {
        if (!curseforgeKey) throw new Error('CurseForge yüklemesi için API anahtarı gerekli.');
        const params = new URLSearchParams();
        if (gameVersion) params.set('gameVersion', gameVersion);
        if (loader && category === 'mods') params.set('modLoaderType', String(LOADERS[loader].curseforge));
        params.set('pageSize', '50');
        const data = await fetchJson(CURSEFORGE_API + '/mods/' + encodeURIComponent(projectId) + '/files?' + params.toString(), {
          headers: { 'x-api-key': curseforgeKey, 'Accept': 'application/json' }
        });
        const file = (data.data || []).find(f => f.downloadUrl) || (data.data || [])[0];
        if (!file?.downloadUrl) throw new Error('CurseForge bu dosya için doğrudan indirme adresi sağlamadı.');
        downloadUrl = file.downloadUrl;
        fileName = file.fileName;
      }

      const parsed = new URL(downloadUrl);
      const allowedHosts = source === 'modrinth'
        ? ['cdn.modrinth.com']
        : ['edge.forgecdn.net', 'mediafilez.forgecdn.net'];
      if (parsed.protocol !== 'https:' || !allowedHosts.includes(parsed.hostname)) {
        throw new Error('Güvenlik nedeniyle izin verilmeyen indirme adresi engellendi.');
      }

      const response = await fetch(downloadUrl, { signal: AbortSignal.timeout(60000) });
      if (!response.ok) throw new Error('Dosya indirilemedi: HTTP ' + response.status);
      const length = Number(response.headers.get('content-length') || 0);
      if (length > 500 * 1024 * 1024) throw new Error('Dosya 500 MB sınırını aşıyor.');
      const bytes = Buffer.from(await response.arrayBuffer());
      if (bytes.length > 500 * 1024 * 1024) throw new Error('Dosya 500 MB sınırını aşıyor.');

      const targetName = safeName(fileName || projectId);
      const extension = path.extname(targetName).toLowerCase();
      const allowedExtensions = category === 'mods' ? ['.jar'] : ['.zip', '.jar'];
      if (!allowedExtensions.includes(extension)) throw new Error('Bu içerik türü için desteklenmeyen dosya uzantısı: ' + extension);
      const subfolder = category === 'mods' ? 'mods' : category === 'shaders' ? 'shaderpacks' : 'resourcepacks';
      const root = path.resolve(gameFolder);
      const targetDir = path.resolve(root, subfolder);
      if (!targetDir.startsWith(root + path.sep)) throw new Error('Geçersiz hedef klasör.');
      await fs.mkdir(targetDir, { recursive: true });
      let destination = path.join(targetDir, targetName);
      try { await fs.access(destination); destination = path.join(targetDir, path.parse(targetName).name + '-' + Date.now() + extension); } catch {}
      await fs.writeFile(destination, bytes, { flag: 'wx' });
      return { success: true, fileName: path.basename(destination), folder: subfolder, bytes: bytes.length };
    } catch (error) {
      return { success: false, message: error.message || String(error) };
    }
  });
  ipcMain.handle('mods:list-local', async (_, raw = {}) => {
    try {
      const category = ['mods', 'resourcepacks', 'shaders'].includes(raw.category) ? raw.category : 'mods';
      const gameFolder = cleanText(raw.gameFolder, 1000);
      if (!gameFolder) throw new Error('Minecraft oyun klasörünü seçmelisin.');
      const subfolder = category === 'mods' ? 'mods' : category === 'shaders' ? 'shaderpacks' : 'resourcepacks';
      const dir = path.resolve(path.resolve(gameFolder), subfolder);
      await fs.mkdir(dir, { recursive: true });
      const entries = await fs.readdir(dir, { withFileTypes: true });
      const allowed = category === 'mods' ? /\\.jar(?:\\.disabled)?$/i : /\\.(?:zip|jar)(?:\\.disabled)?$/i;
      return { success: true, files: entries.filter(e => e.isFile() && allowed.test(e.name)).map(e => ({
        name: e.name,
        enabled: !e.name.toLowerCase().endsWith('.disabled'),
        size: 0
      })) };
    } catch (error) { return { success: false, message: error.message, files: [] }; }
  });

  ipcMain.handle('mods:manage-local', async (_, raw = {}) => {
    try {
      const category = ['mods', 'resourcepacks', 'shaders'].includes(raw.category) ? raw.category : 'mods';
      const gameFolder = cleanText(raw.gameFolder, 1000);
      const fileName = cleanText(raw.fileName, 220);
      const action = ['enable', 'disable', 'delete'].includes(raw.action) ? raw.action : '';
      if (!gameFolder || !fileName || !action || path.basename(fileName) !== fileName) throw new Error('Geçersiz dosya işlemi.');
      const subfolder = category === 'mods' ? 'mods' : category === 'shaders' ? 'shaderpacks' : 'resourcepacks';
      const dir = path.resolve(path.resolve(gameFolder), subfolder);
      const target = path.resolve(dir, fileName);
      if (!target.startsWith(dir + path.sep)) throw new Error('Geçersiz dosya yolu.');
      const stat = await fs.lstat(target);
      if (!stat.isFile() || stat.isSymbolicLink()) throw new Error('Yalnızca normal dosyalar yönetilebilir.');
      if (action === 'delete') {
        await fs.unlink(target);
        return { success: true, message: 'Dosya kaldırıldı.' };
      }
      if (action === 'disable' && !fileName.toLowerCase().endsWith('.disabled')) {
        await fs.rename(target, target + '.disabled');
      } else if (action === 'enable' && fileName.toLowerCase().endsWith('.disabled')) {
        const enabledPath = target.slice(0, -'.disabled'.length);
        try { await fs.access(enabledPath); throw new Error('Aynı isimde etkin bir dosya zaten var.'); } catch (error) {
          if (error.message.includes('etkin bir dosya')) throw error;
        }
        await fs.rename(target, enabledPath);
      }
      return { success: true, message: action === 'disable' ? 'İçerik devre dışı bırakıldı.' : 'İçerik etkinleştirildi.' };
    } catch (error) { return { success: false, message: error.message || String(error) }; }
  });

}

module.exports = { registerModCenter };
