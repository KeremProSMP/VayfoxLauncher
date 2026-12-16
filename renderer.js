
const $ = (selector) => document.querySelector(selector);

const STORAGE = {
  name: 'vayfox-player-name',
  theme: 'vayfox-theme',
  avatar: 'vayfox-avatar'
};

const api = window.vayfox;

// ============================
// SAYFA GEÇİŞLERİ
// ============================

function page(pageName) {
  document.querySelectorAll('.page').forEach(section => {
    section.classList.remove('visible');
  });

  const selectedPage = document.getElementById(pageName);

  if (selectedPage) {
    selectedPage.classList.add('visible');
  }

  document.querySelectorAll('nav [data-page]').forEach(button => {
    button.classList.toggle('sel', button.dataset.page === pageName);
  });

  const headings = {
    home: 'Hoş geldin!',
    servers: 'Sunucular',
    news: 'Duyurular',
    settings: 'Ayarlar',
    about: 'Hakkında',
    ai: 'Vayfox AI'
  };

  const heading = $('#heading');

  if (heading) {
    heading.textContent = headings[pageName] || 'Vayfox Launcher';
  }
}

function setupNavigation() {
  document.querySelectorAll('nav [data-page]').forEach(button => {
    button.addEventListener('click', () => {
      page(button.dataset.page);
    });
  });
}

window.page = page;

// ============================
// OYUNCU ADI
// ============================

function setupPlayerName() {
  const input = $('#playerName');
  const headerUser = $('.user');
  const profileName = $('#profileName');

  if (!input) return;

  input.value = localStorage.getItem(STORAGE.name) || '';

  function updateName() {
    const name = input.value.trim() || 'Oyuncu';

    if (headerUser) {
      headerUser.textContent = '●　' + name;
    }

    if (profileName) {
      profileName.textContent = name;
    }
  }

  input.addEventListener('input', () => {
    localStorage.setItem(STORAGE.name, input.value.trim());
    updateName();
  });

  updateName();
}

// ============================
// AVATAR SİSTEMİ
// ============================

function setupAvatar() {
  const avatar = $('#profileAvatar');
  const input = $('#avatarInput');
  const button = $('#changeAvatar');

  if (!avatar || !input || !button) return;

  const savedAvatar = localStorage.getItem(STORAGE.avatar);

  if (savedAvatar) {
    avatar.src = savedAvatar;
  }

  button.addEventListener('click', () => {
    input.click();
  });

  input.addEventListener('change', () => {
    const file = input.files?.[0];

    if (!file) return;

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/webp'
    ];

    if (!allowedTypes.includes(file.type)) {
      alert('PNG, JPG veya WEBP formatında fotoğraf seç.');
      input.value = '';
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      alert('Fotoğraf en fazla 8 MB olabilir.');
      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const image = new Image();

      image.onload = () => {
        const canvas = document.createElement('canvas');
        const maxSize = 256;

        const scale = Math.min(
          maxSize / image.width,
          maxSize / image.height,
          1
        );

        canvas.width = Math.round(image.width * scale);
        canvas.height = Math.round(image.height * scale);

        const context = canvas.getContext('2d');

        context.drawImage(
          image,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const compressed = canvas.toDataURL('image/jpeg', 0.82);

        try {
          localStorage.setItem(STORAGE.avatar, compressed);
          avatar.src = compressed;
        } catch (error) {
          alert('Fotoğraf kaydedilemedi. Daha küçük bir fotoğraf dene.');
          console.error(error);
        }
      };

      image.onerror = () => {
        alert('Fotoğraf açılamadı.');
      };

      image.src = reader.result;
    };

    reader.onerror = () => {
      alert('Fotoğraf okunamadı.');
    };

    reader.readAsDataURL(file);
  });
}

// ============================
// TEMA
// ============================

function setupTheme() {
  const select = $('#themeSelect');

  if (!select) return;

  const savedTheme = localStorage.getItem(STORAGE.theme) || 'dark';

  select.value = savedTheme;

  document.body.classList.toggle(
    'light-theme',
    savedTheme === 'light'
  );

  select.addEventListener('change', () => {
    const theme = select.value;

    localStorage.setItem(STORAGE.theme, theme);

    document.body.classList.toggle(
      'light-theme',
      theme === 'light'
    );
  });
}

// ============================
// MINECRAFT BAŞLATMA
// ============================

async function launch(edition) {
  if (!api?.launchMinecraft) {
    alert('Minecraft başlatma sistemi bulunamadı.');
    return;
  }

  try {
    const result = await api.launchMinecraft(edition);

    if (result?.success === false) {
      alert(result.message || 'Minecraft başlatılamadı.');
    } else if (typeof result === 'string') {
      alert(result);
    }
  } catch (error) {
    console.error(error);
    alert('Minecraft başlatılırken bir hata oluştu.');
  }
}

window.launch = launch;

// ============================
// ONLINE DUYURULAR
// ============================

