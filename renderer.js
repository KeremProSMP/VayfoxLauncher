const $ = selector => document.querySelector(selector);
const api = window.vayfox;
const STORAGE = { name:'vayfox-player-name', theme:'vayfox-theme', avatar:'vayfox-avatar' };
let toastTimer;

function notify(message){
  const el=$('#toast');
  if(!el)return;
  el.textContent=message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('show'),2600);
}

function page(name){
  document.querySelectorAll('.page').forEach(el=>el.classList.remove('visible'));
  const selected=document.getElementById(name);
  if(selected)selected.classList.add('visible');
  document.querySelectorAll('nav [data-page]').forEach(button=>button.classList.toggle('active',button.dataset.page===name));
  const headings={home:'Ana Sayfa',servers:'Sunucular',mods:'Mod Merkezi',news:'Duyurular',ai:'Vayfox AI',settings:'Ayarlar',about:'Hakkında'};
  $('#heading').textContent=headings[name]||'Vayfox Launcher';
}
window.page=page;

function setupNavigation(){
  document.querySelectorAll('nav [data-page]').forEach(button=>button.addEventListener('click',()=>page(button.dataset.page)));
  $('#openProfile')?.addEventListener('click',()=>page('settings'));
}

function setupPlayerName(){
  const input=$('#playerName');
  const saved=localStorage.getItem(STORAGE.name)||'';
  input.value=saved;
  function update(){
    const name=input.value.trim()||'Oyuncu';
    $('#topName').textContent=name;
    $('#profileName').textContent=name;
  }
  input.addEventListener('input',()=>{
    localStorage.setItem(STORAGE.name,input.value.trim());
    update();
  });
  update();
}

