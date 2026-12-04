
const names = {
  home: 'Hoş geldin!',
  servers: 'Sunucular',
  news: 'Duyurular',
  settings: 'Ayarlar',
  about: 'Hakkında'
};

// SAYFA SİSTEMİ
function page(id) {
  document.querySelectorAll('.page').forEach(element => {
    element.classList.toggle('visible', element.id === id);
  });

  document.querySelectorAll('nav button').forEach(button => {
    button.classList.toggle('sel', button.dataset.page === id);
  });

  const heading = document.getElementById('heading');
  if (heading) heading.textContent = names[id] || 'Vayfox';

  if (id === 'news') loadNews();
}

document.querySelectorAll('nav button').forEach(button => {
  button.addEventListener('click', () => page(button.dataset.page));
});

// OYUNCU ADI
const playerInput = document.querySelector('#playerName');
const userDisplay = document.querySelector('.user');

function loadPlayerName() {
  const savedName = localStorage.getItem('vayfox-player-name') || '';

  if (playerInput) playerInput.value = savedName;

  if (userDisplay) {
    userDisplay.textContent = '●  ' + (savedName || 'Oyuncu');
  }
}

if (playerInput) {
  playerInput.addEventListener('input', () => {
    const name = playerInput.value.trim().slice(0, 16);

    localStorage.setItem('vayfox-player-name', name);

    if (userDisplay) {
      userDisplay.textContent = '●  ' + (name || 'Oyuncu');
    }
  });
}

// TEMA SİSTEMİ
const themeSelect = document.querySelector('#themeSelect');

function applyTheme(theme) {
  const selectedTheme = theme === 'light' ? 'light' : 'dark';

  document.body.classList.toggle(
    'light-theme',
    selectedTheme === 'light'
  );

  if (themeSelect) {
    themeSelect.value = selectedTheme;
  }

  localStorage.setItem('vayfox-theme', selectedTheme);
}

if (themeSelect) {
  applyTheme(localStorage.getItem('vayfox-theme') || 'dark');

  themeSelect.addEventListener('change', () => {
    applyTheme(themeSelect.value);
  });
}

// MINECRAFT BAŞLATMA
async function launch(edition) {
  try {
    const result = await window.vayfox.launchMinecraft(edition);

    if (result && result.success) {
      alert('Minecraft başlatma isteği gönderildi!');
    } else {
      alert(result?.message || 'Minecraft açılamadı.');
    }
  } catch (error) {
    alert('Hata: ' + error.message);
  }
}

// ONLINE DUYURULAR
let newsLoading = false;

async function loadNews() {
  const panel = document.querySelector('#news .panel');

  if (!panel || newsLoading) return;

  newsLoading = true;
  panel.innerHTML = '<h2>Duyurular</h2><p>Duyurular yükleniyor...</p>';

  try {
    const result = await window.vayfox.getNews();

    if (!result.success) {
      throw new Error(result.message || 'Duyurular alınamadı.');
    }

    panel.innerHTML = `
      <label>HABERLER</label>
      <h2>Duyurular</h2>
    `;

    if (!Array.isArray(result.announcements) || result.announcements.length === 0) {
      panel.innerHTML += '<p>Henüz duyuru yok.</p>';
      return;
    }

    result.announcements.forEach(item => {
      const article = document.createElement('article');
      article.className = 'news-card';

      const category = document.createElement('label');
      category.textContent = String(item.category || item.type || 'DUYURU');

      const title = document.createElement('h3');
      title.textContent = String(item.title || 'Başlıksız duyuru');

      const date = document.createElement('small');
      date.textContent = String(item.date || '');

      const message = document.createElement('p');
      message.textContent = String(item.message || item.description || '');

      article.append(category, title, date);

      const imageUrl = item.imageUrl || item.image;

      if (
        typeof imageUrl === 'string' &&
        imageUrl.startsWith('https://')
      ) {
        const image = document.createElement('img');
        image.className = 'news-image';
        image.src = imageUrl;
        image.alt = String(item.imageAlt || item.title || 'Duyuru görseli');
        image.loading = 'lazy';
        image.onerror = () => image.remove();

        article.appendChild(image);
      }

      article.appendChild(message);

      if (item.important === true) {
        const important = document.createElement('strong');
        important.className = 'news-important';
        important.textContent = '★ ÖNEMLİ';
        article.appendChild(important);
      }

      panel.appendChild(article);
    });

  } catch (error) {
    panel.innerHTML = '<h2>Duyurular</h2>';

    const message = document.createElement('p');
    message.textContent = 'Duyurular yüklenemedi: ' + error.message;

    const retry = document.createElement('button');
    retry.className = 'red';
    retry.textContent = 'Tekrar dene';
    retry.onclick = loadNews;

    panel.append(message, retry);

  } finally {
    newsLoading = false;
  }
}

