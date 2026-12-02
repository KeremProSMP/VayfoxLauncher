
const names = {
  home: 'Hoş geldin!',
  servers: 'Sunucular',
  news: 'Duyurular',
  settings: 'Ayarlar',
  about: 'Hakkında'
};

// Sayfa değiştirme
function page(id) {
  document.querySelectorAll('.page').forEach(element => {
    element.classList.toggle('visible', element.id === id);
  });

  document.querySelectorAll('nav button').forEach(button => {
    button.classList.toggle('sel', button.dataset.page === id);
  });

  document.getElementById('heading').textContent = names[id] || 'Vayfox';

  if (id === 'news') {
    loadNews();
  }
}

// Menü
document.querySelectorAll('nav button').forEach(button => {
  button.addEventListener('click', () => page(button.dataset.page));
});

// Oyuncu adı
const playerInput = document.querySelector('#settings input');
const userDisplay = document.querySelector('.user');

function loadPlayerName() {
  const savedName = localStorage.getItem('vayfox-player-name') || 'Oyuncu';

  if (playerInput) playerInput.value = savedName;
  if (userDisplay) userDisplay.textContent = '●  ' + savedName;
}

if (playerInput) {
  playerInput.addEventListener('input', () => {
    const name = playerInput.value.trim() || 'Oyuncu';

    localStorage.setItem('vayfox-player-name', name);

    if (userDisplay) {
      userDisplay.textContent = '●  ' + name;
    }
  });
}

// Tema
const themeSelect = document.querySelector('#settings select');

if (themeSelect) {
  themeSelect.innerHTML = `
    <option value="dark">Koyu tema</option>
    <option value="light">Açık tema</option>
  `;

  function applyTheme(theme) {
    document.body.classList.toggle('light-theme', theme === 'light');
    themeSelect.value = theme;
    localStorage.setItem('vayfox-theme', theme);
  }

  themeSelect.addEventListener('change', () => {
    applyTheme(themeSelect.value);
  });

  applyTheme(localStorage.getItem('vayfox-theme') || 'dark');
}

// Minecraft başlatma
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

// Online duyurular
async function loadNews() {
  const panel = document.querySelector('#news .panel');

  if (!panel) return;

  panel.innerHTML = '<h2>Duyurular</h2><p>Duyurular internetten yükleniyor...</p>';

  try {
    const result = await window.vayfox.getNews();

    if (!result.success) {
      throw new Error(result.message || 'Duyurular alınamadı.');
    }

    panel.innerHTML = '<h2>Duyurular</h2>';

    if (!result.announcements.length) {
      panel.innerHTML += '<p>Henüz duyuru yok.</p>';
      return;
    }

    result.announcements.forEach(item => {
      const article = document.createElement('article');
      article.className = 'news-card';

      const category = document.createElement('label');
      category.textContent = String(item.category || 'DUYURU');

      const title = document.createElement('h3');
      title.textContent = String(item.title || 'Başlıksız duyuru');

      const date = document.createElement('small');
      date.textContent = String(item.date || '');

      const message = document.createElement('p');
      message.textContent = String(item.message || '');

      article.append(category, title, date, message);

      if (item.important === true) {
        const important = document.createElement('strong');
        important.textContent = ' ★ ÖNEMLİ';
        article.appendChild(important);
      }

      panel.appendChild(article);
    });

  } catch (error) {
    panel.innerHTML = `
      <h2>Duyurular</h2>
      <p>Online duyurular yüklenemedi.</p>
      <p></p>
    `;

    const message = document.createElement('p');
    message.textContent = error.message;
    panel.appendChild(message);

    const retry = document.createElement('button');
    retry.className = 'red';
    retry.textContent = 'Tekrar dene';
    retry.onclick = loadNews;
    panel.appendChild(retry);
  }
}

// İlk açılış
loadPlayerName();
page('home');
