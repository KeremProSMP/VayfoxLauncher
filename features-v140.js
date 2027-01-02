(() => {
  const $ = (s, root = document) => root.querySelector(s);
  const read = (key, fallback) => {
    try { const value = localStorage.getItem(key); return value === null ? fallback : JSON.parse(value); }
    catch { return fallback; }
  };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
  const notify = message => {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(window.__vayfox140Toast);
    window.__vayfox140Toast = setTimeout(() => toast.classList.remove('show'), 2600);
  };

  function addHomeWidgets() {
    const home = $('#home');
    if (!home || $('#v140-dashboard')) return;
    const dashboard = document.createElement('section');
    dashboard.id = 'v140-dashboard';
    dashboard.className = 'v140-dashboard';
    dashboard.innerHTML = '<div class="v140-section-head"><div><span class="eyebrow">KİŞİSEL KONTROL PANELİ</span><h2>Akıllı widgetlar</h2></div><button class="v140-link" id="v140-customize">Widgetları düzenle ⚙</button></div><div class="v140-widget-grid"><article class="v140-widget" data-widget="clock"><span class="v140-widget-label">SAAT</span><strong id="v140-clock">--:--</strong><small id="v140-date">Tarih yükleniyor</small></article><article class="v140-widget" data-widget="ai"><span class="v140-widget-label">VAYFOX AI</span><strong>AI 3.0 hazır</strong><small>Sesli asistan ve hata analiz aracı</small><button class="v140-widget-action" data-go="ai">Asistana git →</button></article><article class="v140-widget" data-widget="servers"><span class="v140-widget-label">SUNUCU MERKEZİ</span><strong>Sunucularım</strong><small>Kaydettiğin sunucuları yönet</small><button class="v140-widget-action" data-go="servers">Sunucuları aç →</button></article><article class="v140-widget" data-widget="profiles"><span class="v140-widget-label">OYUN PROFİLİ</span><strong>Profil merkezi</strong><small>Sürümlerini ve yükleyicilerini düzenle</small><button class="v140-widget-action" data-go="profiles">Profilleri aç →</button></article></div>';
    const lower = $('.home-lower', home);
    home.insertBefore(dashboard, lower || null);
    dashboard.querySelectorAll('[data-go]').forEach(button => button.addEventListener('click', () => window.page?.(button.dataset.go)));
    $('#v140-customize').addEventListener('click', () => $('#v140-widget-settings')?.scrollIntoView({behavior:'smooth',block:'center'}));
    const visible = read('vayfox-v140-widgets', ['clock','ai','servers','profiles']);
    dashboard.querySelectorAll('[data-widget]').forEach(card => card.hidden = !visible.includes(card.dataset.widget));
    const tick = () => {
      const now = new Date();
      $('#v140-clock').textContent = now.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
      $('#v140-date').textContent = now.toLocaleDateString('tr-TR',{weekday:'long',day:'numeric',month:'long'});
    };
    tick(); setInterval(tick, 15000);
  }

  function addAppearanceStore() {
    const settings = $('#settings .settings-grid');
    if (!settings || $('#v140-appearance-store')) return;
    const panel = document.createElement('div');
    panel.id = 'v140-appearance-store';
    panel.className = 'panel v140-store';
    panel.innerHTML = '<div class="settings-title"><span class="settings-icon">✦</span><div><h3>Vayfox Tema Stüdyosu</h3><p>Yeni görünümünü seç ve ana sayfanı kişiselleştir.</p></div></div><div class="v140-theme-grid"><button class="v140-theme-card" data-theme="aurora"><span class="v140-theme-preview aurora-preview"></span><b>Aurora</b><small>Canlı mavi ışıklar</small></button><button class="v140-theme-card" data-theme="midnight"><span class="v140-theme-preview midnight-preview"></span><b>Midnight</b><small>Derin gece mavisi</small></button><button class="v140-theme-card" data-theme="neon"><span class="v140-theme-preview neon-preview"></span><b>Neon Pulse</b><small>Mor ve turkuaz</small></button></div><label class="v140-toggle"><input id="v140-motion" type="checkbox"><span>Hareketli arka plan efektleri</span></label><div id="v140-widget-settings" class="v140-widget-settings"><b>Ana sayfa widgetları</b><label><input type="checkbox" data-widget-choice="clock"> Saat ve tarih</label><label><input type="checkbox" data-widget-choice="ai"> Vayfox AI kısayolu</label><label><input type="checkbox" data-widget-choice="servers"> Sunucu merkezi</label><label><input type="checkbox" data-widget-choice="profiles"> Profil merkezi</label></div>';
    settings.appendChild(panel);
    const select = $('#themeSelect');
    if (select) {
      [['aurora','Aurora ışıkları'],['midnight','Midnight · Gece'],['neon','Neon Pulse']].forEach(([value,label]) => {
        if (![...select.options].some(option => option.value === value)) select.add(new Option(label,value));
      });
    }
    const motion = $('#v140-motion');
    motion.checked = read('vayfox-v140-motion', true);
    document.body.classList.toggle('v140-motion-off', !motion.checked);
    motion.addEventListener('change', () => {
      write('vayfox-v140-motion', motion.checked);
      document.body.classList.toggle('v140-motion-off', !motion.checked);
    });
    panel.querySelectorAll('[data-theme]').forEach(button => button.addEventListener('click', () => {
      if (!select) return;
      select.value = button.dataset.theme;
      select.dispatchEvent(new Event('change',{bubbles:true}));
      applySpecialTheme(button.dataset.theme);
      notify(button.querySelector('b').textContent + ' teması uygulandı.');
    }));
    const selected = read('vayfox-v140-widgets',['clock','ai','servers','profiles']);
    panel.querySelectorAll('[data-widget-choice]').forEach(input => {
      input.checked = selected.includes(input.dataset.widgetChoice);
      input.addEventListener('change', () => {
        const values = [...panel.querySelectorAll('[data-widget-choice]:checked')].map(item => item.dataset.widgetChoice);
        write('vayfox-v140-widgets',values);
        $('#v140-dashboard')?.querySelectorAll('[data-widget]').forEach(card => card.hidden = !values.includes(card.dataset.widget));
      });
    });
  }

  function applySpecialTheme(theme) {
    document.body.classList.remove('v140-aurora','v140-midnight','v140-neon');
    if (['aurora','midnight','neon'].includes(theme)) document.body.classList.add('v140-'+theme);
    write('vayfox-v140-theme',theme);
  }

  function addAiTools() {
    const compose = $('.ai-compose');
    if (!compose || $('#v140-mic')) return;
    const mic = document.createElement('button');
    mic.id = 'v140-mic'; mic.className = 'secondary-btn v140-mic'; mic.type = 'button';
    mic.textContent = '🎙 Konuş';
    const errorButton = document.createElement('button');
    errorButton.id = 'v140-error-toggle'; errorButton.className = 'secondary-btn v140-error-toggle'; errorButton.type = 'button';
    errorButton.textContent = 'Hata analiz et';
    compose.insertBefore(mic, compose.firstChild);
    compose.insertBefore(errorButton, compose.lastElementChild);
    const tools = document.createElement('div');
    tools.id = 'v140-error-tools'; tools.className = 'v140-error-tools'; tools.hidden = true;
    tools.innerHTML = '<label for="v140-error-text">Minecraft / launcher hata mesajını buraya yapıştır</label><textarea id="v140-error-text" rows="4" maxlength="12000" placeholder="Örnek: Oyun başlatılırken oluşan hata metni..."></textarea><button id="v140-analyze-error" class="primary-btn">Yapay zekâ ile analiz et →</button><small>Hata metnini AI sunucusuna gönderir. Parola veya kişisel bilgi ekleme.</small>';
    const chat = $('.ai-chat');
    chat.insertBefore(tools, compose);
    errorButton.addEventListener('click', () => { tools.hidden = !tools.hidden; if (!tools.hidden) $('#v140-error-text').focus(); });
    $('#v140-analyze-error').addEventListener('click', () => {
      const errorText = $('#v140-error-text').value.trim();
      if (!errorText) { notify('Önce hata mesajını yapıştır.'); return; }
      const input = $('#aiInput');
      input.value = 'Aşağıdaki Minecraft / Vayfox Launcher hata kaydını Türkçe analiz et. Muhtemel nedenleri, güvenli çözüm adımlarını ve hangi bilgilerin eksik olduğunu sırala. Hata kaydı:\n\n'+errorText;
      tools.hidden = true;
      $('#aiSend').click();
    });
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      mic.disabled = true; mic.title = 'Bu Electron sürümünde konuşma tanıma desteklenmiyor.';
      mic.textContent = '🎙 Ses girişi desteklenmiyor';
    } else {
      const recognition = new SpeechRecognition();
      recognition.lang = 'tr-TR'; recognition.interimResults = false; recognition.maxAlternatives = 1;
      let listening = false;
      mic.addEventListener('click', () => {
        if (listening) { recognition.stop(); return; }
        try { recognition.start(); listening = true; mic.classList.add('listening'); mic.textContent = 'Dinleniyor…'; }
        catch { notify('Mikrofon başlatılamadı.'); }
      });
      recognition.onresult = event => {
        $('#aiInput').value = event.results[0][0].transcript;
        $('#aiInput').focus();
      };
      recognition.onerror = event => notify('Ses tanıma: '+event.error);
      recognition.onend = () => { listening = false; mic.classList.remove('listening'); mic.textContent = '🎙 Konuş'; };
    }
    const messages = $('#aiMessages');
    if (messages && !messages.dataset.v140Speech) {
      messages.dataset.v140Speech = '1';
      const observer = new MutationObserver(() => {
        messages.querySelectorAll('.ai-message.assistant').forEach(message => {
          if (message.querySelector('.v140-speak')) return;
          const speak = document.createElement('button');
          speak.className = 'v140-speak'; speak.type = 'button'; speak.textContent = '🔊 Sesli oku';
          speak.addEventListener('click', () => {
            if (!('speechSynthesis' in window)) { notify('Sesli okuma desteklenmiyor.'); return; }
            const text = message.childNodes[0]?.textContent || message.textContent;
            window.speechSynthesis.cancel();
            const utterance = new SpeechSynthesisUtterance(text.slice(0,5000));
            utterance.lang = 'tr-TR'; utterance.rate = 1;
            window.speechSynthesis.speak(utterance);
          });
          message.appendChild(speak);
        });
      });
      observer.observe(messages,{childList:true,subtree:true});
    }
  }

  function init() {
    addHomeWidgets();
    addAppearanceStore();
    addAiTools();
    const savedTheme = read('vayfox-v140-theme','');
    if (savedTheme) applySpecialTheme(savedTheme);
    const select = $('#themeSelect');
    select?.addEventListener('change', () => applySpecialTheme(select.value));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true});
  else init();
})();