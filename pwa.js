const gymPwa={ready:false,registration:null,error:false};
const gymStandalone=()=>window.matchMedia?.('(display-mode: standalone)').matches||navigator.standalone===true;
function updateGymPwaUI(){
  const status=document.getElementById('pwa-cache-status');
  if(status)status.textContent=gymPwa.ready?'Готово офлайн':gymPwa.error?'Не удалось подготовить. Подключись к сети и повтори.':'Подготовка офлайн-версии…';
  const installed=document.getElementById('pwa-install-status');if(installed)installed.textContent=gymStandalone()?'Запущено как приложение':'Открыто в браузере';
  const notice=document.getElementById('pwa-offline-notice');if(notice){notice.hidden=navigator.onLine;notice.textContent='Без интернета · тренировки сохраняются здесь.';}
  const install=document.getElementById('pwa-install');if(install)install.textContent=gymStandalone()?'Приложение':'Установить';
}
async function readGymOfflineStatus(type='GYM_OFFLINE_STATUS'){
  const worker=gymPwa.registration?.active;if(!worker)return false;
  return new Promise(resolve=>{
    const channel=new MessageChannel(),timer=setTimeout(()=>{channel.port1.close();resolve(false)},type==='GYM_PREPARE_OFFLINE'?65000:6000);
    channel.port1.onmessage=event=>{clearTimeout(timer);gymPwa.ready=event.data?.ready===true;gymPwa.error=event.data?.error===true;channel.port1.close();updateGymPwaUI();resolve(gymPwa.ready)};
    worker.postMessage({type},[channel.port2]);
  });
}
async function prepareGymOffline(){
  if(!('serviceWorker' in navigator)){gymPwa.error=true;updateGymPwaUI();return;}
  gymPwa.error=false;updateGymPwaUI();
  try{
    const registration=await navigator.serviceWorker.register('sw.js',{scope:'./',updateViaCache:'none'});gymPwa.registration=registration;
    await Promise.race([navigator.serviceWorker.ready,new Promise((_,reject)=>setTimeout(()=>reject(Error('timeout')),30000))]);
    if(!await readGymOfflineStatus())await readGymOfflineStatus('GYM_PREPARE_OFFLINE');
  }catch{gymPwa.error=true;updateGymPwaUI();}
}
function renderAppSettings(){
  content.innerHTML=`${settingsTabs()}<section id="settings-panel" role="tabpanel" aria-labelledby="settings-app-tab"><h1>Тренировки с собой.</h1><p class="sub">Gym Engine на главном экране iPhone — отдельным окном, без адресной строки.</p><div class="pwa-grid"><section class="card"><div class="pwa-app-preview"><img src="icons/gym-192.png" alt="Иконка Gym Engine" width="80" height="80"><div><h2>Gym Engine</h2><p id="pwa-install-status"></p></div></div><div class="pwa-status"><span>Тренировки без интернета</span><strong id="pwa-cache-status" role="status"></strong></div><p class="sub">После первого открытия с интернетом приложение сохраняет экраны и упражнения. История, подходы и оформление остаются на этом устройстве.</p><button id="pwa-prepare">Подготовить офлайн</button><p class="icon-hint">Данные никуда не отправляются. Резервная копия — кнопка «Экспорт», перенос — «Импорт».</p></section><section class="card"><h2>Установить на iPhone</h2><ol class="pwa-steps"><li>Открой <strong>этот сайт в Safari</strong> и выбери <strong>«Поделиться» → «На экран Домой»</strong>.</li><li>Если есть переключатель <strong>«Открыть как веб-приложение»</strong>, оставь его включённым. Нажми <strong>«Добавить»</strong>.</li><li>Открой новую иконку <strong>Gym Engine</strong>. Чтобы перенести историю, сохрани файл кнопкой <strong>«Экспорт»</strong> в старом приложении и загрузи его кнопкой <strong>«Импорт»</strong> в новом.</li><li>Зайди в этот раздел и дождись статуса <strong>«Готово офлайн»</strong>. После этого тренировки доступны без сети.</li></ol><p class="icon-notice">Старый ярлык из «Команд» открывает браузер. Для запуска отдельным приложением добавь сайт из Safari заново. Перед удалением старого ярлыка сделай «Экспорт»: история хранится внутри приложения на телефоне.</p></section></div></section>`;
  updateGymPwaUI();if(gymPwa.registration)readGymOfflineStatus();
}
document.addEventListener('click',event=>{const button=event.target.closest('button');if(!button)return;if(button.id==='pwa-install'){page='settings';settingsTab='app';render()}if(button.id==='pwa-prepare')prepareGymOffline()});
window.addEventListener('online',updateGymPwaUI);window.addEventListener('offline',updateGymPwaUI);
if('serviceWorker' in navigator)navigator.serviceWorker.addEventListener('controllerchange',()=>{readGymOfflineStatus()});
updateGymPwaUI();prepareGymOffline();

(function(){const time=document.querySelector('#sidebar-time'),date=document.querySelector('#sidebar-date');if(!time||!date)return;const pad=n=>String(n).padStart(2,'0');function update(){const now=new Date();time.textContent=[now.getHours(),now.getMinutes(),now.getSeconds()].map(pad).join(':');date.textContent=[pad(now.getDate()),pad(now.getMonth()+1),now.getFullYear()].join('/');time.dateTime=now.toISOString();date.dateTime=now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate());}update();setInterval(update,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});})();
(function(){
  const button=document.querySelector('#workout-duration-toggle'),live=document.querySelector('#workout-duration-live'),result=document.querySelector('#workout-duration-result');
  if(!button||!live||!result)return;
  const key='gym-workout-duration-v1';let timer={};
  try{const saved=JSON.parse(localStorage.getItem(key));if(saved&&Number.isFinite(saved.startedAt)&&saved.startedAt>0){timer={startedAt:saved.startedAt};if(Number.isFinite(saved.stoppedAt)&&saved.stoppedAt>=saved.startedAt)timer.stoppedAt=saved.stoppedAt;}}catch{}
  const running=()=>Boolean(timer.startedAt&&!timer.stoppedAt);
  const format=ms=>{const seconds=Math.max(0,Math.floor(ms/1000));return [Math.floor(seconds/3600),Math.floor(seconds/60)%60,seconds%60].map(n=>String(n).padStart(2,'0')).join(':')};
  function update(){const active=running();button.textContent=active?'Остановка':timer.stoppedAt?'Начать новую тренировку':'Начать тренировку';button.setAttribute('aria-pressed',String(active));live.hidden=!active;result.hidden=!timer.stoppedAt;if(active)live.textContent=format(Date.now()-timer.startedAt);if(timer.stoppedAt)result.textContent='Время тренировки: '+format(timer.stoppedAt-timer.startedAt);}
  function persist(){try{localStorage.setItem(key,JSON.stringify(timer))}catch{}}
  function start(){if(running())return;timer={startedAt:Date.now()};persist();update();}
  function stop(){if(!running())return;timer.stoppedAt=Math.max(Date.now(),timer.startedAt);persist();update();}
  window.gymWorkoutTimer={start,stop};
  button.addEventListener('click',()=>running()?stop():start());
  update();setInterval(()=>{if(!document.hidden&&running())update()},1000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)update()});
  window.addEventListener('pageshow',update);
})();
