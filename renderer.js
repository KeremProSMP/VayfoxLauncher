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
  const headings={home:'Ana Sayfa',servers:'Sunucular',profiles:'Profil Merkezi',performance:'Performans Merkezi',mods:'Mod Merkezi',news:'Duyurular',ai:'Vayfox AI 2.0',settings:'Ayarlar',about:'Hakkında'};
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

async function setupTheme(){
  const select=$('#themeSelect'),accent=$('#accentSelect');
  const apply=(theme,color)=>{
    document.body.classList.remove('light-theme','ocean-theme','purple-theme');
    if(theme==='light')document.body.classList.add('light-theme');
    if(theme==='ocean')document.body.classList.add('ocean-theme');
    if(theme==='purple')document.body.classList.add('purple-theme');
    document.body.dataset.accent=color||'blue';
    if(select)select.value=theme;
    if(accent)accent.value=color||'blue';
  };
  let saved={theme:localStorage.getItem(STORAGE.theme)||'dark',accent:localStorage.getItem('vayfox-accent')||'blue'};
  try{saved=await api.loadAppearance()||saved;}catch{}
  apply(saved.theme,saved.accent);
  async function save(){
    const data={theme:select.value,accent:accent.value};
    localStorage.setItem(STORAGE.theme,data.theme);localStorage.setItem('vayfox-accent',data.accent);
    apply(data.theme,data.accent);
    try{await api.saveAppearance(data);}catch{}
    notify('Görünüm tercihin kaydedildi.');
  }
  select?.addEventListener('change',save);accent?.addEventListener('change',save);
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
      let aiQuestion=question;
      if(question.length<3000){try{const profileState=await api.listProfiles();const active=(profileState.items||[]).find(p=>p.id===profileState.activeId);if(active)aiQuestion='[Vayfox Launcher bağlamı: etkin profil '+active.name+'; Minecraft '+active.gameVersion+'; yükleyici '+active.loader+'. Kullanıcı Minecraft ve launcher konusunda yardım istiyor olabilir.]\n\n'+question;}catch{}}
      const result=await api.askAI(aiQuestion);
      if(result?.success===true&&result.answer){
        loading.textContent=result.answer;
        loading.title='Model: '+(result.model||'Vayfox AI');
        const copy=document.createElement('button');copy.className='ai-copy';copy.textContent='Yanıtı kopyala';copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(result.answer);notify('AI yanıtı kopyalandı.');}catch{notify('Kopyalama kullanılamıyor.');}});loading.appendChild(copy);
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


async function setupProfiles(){
  const list=$('#profileList'); if(!list)return;
  let state={items:[],activeId:'default'};
  const refresh=async()=>{
    state=await api.listProfiles();list.replaceChildren();
    $('#profileCount').textContent=(state.items||[]).length+' profil';
    (state.items||[]).forEach(profile=>{
      const card=document.createElement('article');card.className='managed-item';
      const info=document.createElement('div');info.className='managed-info';
      const title=document.createElement('strong');title.textContent=profile.name;
      const meta=document.createElement('span');meta.textContent=profile.gameVersion+' · '+profile.loader+' · '+profile.ramMb+' MB RAM';
      info.append(title,meta);
      const actions=document.createElement('div');actions.className='managed-actions';
      const edit=document.createElement('button');edit.className='secondary-btn';edit.textContent='DÜZENLE';
      edit.addEventListener('click',()=>{$('#profileId').value=profile.id;$('#profileNameInput').value=profile.name;$('#profileVersion').value=profile.gameVersion;$('#profileLoader').value=profile.loader;$('#profileRam').value=profile.ramMb;$('#profileDir').value=profile.gameDir;});
      const activate=document.createElement('button');activate.className='primary-btn';activate.textContent=state.activeId===profile.id?'SEÇİLİ':'ETKİNLEŞTİR';activate.disabled=state.activeId===profile.id;
      activate.addEventListener('click',async()=>{await api.activateProfile(profile.id);await refresh();notify(profile.name+' etkin profil oldu.');});
      actions.append(edit,activate);
      if(profile.id!=='default'){const del=document.createElement('button');del.className='danger-btn';del.textContent='SİL';del.addEventListener('click',async()=>{if(confirm(profile.name+' profili silinsin mi?')){await api.deleteProfile(profile.id);await refresh();}});actions.append(del);}
      card.append(info,actions);list.append(card);
    });
  };
  $('#chooseProfileDir').addEventListener('click',async()=>{const r=await api.chooseProfileFolder();if(r?.success)$('#profileDir').value=r.folder;});
  $('#newProfile').addEventListener('click',()=>{['profileId','profileNameInput'].forEach(id=>$('#'+id).value='');$('#profileVersion').value='1.21.4';$('#profileLoader').value='Vanilla';$('#profileRam').value='4096';$('#profileDir').value='';});
  $('#saveProfile').addEventListener('click',async()=>{
    try{const r=await api.saveProfile({id:$('#profileId').value,name:$('#profileNameInput').value,gameVersion:$('#profileVersion').value,loader:$('#profileLoader').value,ramMb:$('#profileRam').value,gameDir:$('#profileDir').value});state=r.state;await refresh();notify('Profil kaydedildi.');}
    catch(e){notify('Profil kaydedilemedi: '+e.message);}
  });
  $('#installLoader').addEventListener('click',async()=>{
    const active=(state.items||[]).find(p=>p.id===state.activeId);
    if(!active){notify('Önce bir profil oluştur ve etkinleştir.');return;}
    if(!confirm($('#loaderChoice').value+' yükleyicisi '+$('#loaderVersion').value+' sürümü için '+active.gameDir+' klasörüne kurulacak. Devam edilsin mi?'))return;
    const button=$('#installLoader');button.disabled=true;button.textContent='KURULUYOR…';
    try{const r=await api.installLoader({loader:$('#loaderChoice').value,gameVersion:$('#loaderVersion').value,gameDir:active.gameDir});notify(r.message||'Yükleyici kuruldu.');}
    catch(e){notify('Yükleyici hatası: '+e.message);}
    finally{button.disabled=false;button.textContent='YÜKLEYİCİYİ KUR';}
  });
  await refresh();
}

