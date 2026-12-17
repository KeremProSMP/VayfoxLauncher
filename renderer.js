
const $ = selector => document.querySelector(selector);
const api = window.vayfox;

const STORAGE = {
  name: 'vayfox-player-name',
  theme: 'vayfox-theme',
  avatar: 'vayfox-avatar'
};

function page(name) {
  document.querySelectorAll('.page').forEach(el =>
    el.classList.remove('visible')
  );

  const selected = document.getElementById(name);

  if (selected) {
    selected.classList.add('visible');
  }

  document.querySelectorAll('nav [data-page]').forEach(button => {
    button.classList.toggle(
      'sel',
      button.dataset.page === name
    );
  });

  const headings = {
    home: 'Hoş geldin!',
    servers: 'Sunucular',
    news: 'Duyurular',
    ai: 'Vayfox AI',
    settings: 'Ayarlar',
    about: 'Hakkında'
  };

  $('#heading').textContent =
    headings[name] || 'Vayfox Launcher';
}

window.page = page;

function setupNavigation() {
  document.querySelectorAll('nav [data-page]').forEach(button => {
    button.addEventListener('click', () => {
      page(button.dataset.page);
    });
  });
}

function setupPlayerName() {
  const input = $('#playerName');
  const user = $('.user');
  const profile = $('#profileName');

  input.value = localStorage.getItem(STORAGE.name) || '';

  function update() {
    const name = input.value.trim() || 'Oyuncu';

    user.textContent = '● ' + name;
    profile.textContent = name;
  }

  input.addEventListener('input', () => {
    localStorage.setItem(STORAGE.name, input.value.trim());
    update();
  });

  update();
}

function setupAvatar() {
  const avatar = $('#profileAvatar');
  const input = $('#avatarInput');
  const button = $('#changeAvatar');

  const saved = localStorage.getItem(STORAGE.avatar);

  if (saved) {
    avatar.src = saved;
  }

  button.addEventListener('click', () => input.click());

  input.addEventListener('change', () => {
    const file = input.files[0];

    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      alert('PNG, JPG veya WEBP seç.');
      return;
    }

    if (file.size > 8 * 1024 * 1024) {
      alert('En fazla 8 MB fotoğraf seç.');
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      const img = new Image();

      img.onload = () => {
        const canvas = document.createElement('canvas');

        const scale = Math.min(
          256 / img.width,
          256 / img.height,
          1
        );

        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);

        canvas.getContext('2d').drawImage(
          img,
          0,
          0,
          canvas.width,
          canvas.height
        );

        const data = canvas.toDataURL('image/jpeg', 0.82);

        try {
          localStorage.setItem(STORAGE.avatar, data);
          avatar.src = data;
        } catch {
          alert('Fotoğraf kaydedilemedi.');
        }
      };

      img.src = reader.result;
    };

    reader.readAsDataURL(file);
  });
}

function setupTheme() {
  const select = $('#themeSelect');
  const saved = localStorage.getItem(STORAGE.theme) || 'dark';

  select.value = saved;

  document.body.classList.toggle(
    'light-theme',
    saved === 'light'
  );

  select.addEventListener('change', () => {
    localStorage.setItem(STORAGE.theme, select.value);

    document.body.classList.toggle(
      'light-theme',
      select.value === 'light'
    );
  });
}

async function launch(edition) {
  try {
    const result = await api.launchMinecraft(edition);

    if (result?.success === false) {
      alert(result.message);
    }
  } catch (error) {
    alert('Minecraft başlatılamadı: ' + error.message);
  }
}

window.launch = launch;

async function loadNews() {
  const container = $('#onlineNews');

  try {
    const result = await api.getNews();
    const items = result?.announcements || [];

    container.replaceChildren();

    if (!items.length) {
      container.textContent = 'Henüz duyuru yok.';
      return;
    }

    items.forEach(item => {
      const card = document.createElement('article');
      const title = document.createElement('h3');
      const message = document.createElement('p');

      card.className = 'news-card';

      title.textContent = item.title || 'Duyuru';
      message.textContent = item.message || item.content || '';

      card.append(title, message);
      container.appendChild(card);
    });

  } catch {
    container.textContent = 'Duyurular yüklenemedi.';
  }
}

