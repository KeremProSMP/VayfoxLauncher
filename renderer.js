
const $ = (selector) => document.querySelector(selector);

const STORAGE = {
  name: 'vayfox-player-name',
  theme: 'vayfox-theme',
  avatar: 'vayfox-avatar'
};

const api = window.vayfox;

// -----------------------------
// SAYFA GEÇİŞLERİ
// -----------------------------

function setupNavigation() {
  const links = document.querySelectorAll('[data-page]');

  links.forEach(link => {
    link.addEventListener('click', () => {
      const page = link.dataset.page;

      document.querySelectorAll('.page').forEach(item => {
        item.classList.remove('active');
      });

      const target = $(`#${page}`);
      if (target) target.classList.add('active');

      links.forEach(item => item.classList.remove('active'));
      link.classList.add('active');

      const heading = $('#heading');
      if (heading) {
        heading.textContent = link.textContent.trim();
      }
    });
  });
}

// -----------------------------
// OYUNCU ADI
// -----------------------------

function setupPlayerName() {
  const input = $('#playerName');
  const headerUser = $('.user');
  const profileName = $('#profileName');

  const savedName = localStorage.getItem(STORAGE.name) || '';

  if (input) input.value = savedName;

  function updateName() {
    const name = input?.value.trim() || 'Oyuncu';

    if (headerUser) headerUser.textContent = name;
    if (profileName) profileName.textContent = name;
  }

  updateName();

  input?.addEventListener('input', () => {
    localStorage.setItem(STORAGE.name, input.value.trim());
    updateName();
  });
}

// -----------------------------
// PROFİL FOTOĞRAFI
// -----------------------------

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

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      alert('Lütfen PNG, JPG veya WEBP fotoğrafı seç.');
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

        const compressedAvatar = canvas.toDataURL('image/jpeg', 0.82);

        try {
          localStorage.setItem(STORAGE.avatar, compressedAvatar);
          avatar.src = compressedAvatar;
        } catch (error) {
          alert('Fotoğraf kaydedilemedi. Başka bir fotoğraf dene.');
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

// -----------------------------
// TEMA SİSTEMİ
// -----------------------------

function setupTheme() {
  const select = $('#themeSelect');

  const savedTheme = localStorage.getItem(STORAGE.theme) || 'dark';

  document.body.classList.toggle(
    'light-theme',
    savedTheme === 'light'
  );

  if (select) select.value = savedTheme;

  select?.addEventListener('change', () => {
    const theme = select.value;

    localStorage.setItem(STORAGE.theme, theme);

    document.body.classList.toggle(
      'light-theme',
      theme === 'light'
    );
  });
}

// -----------------------------
// MINECRAFT BAŞLATMA
// -----------------------------

async function launchMinecraft(edition) {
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
    alert('Minecraft başlatılırken hata oluştu.');
  }
}

function setupLaunchButtons() {
  $('#launchJava')?.addEventListener('click', () => {
    launchMinecraft('java');
  });

  $('#launchBedrock')?.addEventListener('click', () => {
    launchMinecraft('bedrock');
  });

  document.querySelectorAll('[data-edition]').forEach(button => {
    button.addEventListener('click', () => {
      launchMinecraft(button.dataset.edition);
    });
  });
}

// -----------------------------
// DUYURULAR
// -----------------------------

async function loadNews() {
  const container = $('#newsList') || $('.news-list');

  if (!container || !api?.getNews) return;

  container.textContent = 'Duyurular yükleniyor...';

  try {
    const result = await api.getNews();

    const announcements = Array.isArray(result)
      ? result
      : result?.announcements || result?.news || [];

    container.replaceChildren();

    if (!announcements.length) {
      container.textContent = 'Henüz duyuru yok.';
      return;
    }

    announcements.forEach(item => {
      const card = document.createElement('div');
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
    console.error('Duyuru hatası:', error);
    container.textContent = 'Duyurular yüklenemedi.';
  }
}

// -----------------------------
// GÜNCELLEME SİSTEMİ
// -----------------------------

function setupUpdates() {
  const settings = $('#settings');

  if (!settings || !api) return;

  let panel = $('#updatePanel');

  if (!panel) {
    panel = document.createElement('div');
    panel.id = 'updatePanel';
    panel.className = 'panel';

    const title = document.createElement('h3');
    title.textContent = 'Vayfox Güncellemeleri';

    const status = document.createElement('p');
    status.id = 'updateStatus';
    status.textContent = 'Güncellemeleri kontrol edebilirsin.';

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
      await api.checkForUpdates();
    } catch (error) {
      status.textContent = 'Kontrol başarısız oldu.';
      console.error(error);
    }
  });

  download?.addEventListener('click', async () => {
    status.textContent = 'Güncelleme indiriliyor...';

    try {
      await api.downloadUpdate();
    } catch (error) {
      status.textContent = 'İndirme başarısız oldu.';
      console.error(error);
    }
  });

  install?.addEventListener('click', () => {
    api.installUpdate();
  });

  api.onUpdateStatus?.((data) => {
    const message = data?.message || data?.status || 'Güncelleme durumu değişti.';
    status.textContent = message;

    if (data?.status === 'update-available') {
      download.hidden = false;
    }

    if (data?.status === 'update-downloaded') {
      install.hidden = false;
    }
  });
}

// -----------------------------
// BAŞLAT
// -----------------------------

document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupPlayerName();
  setupAvatar();
  setupTheme();
  setupLaunchButtons();
  setupUpdates();
  loadNews();
});