async function setupServers(){
  const list=$('#serverList');if(!list)return;
  const refresh=async()=>{
    const servers=await api.listServers();list.replaceChildren();
    servers.forEach(server=>{
      const row=document.createElement('article');row.className='managed-item';
      const info=document.createElement('div');info.className='managed-info';
      const name=document.createElement('strong');name.textContent=server.name;
      const address=document.createElement('span');address.textContent=server.host+':'+server.port+' · '+server.edition;
      const status=document.createElement('small');status.className='server-check';status.textContent='Durum kontrol edilmedi';
      info.append(name,address,status);
      const actions=document.createElement('div');actions.className='managed-actions';
      const ping=document.createElement('button');ping.className='secondary-btn';ping.textContent='DURUMU KONTROL ET';
      ping.addEventListener('click',async()=>{ping.disabled=true;const r=await api.pingServer(server);status.textContent=r.online?'Çevrimiçi · '+r.latency+' ms':'Çevrimdışı / yanıt yok';status.classList.toggle('online',r.online);ping.disabled=false;});
      const join=document.createElement('button');join.className='primary-btn';join.textContent='BAĞLAN';
      join.textContent=server.edition.includes('Bedrock')?'BEDROCK İLE AÇ':'ADRESİ KOPYALA';
      join.addEventListener('click',async()=>{if(server.edition.includes('Bedrock')){await api.launchMinecraft('bedrock');}else{try{await navigator.clipboard.writeText(server.host+':'+server.port);notify('Java sunucu adresi kopyalandı. Minecraft Çok Oyunculu bölümüne yapıştır.');}catch{notify(server.host+':'+server.port);}}});
      const del=document.createElement('button');del.className='danger-btn';del.textContent='SİL';del.addEventListener('click',async()=>{if(confirm(server.name+' sunucusu listeden silinsin mi?')){await api.deleteServer(server.id);refresh();}});
      actions.append(ping,join,del);row.append(info,actions);list.append(row);
    });
  };
  $('#addServerToggle').addEventListener('click',()=>{$('#serverForm').hidden=!$('#serverForm').hidden;});
  $('#saveServer').addEventListener('click',async()=>{try{await api.saveServer({name:$('#serverName').value,host:$('#serverHost').value,port:$('#serverPort').value,edition:$('#serverEdition').value});$('#serverForm').hidden=true;$('#serverName').value='';$('#serverHost').value='';await refresh();notify('Sunucu kaydedildi.');}catch(e){notify(e.message);}});
  await refresh();
}

async function setupPerformance(){
  const update=async()=>{
    try{
      const s=await api.getPerformanceStats();
      const used=s.ramUsed/1024/1024/1024,total=s.ramTotal/1024/1024/1024;
      $('#ramUsage').textContent=used.toFixed(1)+' / '+total.toFixed(1)+' GB';
      $('#ramMeter').style.width=Math.min(100,used/total*100)+'%';
      $('#ramDetail').textContent='Boş: '+(s.ramFree/1024/1024/1024).toFixed(1)+' GB · '+Math.round(used/total*100)+'% kullanım';
      $('#cpuName').textContent=s.cpu;$('#cpuDetail').textContent=s.cores+' mantıksal işlemci · '+s.arch;
      $('#appMemory').textContent=(s.processRam/1024/1024).toFixed(0)+' MB';
      const hours=Math.floor(s.uptime/3600),minutes=Math.floor((s.uptime%3600)/60);
      $('#systemUptime').textContent=hours+' sa '+minutes+' dk';
    }catch(e){notify('Performans bilgisi alınamadı: '+e.message);}
  };
  $('#refreshPerformance')?.addEventListener('click',update);
  await update();
  setInterval(()=>{if(document.getElementById('performance')?.classList.contains('visible'))update();},6000);
}

document.addEventListener('DOMContentLoaded',()=>{
  setupNavigation();
  setupPlayerName();
  setupAvatar();
  setupTheme();
  setupProfiles();
  setupServers();
  setupPerformance();
  setupVayfoxAI();
  setupUpdates();
  loadNews();
  page('home');
});