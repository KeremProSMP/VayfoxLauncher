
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
}

// Menü butonları
document.querySelectorAll('nav button').forEach(button => {
  button.addEventListener('click', () => page(button.dataset.page));
});

// Oyuncu adını yükle
const playerInput = document.querySelector('#settings input');
const userDisplay = document.querySelector('.user');

function loadPlayerName() {
  const savedName = localStorage.getItem('vayfox-player-name') || 'Oyuncu';

  if (playerInput) playerInput.value = savedName;
  if (userDisplay) userDisplay.textContent = '●  ' + savedName;
}

if (playerInput) {
  playerInput.addEventListener('input', () => {
    const name = playerInput.value.trim();

    localStorage.setItem('vayfox-player-name', name || 'Oyuncu');
    if (userDisplay) {
      userDisplay.textContent = '●  ' + (name || 'Oyuncu');
    }
  });
}

// Tema ayarları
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
      alert(
        result?.message ||
        'Minecraft açılamadı. İlgili Minecraft sürümünün kurulu olduğundan emin ol.'
      );
    }
  } catch (error) {
    alert('Bir hata oluştu: ' + error.message);
  }
}

// Başlangıç
loadPlayerName();
page('home');
