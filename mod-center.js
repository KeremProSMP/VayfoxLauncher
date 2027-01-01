(() => {
  const style = `
  .mod-center{display:grid;gap:18px}
  .mod-hero{padding:24px;border:1px solid #28517b;border-radius:17px;background:radial-gradient(ellipse at 88% 20%,#2365a544,transparent 38%),linear-gradient(115deg,#142c4b,#0d1b30 65%,#10182a)}
  .mod-hero h2{font:700 25px 'Space Grotesk';margin:7px 0}.mod-hero p{color:#a7b9d0;font-size:12px;line-height:1.6;margin:0;max-width:700px}
  .mod-toolbar,.mod-filters{display:grid;grid-template-columns:minmax(180px,1.6fr) repeat(3,minmax(120px,1fr));gap:10px}
  .mod-center input,.mod-center select{min-width:0;width:100%;padding:12px 13px;border:1px solid #2a3c55;border-radius:9px;background:#091321;color:#f2f6fc;outline:none;font-size:11px}
  .mod-center input:focus,.mod-center select:focus{border-color:#4a9be2}
  .mod-center button{cursor:pointer}
  .mod-tabs{display:flex;gap:8px;flex-wrap:wrap}.mod-tab{padding:10px 15px;border:1px solid #2b405c;border-radius:9px;background:#111d2e;color:#9eb3cb;font-size:10px;font-weight:800}.mod-tab.active{background:linear-gradient(120deg,#347fe5,#2657bd);border-color:#4b9be7;color:white}
  .mod-actions{display:flex;gap:9px;align-items:center;flex-wrap:wrap}.mod-folder{display:flex;gap:9px;align-items:center;flex:1;min-width:230px}.mod-folder input{flex:1}.mod-small-btn{padding:11px 13px;border:1px solid #45617e;border-radius:9px;background:#ffffff08;color:#d7e7fa;font-size:10px;font-weight:700;white-space:nowrap}
  .mod-hint{color:#71869f;font-size:10px;line-height:1.6}.mod-results-head{display:flex;justify-content:space-between;align-items:center;gap:12px}.mod-results-head h3{font:600 16px 'Space Grotesk';margin:0}.mod-count{font-size:10px;color:#8095ae}
  .mod-results{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
  .mod-card{display:flex;gap:13px;padding:15px;border:1px solid var(--line);border-radius:13px;background:linear-gradient(145deg,#111d2e,#0e1929);min-width:0}
  .mod-icon{width:58px;height:58px;flex:0 0 58px;border-radius:11px;background:#1b3553;object-fit:cover}.mod-card-body{min-width:0;flex:1}.mod-card h4{font-size:12px;margin:1px 0 5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mod-card p{font-size:10px;color:#9aabc0;line-height:1.55;margin:0 0 9px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.mod-meta{display:flex;gap:9px;flex-wrap:wrap;color:#71869f;font-size:9px;margin-bottom:10px}.mod-card-foot{display:flex;justify-content:space-between;align-items:center;gap:8px}.mod-source{font-size:8px;letter-spacing:.7px;color:#80c9ed;font-weight:800}.mod-install{padding:8px 11px;border:0;border-radius:7px;background:#2876db;color:white;font-size:9px;font-weight:800}.mod-install:disabled{opacity:.5;cursor:wait}.mod-message{padding:17px;border:1px dashed #334b68;border-radius:12px;color:#9aabc0;font-size:11px;line-height:1.7;background:#0e1929}.mod-error{color:#ffb4b4}.mod-api-key{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mod-api-key label{font-size:9px;color:#8fa3bc;display:grid;gap:6px}
  body.light-theme .mod-center input,body.light-theme .mod-center select{background:#f7f9fc;color:#172438;border-color:#cbd8e6}
  body.light-theme .mod-card,body.light-theme .mod-tab:not(.active),body.light-theme .mod-message{background:#fff;color:#172438}
  body.light-theme .mod-card h4{color:#172438}body.light-theme .mod-card p{color:#64758c}
  @media(max-width:900px){.mod-toolbar,.mod-filters{grid-template-columns:1fr 1fr}.mod-results{grid-template-columns:1fr}}
  @media(max-width:560px){.mod-toolbar,.mod-filters,.mod-api-key{grid-template-columns:1fr}.mod-card{padding:12px}.mod-icon{width:46px;height:46px;flex-basis:46px}}
  `;
  function init() {
    if (!window.vayfox || document.getElementById('mod-center-page')) return;
    const nav = document.querySelector('nav');
    const item = document.createElement('button');
    item.className = 'nav-item';
    item.dataset.page = 'mods';
    item.innerHTML = '<span class="nav-icon">▧</span><span>Mod Merkezi</span><span class="nav-new">NEW</span>';
    nav.insertBefore(item, nav.querySelector('[data-page="news"]'));
    item.addEventListener('click', () => window.page('mods'));

    const page = document.createElement('section');
    page.id = 'mods';
    page.className = 'page';
    page.innerHTML = `
      <div class="mod-center">
        <div class="mod-hero"><span class="eyebrow">VAYFOX MOD LAB · 1.3.0</span><h2>Minecraft deneyimini genişlet.</h2><p>Modları, shader paketlerini ve kaynak paketlerini Modrinth ile CurseForge üzerinden keşfet. İçerikleri seçtiğin Minecraft oyun klasörüne yükle.</p></div>
        <div class="mod-tabs" role="tablist" aria-label="İçerik türü">
          <button class="mod-tab active" data-category="mods">▧ Modlar</button><button class="mod-tab" data-category="shaders">✧ Shader'lar</button><button class="mod-tab" data-category="resourcepacks">▦ Kaynak Paketleri</button><button class="mod-tab" data-category="installed">✓ Yüklü İçerikler</button>
        </div>
        <div id="installedCategoryWrap" style="display:none;max-width:320px"><select id="installedCategory"><option value="mods">Yüklü modlar</option><option value="shaders">Yüklü shader paketleri</option><option value="resourcepacks">Yüklü kaynak paketleri</option></select></div>
        <div class="panel">
          <div class="mod-toolbar"><input id="modQuery" placeholder="Mod, shader veya paket ara..." maxlength="100"><select id="modProvider"><option value="both">Modrinth + CurseForge</option><option value="modrinth">Yalnızca Modrinth</option><option value="curseforge">Yalnızca CurseForge</option></select><input id="modVersion" placeholder="Minecraft sürümü (örn. 1.21.4)" value="1.21.4"><select id="modLoader"><option value="">Tüm yükleyiciler</option><option>Forge</option><option>Fabric</option><option>NeoForge</option><option>Quilt</option></select></div>
          <div class="mod-api-key" style="margin-top:10px"><label>CurseForge API anahtarı <input id="curseforgeKey" type="password" autocomplete="off" placeholder="İsteğe bağlı · oturum boyunca kullanılır"></label><label>Minecraft oyun klasörü <div class="mod-folder"><input id="modFolder" readonly placeholder="Henüz seçilmedi"><button class="mod-small-btn" id="chooseModFolder">Klasör seç</button></div></label></div>
          <div class="mod-actions" style="margin-top:12px"><button class="primary-btn" id="searchMods">İÇERİKLERİ ARA <span>⌕</span></button><span class="mod-hint">CurseForge için kendi API anahtarın gerekir. Anahtar kaydedilmez; yalnızca arama ve indirme isteğinde kullanılır.</span></div>
        </div>
        <div class="panel modpack-panel"><div><span class="eyebrow">ONE-CLICK INSTALL</span><h3>Mod paketi yükle</h3><p>.mrpack uzantılı Modrinth .mrpack veya CurseForge .zip paketini tek seferde kur. CurseForge için API anahtarı gir.</p></div><button class="primary-btn" id="chooseModpack">MOD PAKETİ SEÇ</button><span id="modpackStatus" class="mod-hint">Paket kurulumu seçtiğin oyun klasörüne yapılır.</span></div><div class="mod-results-head"><h3 id="modResultsTitle">Öne çıkan modlar</h3><span class="mod-count" id="modCount">Arama yaparak başla</span></div>
        <div id="modResults" class="mod-results"><div class="mod-message">Bir kategori seç, Minecraft sürümünü kontrol et ve içerik aramaya başla. Yüklemeden önce modun açıklamasını ve uyumluluğunu incele.</div></div>
        <p class="mod-hint">Shader paketleri için Iris veya Oculus gibi uyumlu bir shader yükleyicisi gerekir. Güvenlik: Yalnızca güvendiğin geliştiricilerin içeriklerini yükle. Modlar Minecraft içinde kod çalıştırabilir. Vayfox, üçüncü taraf içeriklerin güvenliğini garanti etmez.</p>
      </div>`;
    document.querySelector('.main-area').insertBefore(page, document.querySelector('footer'));
    const style = document.createElement('style'); style.textContent = styleText; document.head.appendChild(style);

    let category = 'mods';
    let selectedFolder = '';
    const $ = id => document.getElementById(id);
    const results = $('modResults');
    const provider = () => $('modProvider').value;
    const key = () => $('curseforgeKey').value.trim();
    const filters = () => ({ category, provider: provider(), query: $('modQuery').value.trim(), gameVersion: $('modVersion').value.trim(), loader: $('modLoader').value, curseforgeKey: key() });

    document.querySelectorAll('[data-category]').forEach(button => button.addEventListener('click', () => {
      category = button.dataset.category;
      if (category !== 'installed') window.__vayfoxLastLocalCategory = category;
      else window.__vayfoxLastLocalCategory = window.__vayfoxLastLocalCategory || 'mods';
      $('installedCategoryWrap').style.display = category === 'installed' ? 'block' : 'none';
      document.querySelectorAll('[data-category]').forEach(el => el.classList.toggle('active', el === button));
      $('modResultsTitle').textContent = category === 'mods' ? 'Mod sonuçları' : category === 'shaders' ? 'Shader sonuçları' : category === 'resourcepacks' ? 'Kaynak paketi sonuçları' : 'Yüklü içerikler';
      if (category === 'installed') loadInstalled(); else search();
    }));
    $('chooseModFolder').addEventListener('click', async () => {
      const result = await window.vayfox.chooseModFolder();
      if (result?.success) { selectedFolder = result.folder; $('modFolder').value = selectedFolder; notify('Minecraft klasörü seçildi.'); if (category === 'installed') loadInstalled(); }
      else if (!result?.canceled) notify(result?.message || 'Klasör seçilemedi.');
    });
    $('installedCategory').addEventListener('change', () => { window.__vayfoxLastLocalCategory = $('installedCategory').value; loadInstalled(); });
    $('chooseModpack').addEventListener('click', async () => {
      try {
        if (!selectedFolder) { notify('Önce Minecraft oyun klasörünü seç.'); return; }
        const chosen = await window.vayfox.chooseModpack();
        if (chosen?.canceled || !chosen?.success) return;
        $('modpackStatus').textContent = 'Mod paketi kuruluyor…';
        $('chooseModpack').disabled = true;
        const result = await window.vayfox.installModpack({ file: chosen.file, targetDir: selectedFolder, curseforgeKey: key() });
        if (!result?.success) throw new Error(result?.message || 'Kurulum başarısız.');
        $('modpackStatus').textContent = result.profile.name + ' kuruldu · ' + result.installedFiles + ' dosya';
        const loaderName = ({fabric:'Fabric',forge:'Forge',quilt:'Quilt',neoforge:'NeoForge',Vanilla:'Vanilla'})[String(result.profile.loader).toLowerCase()] || 'Vanilla';
        try { await window.vayfox.saveProfile({ name: result.profile.name, gameVersion: result.profile.gameVersion || $('modVersion').value, loader: loaderName, gameDir: selectedFolder, ramMb: 4096 }); } catch (profileError) { notify('Paket kuruldu ancak profil kaydedilemedi: ' + profileError.message); }
        notify('Mod paketi kuruldu ve oyun profili oluşturuldu.');
      } catch (error) { $('modpackStatus').textContent = error.message; notify('Mod paketi kurulamadı: ' + error.message); }
      finally { $('chooseModpack').disabled = false; }
    });
    $('searchMods').addEventListener('click', search);
    $('modQuery').addEventListener('keydown', e => { if (e.key === 'Enter') search(); });
    $('modProvider').addEventListener('change', () => { if (provider() === 'curseforge' && !key()) notify('CurseForge araması için API anahtarı gir.'); });


    async function loadInstalled() {
      results.innerHTML = '<div class="mod-message">Yüklü içerikler taranıyor…</div>';
      $('modCount').textContent = 'Taranıyor';
      if (!selectedFolder) {
        results.innerHTML = '<div class="mod-message">Yüklü içerikleri görmek için önce Minecraft oyun klasörünü seç.</div>';
        $('modCount').textContent = 'Klasör seçilmedi';
        return;
      }
      const localCategory = window.__vayfoxLastLocalCategory || 'mods';
      $('installedCategory').value = localCategory;
      try {
        const response = await window.vayfox.listLocalMods({ gameFolder: selectedFolder, category: localCategory });
        if (!response?.success) throw new Error(response?.message || 'Klasör okunamadı.');
        results.replaceChildren();
        $('modCount').textContent = response.files.length + ' dosya';
        if (!response.files.length) {
          const empty = document.createElement('div'); empty.className = 'mod-message'; empty.textContent = 'Bu kategoride yüklü içerik bulunamadı.'; results.appendChild(empty); return;
        }
        response.files.forEach(file => {
          const card = document.createElement('article'); card.className = 'mod-card';
          const icon = document.createElement('div'); icon.className = 'mod-icon'; icon.style.display = 'grid'; icon.style.placeItems = 'center'; icon.style.color = '#8edcf5'; icon.textContent = '▧';
          const body = document.createElement('div'); body.className = 'mod-card-body';
          const title = document.createElement('h4'); title.textContent = file.name;
          const desc = document.createElement('p'); desc.textContent = file.enabled ? 'Minecraft tarafından yüklenebilir.' : 'Devre dışı; Minecraft tarafından yüklenmez.';
          const foot = document.createElement('div'); foot.className = 'mod-card-foot';
          const state = document.createElement('span'); state.className = 'mod-source'; state.textContent = file.enabled ? 'ETKİN' : 'DEVRE DIŞI';
          const controls = document.createElement('div'); controls.style.display = 'flex'; controls.style.gap = '6px';
          const toggle = document.createElement('button'); toggle.className = 'mod-install'; toggle.textContent = file.enabled ? 'KAPAT' : 'ETKİNLEŞTİR';
          toggle.addEventListener('click', async () => {
            const result = await window.vayfox.manageLocalMod({ gameFolder: selectedFolder, category: localCategory, fileName: file.name, action: file.enabled ? 'disable' : 'enable' });
            if (!result?.success) { notify(result?.message || 'İşlem yapılamadı.'); return; }
            notify(result.message); loadInstalled();
          });
          const remove = document.createElement('button'); remove.className = 'mod-small-btn'; remove.textContent = 'KALDIR';
          remove.addEventListener('click', async () => {
            if (!confirm(file.name + ' dosyası kalıcı olarak kaldırılsın mı?')) return;
            const result = await window.vayfox.manageLocalMod({ gameFolder: selectedFolder, category: localCategory, fileName: file.name, action: 'delete' });
            if (!result?.success) { notify(result?.message || 'Dosya kaldırılamadı.'); return; }
            notify(result.message); loadInstalled();
          });
          controls.append(toggle, remove); foot.append(state, controls); body.append(title, desc, foot); card.append(icon, body); results.appendChild(card);
        });
      } catch (error) {
        results.innerHTML = ''; const box = document.createElement('div'); box.className = 'mod-message mod-error'; box.textContent = error.message; results.appendChild(box);
        $('modCount').textContent = 'Hata';
      }
    }

    async function search() {
      results.innerHTML = '<div class="mod-message">İçerikler aranıyor…</div>';
      $('modCount').textContent = 'Aranıyor';
      $('searchMods').disabled = true;
      try {
        const response = await window.vayfox.searchMods(filters());
        if (!response?.success) throw new Error(response?.message || 'Arama başarısız.');
        renderResults(response.results || []);
        $('modCount').textContent = (response.results || []).length + ' sonuç';
        if (response.errors?.length) {
          const note = document.createElement('div'); note.className = 'mod-message mod-error'; note.style.gridColumn = '1/-1'; note.textContent = response.errors.join(' · '); results.appendChild(note);
        }
      } catch (error) {
        results.innerHTML = ''; const box = document.createElement('div'); box.className = 'mod-message mod-error'; box.textContent = error.message; results.appendChild(box);
        $('modCount').textContent = 'Hata';
      } finally { $('searchMods').disabled = false; }
    }
    function renderResults(items) {
      results.replaceChildren();
      if (!items.length) { const empty = document.createElement('div'); empty.className = 'mod-message'; empty.textContent = 'Sonuç bulunamadı. Arama kelimeni veya sürüm filtresini değiştir. CurseForge sonuçları için API anahtarı ekle.'; results.appendChild(empty); return; }
      items.forEach(item => {
        const card = document.createElement('article'); card.className = 'mod-card';
        const icon = document.createElement('img'); icon.className = 'mod-icon'; icon.alt = ''; icon.src = item.icon || 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22%3E%3Crect width=%2260%22 height=%2260%22 rx=%2210%22 fill=%22%231b3553%22/%3E%3Ctext x=%2230%22 y=%2239%22 font-size=%2230%22 text-anchor=%22middle%22 fill=%22%237edcf4%22%3EV%3C/text%3E%3C/svg%3E'; icon.referrerPolicy = 'no-referrer';
        const body = document.createElement('div'); body.className = 'mod-card-body';
        const title = document.createElement('h4'); title.textContent = item.title || 'İsimsiz içerik';
        const description = document.createElement('p'); description.textContent = item.description || 'Açıklama bulunmuyor.';
        const meta = document.createElement('div'); meta.className = 'mod-meta'; meta.textContent = (item.author || 'Bilinmiyor') + ' · ' + Number(item.downloads || 0).toLocaleString('tr-TR') + ' indirme';
        const foot = document.createElement('div'); foot.className = 'mod-card-foot';
        const source = document.createElement('span'); source.className = 'mod-source'; source.textContent = item.source === 'modrinth' ? 'MODRINTH' : 'CURSEFORGE';
        const install = document.createElement('button'); install.className = 'mod-install'; install.textContent = 'YÜKLE';
        install.addEventListener('click', async () => {
          if (!selectedFolder) { notify('Önce Minecraft oyun klasörünü seç.'); return; }
          if (!confirm('"' + item.title + '" içeriği seçtiğin Minecraft klasörüne yüklensin mi?')) return;
          install.disabled = true; install.textContent = 'İNDİRİLİYOR…';
          try {
            const response = await window.vayfox.installMod({ ...filters(), source: item.source, projectId: item.id, gameFolder: selectedFolder });
            if (!response?.success) throw new Error(response?.message || 'Yükleme başarısız.');
            notify(item.title + ' başarıyla yüklendi: ' + response.folder);
            install.textContent = 'YÜKLENDİ';
          } catch (error) { notify('Yükleme hatası: ' + error.message); install.disabled = false; install.textContent = 'TEKRAR DENE'; }
        });
        foot.append(source, install); body.append(title, description, meta, foot); card.append(icon, body);
        card.addEventListener('dblclick', () => { if (item.url) window.vayfox.openExternal(item.url); });
        results.appendChild(card);
      });
    }
  }
  const styleText = style;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();