// GÜNCELLEME EKRANI
const settingsPanel = document.querySelector('#settings .panel');
const updateSection = document.createElement('section');

updateSection.className = 'update-section';

updateSection.innerHTML = `
  <hr>
  <h2>Vayfox Güncellemeleri</h2>
  <p>Launcher'ın en son sürümünü kontrol et.</p>
  <p id="update-status-text">Henüz kontrol yapılmadı.</p>
  <div id="update-progress-area"></div>
  <button id="update-check" class="red">Güncellemeleri kontrol et</button>
  <button id="update-download" class="red" hidden>Güncellemeyi indir</button>
  <button id="update-install" class="red" hidden>Şimdi yeniden başlat ve kur</button>
`;

if (settingsPanel) {
  settingsPanel.appendChild(updateSection);
}

const updateStatusText = document.getElementById('update-status-text');
const updateProgressArea = document.getElementById('update-progress-area');
const checkButton = document.getElementById('update-check');
const downloadButton = document.getElementById('update-download');
const installButton = document.getElementById('update-install');

function showUpdateStatus(data) {
  if (!data || !updateStatusText) return;

  downloadButton.hidden = true;
  installButton.hidden = true;

  switch (data.status) {
    case 'checking':
      updateStatusText.textContent = 'Güncellemeler kontrol ediliyor...';
      break;

    case 'available':
      updateStatusText.textContent = 'Yeni sürüm bulundu: ' + data.version;
      downloadButton.hidden = false;
      break;

    case 'not-available':
      updateStatusText.textContent = 'Launcher güncel! Sürüm: ' + data.version;
      break;

    case 'downloading':
      updateStatusText.textContent = 'Güncelleme indiriliyor: %' + data.percent;
      updateProgressArea.textContent = 'İndirme: %' + data.percent;
      break;

    case 'downloaded':
      updateStatusText.textContent = 'Güncelleme indirildi. Kuruluma hazır!';
      installButton.hidden = false;
      break;

    case 'error':
      updateStatusText.textContent = 'Güncelleme hatası: ' + data.message;
      break;
  }
}

// GÜNCELLEME OLAYLARI
if (window.vayfox?.onUpdateStatus) {
  window.vayfox.onUpdateStatus(showUpdateStatus);
}

// GÜNCELLEME KONTROLÜ
if (checkButton) {
  checkButton.addEventListener('click', async () => {
    checkButton.disabled = true;
    updateStatusText.textContent = 'Kontrol ediliyor...';
    updateProgressArea.textContent = '';

    try {
      const result = await window.vayfox.checkForUpdates();

      if (!result.success) {
        updateStatusText.textContent = result.message;
      }
    } catch (error) {
      updateStatusText.textContent = error.message;
    } finally {
      checkButton.disabled = false;
    }
  });
}

// GÜNCELLEMEYİ İNDİR
if (downloadButton) {
  downloadButton.addEventListener('click', async () => {
    downloadButton.disabled = true;
    updateStatusText.textContent = 'İndirme başlatılıyor...';

    try {
      const result = await window.vayfox.downloadUpdate();

      if (!result.success) {
        updateStatusText.textContent = result.message;
      }
    } catch (error) {
      updateStatusText.textContent = error.message;
    } finally {
      downloadButton.disabled = false;
    }
  });
}

// GÜNCELLEMEYİ YÜKLE
if (installButton) {
  installButton.addEventListener('click', async () => {
    await window.vayfox.installUpdate();
  });
}

// BAŞLANGIÇ
loadPlayerName();
page('home');