function setupAvatar(){
  const input=$('#avatarInput');
  const button=$('#changeAvatar');
  const saved=localStorage.getItem(STORAGE.avatar);
  function apply(src){
    $('#profileAvatar').src=src;
    $('#topAvatar').src=src;
    $('#settingsAvatar').src=src;
  }
  if(saved)apply(saved);
  button.addEventListener('click',()=>input.click());
  input.addEventListener('change',()=>{
    const file=input.files?.[0];
    if(!file)return;
    if(!['image/png','image/jpeg','image/webp'].includes(file.type)){notify('PNG, JPG veya WEBP dosyası seç.');return;}
    if(file.size>8*1024*1024){notify('Fotoğraf en fazla 8 MB olabilir.');return;}
    const reader=new FileReader();
    reader.onload=()=>{
      const img=new Image();
      img.onload=()=>{
        const canvas=document.createElement('canvas');
        const scale=Math.min(256/img.width,256/img.height,1);
        canvas.width=Math.max(1,Math.round(img.width*scale));
        canvas.height=Math.max(1,Math.round(img.height*scale));
        canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
        const data=canvas.toDataURL('image/jpeg',.82);
        try{localStorage.setItem(STORAGE.avatar,data);apply(data);notify('Profil fotoğrafı güncellendi.');}
        catch{notify('Fotoğraf kaydedilemedi.');}
      };
      img.src=reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function setupTheme(){
  const select=$('#themeSelect');
  const saved=localStorage.getItem(STORAGE.theme)||'dark';
  select.value=saved;
  document.body.classList.toggle('light-theme',saved==='light');
  select.addEventListener('change',()=>{
    localStorage.setItem(STORAGE.theme,select.value);
    document.body.classList.toggle('light-theme',select.value==='light');
    notify('Tema tercihin kaydedildi.');
  });
}

async function launch(edition){
  try{
    const result=await api.launchMinecraft(edition);
    if(result?.success===false)notify(result.message||'Oyun başlatılamadı.');
  }catch(error){notify('Minecraft başlatılamadı: '+error.message);}
}
window.launch=launch;

async function loadNews(){
  const container=$('#onlineNews');
  try{
    const result=await api.getNews();
    const items=result?.announcements||[];
    container.replaceChildren();
    if(!items.length){container.innerHTML='<div class="loading-card">Henüz duyuru bulunmuyor.</div>';return;}
    items.forEach(item=>{
      const card=document.createElement('article');
      card.className='news-card';
      const tag=document.createElement('label');tag.textContent='VAYFOX DUYURUSU';
      const title=document.createElement('h3');title.textContent=item.title||'Duyuru';
      const message=document.createElement('p');message.textContent=item.message||item.content||'';
      card.append(tag,title,message);
      container.appendChild(card);
    });
  }catch{container.innerHTML='<div class="loading-card">Duyurular şu anda yüklenemedi.</div>';}
}

function setupVayfoxAI(){
  const input=$('#aiInput'),send=$('#aiSend'),messages=$('#aiMessages'),clear=$('#aiClear'),status=$('#aiStatus');
  function addMessage(text,type){
    const el=document.createElement('div');
    el.className='ai-message '+type;
    el.textContent=text;
    messages.appendChild(el);
    messages.scrollTop=messages.scrollHeight;
    return el;
  }
  async function sendQuestion(){
    const question=input.value.trim();
    if(!question||send.disabled)return;
    if(question.length>4000){notify('Mesaj en fazla 4000 karakter olabilir.');return;}
    addMessage(question,'user');
    input.value='';send.disabled=true;input.disabled=true;
    status.innerHTML='<i></i> YANIT BEKLENİYOR';
    status.classList.remove('offline');
    const loading=addMessage('Vayfox AI düşünüyor... ✦','assistant');
    try{
      const result=await api.askAI(question);
      if(result?.success===true&&result.answer){
        loading.textContent=result.answer;
        loading.title='Model: '+(result.model||'Vayfox AI');
        status.innerHTML='<i></i> ÇEVRİMİÇİ';
      }else{
        loading.textContent=result?.answer||'Vayfox AI cevap veremedi.';
        status.innerHTML='<i></i> BAĞLANTI SORUNU';status.classList.add('offline');
      }
    }catch(error){
      loading.textContent='Bir hata oluştu: '+error.message;
      status.innerHTML='<i></i> BAĞLANTI SORUNU';status.classList.add('offline');
    }finally{
      send.disabled=false;input.disabled=false;input.focus();messages.scrollTop=messages.scrollHeight;
    }
  }
  send.addEventListener('click',sendQuestion);
  input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();sendQuestion();}});
  clear.addEventListener('click',()=>{
    messages.replaceChildren();
    addMessage('Sohbet temizlendi. Yeni bir soru sorabilirsin!','assistant');
  });
  document.querySelectorAll('[data-prompt]').forEach(button=>button.addEventListener('click',()=>{
    input.value=button.dataset.prompt;input.focus();
  }));
  addMessage('Merhaba! Ben Vayfox AI. Minecraft, teknoloji, Arduino ve daha birçok konuda sana yardımcı olabilirim. Nasıl başlayalım?','assistant');
}

function setupUpdates(){
  const status=$('#updateStatus'),download=$('#downloadUpdate'),install=$('#installUpdate');
  $('#checkUpdates').addEventListener('click',async()=>{
    status.textContent='Güncellemeler kontrol ediliyor...';
    const result=await api.checkForUpdates();
    if(result?.success===false)status.textContent=result.message;
  });
  download.addEventListener('click',async()=>{
    const result=await api.downloadUpdate();
    if(result?.success===false)status.textContent=result.message;
  });
  install.addEventListener('click',()=>api.installUpdate());
  api.onUpdateStatus(data=>{
    if(!data)return;
    const labels={
      checking:'Güncellemeler kontrol ediliyor...',
      available:'Yeni sürüm bulundu: '+data.version,
      'not-available':'Launcher güncel.',
      downloading:'İndiriliyor: %'+data.percent,
      downloaded:'İndirme tamamlandı.',
      error:'Güncelleme hatası: '+data.message
    };
    status.textContent=labels[data.status]||data.status;
    download.hidden=data.status!=='available';
    install.hidden=data.status!=='downloaded';
  });
}

document.addEventListener('DOMContentLoaded',()=>{
  setupNavigation();
  setupPlayerName();
  setupAvatar();
  setupTheme();
  setupVayfoxAI();
  setupUpdates();
  loadNews();
  page('home');
});