async function loadNews() {
  const newsPage = $('#news');

  if (!newsPage || !api?.getNews) return;

  let container = $('#onlineNews');

  if (!container) {
    container = document.createElement('div');
    container.id = 'onlineNews';
    container.className = 'news-list';

    const panel = newsPage.querySelector('.panel');

    if (panel) {
      panel.appendChild(container);
    } else {
      newsPage.appendChild(container);
    }
  }

  container.textContent = 'Duyurular yükleniyor...';

  try {
    const result = await api.getNews();

    const announcements = Array.isArray(result)
      ? result
      : result?.announcements || result?.news || [];

    container.replaceChildren();

    if (!announcements.length) {
      container.textContent = 'Henüz yayınlanmış duyuru yok.';
      return;
    }

    announcements.forEach(item => {
      const card = document.createElement('article');
      card.className = 'news-card';

      const title = document.createElement('h3');
      title.textContent = item.title || 'Duyuru';

      const message = document.createElement('p');
      message.textContent = item.message || item.content || '';

      card.append(title, message);

      if (item.image && /^https:\/\//i.test(item.image)) {
        const image = document.createElement('img');

        image.src = item.image;
        image.alt = item.title || 'Duyuru görseli';
        image.loading = 'lazy';
        image.className = 'news-image';

        card.appendChild(image);
      }

      if (item.date) {
        const date = document.createElement('small');
        date.textContent = item.date;
        card.appendChild(date);
      }

      container.appendChild(card);
    });

  } catch (error) {
    console.error('Duyuru yükleme hatası:', error);
    container.textContent =
      'Duyurular yüklenemedi. İnternet bağlantını kontrol et.';
  }
}

// ============================
// GÜNCELLEME SİSTEMİ
// ============================

function setupUpdates() {
  const settings = $('#settings');

  if (!settings || !api) return;

  let panel = $('#updatePanel');

  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'updatePanel';
    panel.className = 'panel update-section';

    const title = document.createElement('h3');
    title.textContent = 'Vayfox Güncellemeleri';

    const status = document.createElement('p');
    status.id = 'updateStatus';
    status.textContent = 'Yeni sürümleri buradan kontrol edebilirsin.';

    const check = document.createElement('button');
    check.id = 'checkUpdates';
    check.className = 'red';
    check.textContent = 'Güncellemeleri kontrol et';

    const download = document.createElement('button');
    download.id = 'downloadUpdate';
    download.textContent = 'Güncellemeyi indir';
    download.hidden = true;

    const install = document.createElement('button');
    install.id = 'installUpdate';
    install.className = 'red';
    install.textContent = 'Güncellemeyi yükle';
    install.hidden = true;

    panel.append(title, status, check, download, install);
    settings.appendChild(panel);
  }

  const status = $('#updateStatus');
  const check = $('#checkUpdates');
  const download = $('#downloadUpdate');
  const install = $('#installUpdate');

  check?.addEventListener('click', async () => {
    status.textContent = 'Güncellemeler kontrol ediliyor...';

    try {
      const result = await api.checkForUpdates();

      if (result?.success === false) {
        status.textContent = result.message;
      }
    } catch (error) {
      console.error(error);
      status.textContent = 'Güncelleme kontrolü başarısız.';
    }
  });

  download?.addEventListener('click', async () => {
    status.textContent = 'Güncelleme indiriliyor...';

    try {
      const result = await api.downloadUpdate();

      if (result?.success === false) {
        status.textContent = result.message;
      }
    } catch (error) {
      console.error(error);
      status.textContent = 'Güncelleme indirilemedi.';
    }
  });

  install?.addEventListener('click', () => {
    api.installUpdate();
  });

  api.onUpdateStatus?.((data) => {
    if (!data) return;

    if (data.status === 'checking') {
      status.textContent = 'Güncellemeler kontrol ediliyor...';
    }

    if (data.status === 'available') {
      status.textContent = 'Yeni sürüm bulundu: ' + data.version;
      download.hidden = false;
    }

    if (data.status === 'not-available') {
      status.textContent = 'Launcher güncel. Yeni sürüm bulunamadı.';
      download.hidden = true;
    }

    if (data.status === 'downloading') {
      status.textContent = 'İndiriliyor: %' + data.percent;
    }

    if (data.status === 'downloaded') {
      status.textContent = 'Güncelleme indirildi. Yükleyebilirsin.';
      install.hidden = false;
    }

    if (data.status === 'error') {
      status.textContent = 'Güncelleme hatası: ' + data.message;
    }
  });
}

// ============================
// VAYFOX AI
// ============================

function setupVayfoxAI() {
  const input = $('#aiInput');
  const send = $('#aiSend');
  const messages = $('#aiMessages');
  const clear = $('#aiClear');

  if (!input || !send || !messages || !api?.askAI) return;

  function addMessage(text, type) {
    const message = document.createElement('div');

    message.className = 'ai-message ' + type;
    message.textContent = text;

    messages.appendChild(message);
    messages.scrollTop = messages.scrollHeight;

    return message;
  }

  async function sendQuestion() {
    const question = input.value.trim();

    if (!question) return;

    addMessage(question, 'user');
    input.value = '';
    send.disabled = true;

    const loading = addMessage(
      'Vayfox AI düşünüyor...',
      'assistant'
    );

    try {
      const result = await api.askAI(question);

      loading.textContent =
        result?.answer || 'Cevap alınamadı.';

      loading.title =
        'Kategori: ' + (result?.category || 'Genel') +
        ' | Eşleşme: %' + (result?.confidence || 0);

    } catch (error) {
      console.error('Vayfox AI:', error);
      loading.textContent = 'Bir hata oluştu. Lütfen tekrar dene.';
    }

    send.disabled = false;
    input.focus();
    messages.scrollTop = messages.scrollHeight;
  }

  send.addEventListener('click', sendQuestion);

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      sendQuestion();
    }
  });

  clear?.addEventListener('click', () => {
    messages.replaceChildren();

    addMessage(
      'Sohbet temizlendi! Yeni bir soru sorabilirsin. 🦊',
      'assistant'
    );
  });

  addMessage(
    'Merhaba! Ben Vayfox AI. Sana nasıl yardımcı olabilirim? 🚀',
    'assistant'
  );
}

// ============================
// UYGULAMAYI BAŞLAT
// ============================

document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupPlayerName();
  setupAvatar();
  setupTheme();
  setupUpdates();
  setupVayfoxAI();
  loadNews();

  page('home');
});