// GERÇEK VAYFOX AI SOHBETİ
function setupVayfoxAI() {
  const input = $('#aiInput');
  const send = $('#aiSend');
  const messages = $('#aiMessages');
  const clear = $('#aiClear');
  const status = $('#aiStatus');

  function addMessage(text, type) {
    const el = document.createElement('div');

    el.className = 'ai-message ' + type;
    el.textContent = text;

    messages.appendChild(el);
    messages.scrollTop = messages.scrollHeight;

    return el;
  }

  async function sendQuestion() {
    const question = input.value.trim();

    if (!question || send.disabled) return;

    if (question.length > 4000) {
      alert('Mesaj en fazla 4000 karakter olabilir.');
      return;
    }

    addMessage(question, 'user');

    input.value = '';
    send.disabled = true;
    input.disabled = true;

    status.textContent = '● YANIT BEKLENİYOR';
    status.classList.remove('offline');

    const loading = addMessage(
      'Vayfox AI düşünüyor... 🦊',
      'assistant'
    );

    try {
      const result = await api.askAI(question);

      if (result?.success === true && result.answer) {
        loading.textContent = result.answer;
        loading.title = 'Model: ' + (result.model || 'Vayfox AI');

        status.textContent = '● ÇEVRİMİÇİ';
        status.classList.remove('offline');
      } else {
        loading.textContent =
          result?.answer || 'Vayfox AI cevap veremedi.';

        status.textContent = '● BAĞLANTI SORUNU';
        status.classList.add('offline');
      }

    } catch (error) {
      loading.textContent =
        'Bir hata oluştu: ' + error.message;

      status.textContent = '● BAĞLANTI SORUNU';
      status.classList.add('offline');

    } finally {
      send.disabled = false;
      input.disabled = false;
      input.focus();
      messages.scrollTop = messages.scrollHeight;
    }
  }

  send.addEventListener('click', sendQuestion);

  input.addEventListener('keydown', event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      sendQuestion();
    }
  });

  clear.addEventListener('click', () => {
    messages.replaceChildren();

    addMessage(
      'Sohbet temizlendi! Yeni bir soru sorabilirsin. 🦊',
      'assistant'
    );
  });

  addMessage(
    'Merhaba! Ben Vayfox AI. Artık Cloudflare yapay zekâ altyapısıyla çalışıyorum. Bana Minecraft, teknoloji veya başka konularda soru sorabilirsin! 🚀',
    'assistant'
  );
}

function setupUpdates() {
  const settings = $('#settings');

  const panel = document.createElement('div');

  panel.className = 'panel update-section';

  panel.innerHTML = `
    <h3>Vayfox Güncellemeleri</h3>
    <p id="updateStatus">Güncellemeler kontrol edilebilir.</p>
    <button id="checkUpdates" class="red">
      Güncellemeleri kontrol et
    </button>
    <button id="downloadUpdate" hidden>
      Güncellemeyi indir
    </button>
    <button id="installUpdate" class="red" hidden>
      Güncellemeyi yükle
    </button>
  `;

  settings.appendChild(panel);

  const status = $('#updateStatus');
  const download = $('#downloadUpdate');
  const install = $('#installUpdate');

  $('#checkUpdates').addEventListener('click', async () => {
    status.textContent = 'Kontrol ediliyor...';

    const result = await api.checkForUpdates();

    if (result?.success === false) {
      status.textContent = result.message;
    }
  });

  download.addEventListener('click', async () => {
    const result = await api.downloadUpdate();

    if (result?.success === false) {
      status.textContent = result.message;
    }
  });

  install.addEventListener('click', () => {
    api.installUpdate();
  });

  api.onUpdateStatus(data => {
    if (!data) return;

    const labels = {
      checking: 'Güncellemeler kontrol ediliyor...',
      available: 'Yeni sürüm bulundu: ' + data.version,
      'not-available': 'Launcher güncel.',
      downloading: 'İndiriliyor: %' + data.percent,
      downloaded: 'İndirme tamamlandı.',
      error: 'Güncelleme hatası: ' + data.message
    };

    status.textContent = labels[data.status] || data.status;

    download.hidden = data.status !== 'available';
    install.hidden = data.status !== 'downloaded';
  });
}

document.addEventListener('DOMContentLoaded', () => {
  setupNavigation();
  setupPlayerName();
  setupAvatar();
  setupTheme();
  setupVayfoxAI();
  setupUpdates();
  loadNews();

  page('home');
});
