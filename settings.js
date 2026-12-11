let iconEditor={image:null,source:null,zoom:1,x:0,y:0,dirty:false,version:0};
let settingsTab='icon';
function settingsTabs(){return '<div class="settings-tabs" role="tablist" aria-label="Разделы настроек">'+[['icon','Иконка'],['appearance','Оформление'],['app','Приложение']].map(([id,label])=>`<button id="settings-${id}-tab" role="tab" aria-selected="${settingsTab===id}" aria-controls="settings-panel" tabindex="${settingsTab===id?0:-1}" data-settings-tab="${id}">${label}</button>`).join('')+'</div>'}
function renderCustomPalette(theme){
  const p=normalizeGymPalette(state.settings?.customPalette);
  const fields=[['background','Фон приложения'],['surface','Карточки и панели'],['sidebar','Боковое меню'],['text','Основной текст'],['accent','Кнопки и акценты']];
  return `<section id="custom-palette" class="card palette-editor" ${theme==='custom'?'':'hidden'}><div class="palette-title"><div><h2>Твои цвета</h2><p class="sub">Нажми на цвет, чтобы открыть палитру, или введи HEX-код.</p></div><button id="palette-reset">Сбросить цвета</button></div><div class="palette-fields">${fields.map(([name,label])=>`<div class="palette-field"><label for="palette-${name}">${label}</label><div class="palette-inputs"><input type="color" id="palette-${name}" data-palette="${name}" aria-label="${label}: палитра цветов" value="${p[name]}"><input type="text" id="palette-hex-${name}" data-palette-hex="${name}" aria-label="${label}: HEX-код" maxlength="7" spellcheck="false" autocapitalize="off" placeholder="#RRGGBB" value="${p[name]}"></div></div>`).join('')}</div><p id="palette-contrast" class="palette-contrast" role="status"></p><p class="icon-hint">Цвета применяются сразу. Цвет надписей на кнопках подбирается автоматически.</p></section>`;
}
function updateCustomPaletteUI(){
  const p=normalizeGymPalette(state.settings?.customPalette);
  for(const [name,value] of Object.entries(p)){
    const picker=document.getElementById('palette-'+name),hex=document.getElementById('palette-hex-'+name);
    if(picker)picker.value=value;if(hex&&document.activeElement!==hex)hex.value=value;
  }
  const preview=document.querySelector('.theme-demo-custom');if(preview)for(const [name,value] of Object.entries(p))preview.style.setProperty('--cp-'+name,value);
  const note=document.getElementById('palette-contrast');
  if(note){const ratio=Math.min(gymContrast(p.text,p.background),gymContrast(p.text,p.surface),gymContrast(p.text,p.sidebar),gymContrast(p.text,gymMix(p.surface,p.background,.5)));note.textContent=ratio<4.5?'Текст может сливаться с фоном, меню, полями или карточками. Выбери более контрастные цвета.':'Текст хорошо различим на фоне, в меню, полях и карточках.';note.dataset.low=ratio<4.5;}
}
function setCustomPaletteColor(name,value){
  if(!Object.hasOwn(gymPaletteDefaults,name)||!/^#[0-9a-f]{6}$/i.test(value))return;
  state.settings=state.settings||{};state.settings.customPalette={...normalizeGymPalette(state.settings.customPalette),[name]:value.toLowerCase()};state.settings.theme='custom';
  applyGymTheme('custom',state.settings.customPalette);save();updateCustomPaletteUI();
}
document.addEventListener('input',event=>{const name=event.target.dataset.palette||event.target.dataset.paletteHex;if(name)setCustomPaletteColor(name,event.target.value)});
document.addEventListener('change',event=>{const name=event.target.dataset.paletteHex;if(name&&!/^#[0-9a-f]{6}$/i.test(event.target.value)){event.target.value=normalizeGymPalette(state.settings?.customPalette)[name];toast('HEX-код должен иметь формат #RRGGBB.')}});
document.addEventListener('click',event=>{if(event.target.closest('#palette-reset')){state.settings=state.settings||{};state.settings.customPalette={...gymPaletteDefaults};applyGymTheme(state.settings.theme,state.settings.customPalette);save();for(const name of Object.keys(gymPaletteDefaults)){const input=document.getElementById('palette-hex-'+name);if(input)input.value=gymPaletteDefaults[name];}updateCustomPaletteUI();}});
function renderAppearanceSettings(){
  const theme=['dark','custom'].includes(state.settings?.theme)?state.settings.theme:'light';
  content.innerHTML=`${settingsTabs()}<section id="settings-panel" role="tabpanel" aria-labelledby="settings-appearance-tab"><h1>Твоя атмосфера.</h1><p class="sub">Выбери удобное оформление для тренировок.</p><fieldset class="theme-fieldset"><legend>Тема приложения</legend><div class="theme-options">${[['light','Светлая','Светлый фон и спокойные зелёные оттенки.'],['dark','Тёмная','Приглушённый фон для вечерних тренировок.'],['custom','Своя тема','Твои цвета из палитры.']].map(([value,title,description])=>`<label class="theme-choice"><input type="radio" name="app-theme" value="${value}" ${theme===value?'checked':''}><span class="theme-demo theme-demo-${value}" aria-hidden="true"><span class="demo-sidebar"><i></i><i></i><i></i></span><span class="demo-content"><b>Gym Engine</b><span class="demo-heading"></span><span class="demo-days"><i></i><i></i><i></i></span><span class="demo-exercise"><i></i><i></i></span></span></span><strong>${title}</strong><span class="theme-description">${description}</span></label>`).join('')}</div></fieldset>${renderCustomPalette(theme)}<p class="theme-note">Тема применяется сразу и сохраняется на этом устройстве. Для переноса на другое устройство используй «Экспорт» и «Импорт».</p></section>`;
  updateCustomPaletteUI();
}
function renderIconSettings(){
  if(settingsTab==='app')return renderAppSettings();if(settingsTab==='appearance')return renderAppearanceSettings();
  content.innerHTML=`<h1>Своя иконка.</h1><p class="sub">Выбери картинку для ярлыка Gym Engine на iPhone.</p><div class="icon-layout"><section class="card icon-editor"><h2>Картинка для ярлыка</h2><label class="upload-icon" for="icon-upload">Выбрать изображение<input id="icon-upload" type="file" accept="image/*"></label><p class="icon-hint">Фото, PNG или WebP · до 12 МБ. Картинка обрезается в квадрат.</p><canvas id="icon-canvas" width="512" height="512" aria-label="Предпросмотр иконки Gym Engine"></canvas><div class="icon-sliders"><label for="icon-zoom">Масштаб</label><input id="icon-zoom" type="range" min="1" max="3" step="0.01" value="${iconEditor.zoom}"><label for="icon-x">По горизонтали</label><input id="icon-x" type="range" min="-100" max="100" step="1" value="${iconEditor.x}"><label for="icon-y">По вертикали</label><input id="icon-y" type="range" min="-100" max="100" step="1" value="${iconEditor.y}"></div><div class="icon-buttons"><button id="icon-save" class="primary">Сохранить иконку</button><button id="icon-download">↓ Скачать PNG</button><button id="icon-share" ${typeof navigator.share==='function'?'':'hidden'}>Поделиться картинкой</button><button id="icon-reset">Сбросить</button></div><p id="icon-status" class="icon-hint" role="status">${iconEditor.dirty?'Есть несохранённые изменения.':'Картинка сохранена на этом устройстве.'}</p></section><section class="card icon-guide"><small>НА ЭКРАНЕ IPHONE</small><div class="home-preview"><img id="home-icon-preview" alt="Иконка ярлыка Gym Engine" width="84" height="84"><span>Gym Engine</span></div><h2>Как установить</h2><ol><li>Нажми <strong>«Скачать PNG»</strong>. В Safari открой загрузку, нажми «Поделиться» → «Сохранить изображение». Или используй кнопку «Поделиться картинкой», если она доступна.</li><li>Открой <strong>«Команды»</strong> на iPhone, создай новую команду и добавь действие <strong>«Открыть URL»</strong>. Вставь ссылку ниже.</li><li>В меню команды выбери <strong>«На экран Домой»</strong>. Нажми на иконку → <strong>«Выбрать фото»</strong>, укажи свою картинку и название Gym Engine.</li><li>Нажми <strong>«Добавить»</strong>. Ярлык будет открывать сайт в браузере.</li></ol><label class="icon-hint" for="icon-site-url">Ссылка для команды</label><div class="icon-url"><input id="icon-site-url" readonly value="${esc(new URL('./',location.href).href)}"><button id="icon-copy">Копировать</button></div><p class="icon-notice">Сохранение картинки здесь не меняет установленный значок iPhone автоматически. Для новой картинки добавь ярлык заново; историю тренировок это не затрагивает.</p></section></div>`;
  content.innerHTML=settingsTabs()+`<section id="settings-panel" role="tabpanel" aria-labelledby="settings-icon-tab">`+content.innerHTML+'</section>';
  const saved=state.settings?.appIcon;
  if(!iconEditor.dirty&&saved&&saved!==iconEditor.source){loadIconSource(saved,false).catch(()=>toast('Не удалось открыть сохранённую картинку.'))}else if(!iconEditor.dirty&&!saved&&iconEditor.source){iconEditor={image:null,source:null,zoom:1,x:0,y:0,dirty:false,version:iconEditor.version+1};drawIconPreview()}else drawIconPreview();
}
async function loadIconSource(source,dirty){
  const version=++iconEditor.version;
  const image=new Image();image.decoding='async';
  await new Promise((resolve,reject)=>{image.onload=resolve;image.onerror=reject;image.src=source});
  if(version!==iconEditor.version)return;
  if(!image.naturalWidth||!image.naturalHeight)throw Error('empty');
  iconEditor={image,source,zoom:1,x:0,y:0,dirty,version};
  for(const [id,value] of [['icon-zoom',1],['icon-x',0],['icon-y',0]]){const input=document.getElementById(id);if(input)input.value=value;}
  drawIconPreview();
}
function drawIconPreview(){
  const canvas=document.getElementById('icon-canvas');if(!canvas)return;
  const ctx=canvas.getContext('2d'),size=canvas.width;
  ctx.fillStyle='#203e30';ctx.fillRect(0,0,size,size);
  if(iconEditor.image){
    const image=iconEditor.image,scale=Math.max(size/image.naturalWidth,size/image.naturalHeight)*iconEditor.zoom;
    const w=image.naturalWidth*scale,h=image.naturalHeight*scale;
    ctx.drawImage(image,(size-w)/2+(w-size)/2*iconEditor.x/100,(size-h)/2+(h-size)/2*iconEditor.y/100,w,h);
  }else{
    ctx.fillStyle='#c9e799';ctx.font='800 180px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('GE',size/2,size/2+5);
    ctx.beginPath();ctx.arc(405,107,18,0,Math.PI*2);ctx.fill();
  }
  const preview=document.getElementById('home-icon-preview');if(preview)preview.src=canvas.toDataURL('image/png');
  for(const id of ['icon-zoom','icon-x','icon-y'])document.getElementById(id).disabled=!iconEditor.image;
  const status=document.getElementById('icon-status');if(status)status.textContent=iconEditor.dirty?'Есть несохранённые изменения.':'Картинка сохранена на этом устройстве.';
}
async function chooseIcon(file){
  if(!file)return;
  if(!file.type.startsWith('image/'))return toast('Выбери файл изображения.');
  if(file.size>12*1024*1024)return toast('Выбери изображение размером до 12 МБ.');
  const url=URL.createObjectURL(file);
  try{await loadIconSource(url,true)}catch{toast('Не удалось открыть изображение. Попробуй JPEG, PNG или WebP.')}finally{URL.revokeObjectURL(url)}
}
function iconPng(){return new Promise((resolve,reject)=>{const canvas=document.getElementById('icon-canvas');if(!canvas)return reject(Error('canvas'));canvas.toBlob(blob=>blob?resolve(blob):reject(Error('png')),'image/png')})}
document.addEventListener('change',event=>{if(event.target.id==='icon-upload')chooseIcon(event.target.files?.[0])});
document.addEventListener('change',event=>{if(event.target.name==='app-theme'&&['light','dark','custom'].includes(event.target.value)){state.settings=state.settings||{};state.settings.theme=event.target.value;applyGymTheme(event.target.value,state.settings.customPalette);save();document.getElementById('custom-palette').hidden=event.target.value!=='custom';updateCustomPaletteUI()}});
document.addEventListener('keydown',event=>{const tab=event.target.closest('[data-settings-tab]');if(tab&&['ArrowLeft','ArrowRight','Home','End'].includes(event.key)){event.preventDefault();const tabs=['icon','appearance','app'];settingsTab=event.key==='Home'?'icon':event.key==='End'?'app':tabs[(tabs.indexOf(settingsTab)+(event.key==='ArrowRight'?1:2))%3];renderIconSettings();document.querySelector(`[data-settings-tab="${settingsTab}"]`).focus()}});
document.addEventListener('input',event=>{const field={'icon-zoom':'zoom','icon-x':'x','icon-y':'y'}[event.target.id];if(field){iconEditor[field]=Number(event.target.value);iconEditor.dirty=true;drawIconPreview()}});
document.addEventListener('click',async event=>{
  const button=event.target.closest('button');if(!button)return;
  try{
    if(button.dataset.settingsTab){settingsTab=button.dataset.settingsTab;renderIconSettings();document.querySelector(`[data-settings-tab="${settingsTab}"]`).focus();return;}
    if(button.id==='icon-save'){
      const canvas=document.getElementById('icon-canvas');if(!canvas)return;
      const data=canvas.toDataURL('image/jpeg',0.92);if(data.length>=700000)return toast('Картинка слишком сложная. Попробуй другое изображение.');
      state.settings=state.settings||{};state.settings.appIcon=data;save();iconEditor.dirty=false;drawIconPreview();toast('Иконка сохранена. Теперь скачай PNG для ярлыка.');
    }
    if(button.id==='icon-download'){
      const blob=await iconPng(),url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='Gym-Engine-icon.png';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }
    if(button.id==='icon-share'){
      const file=new File([await iconPng()],'Gym-Engine-icon.png',{type:'image/png'});
      if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:'Gym Engine'});else toast('Используй «Скачать PNG», затем открой картинку из загрузок.');
    }
    if(button.id==='icon-reset'){
      iconEditor={image:null,source:null,zoom:1,x:0,y:0,dirty:false,version:iconEditor.version+1};
      if(state.settings)delete state.settings.appIcon;save();renderIconSettings();toast('Вернули стандартную иконку.');
    }
    if(button.id==='icon-copy'){
      const input=document.getElementById('icon-site-url');try{await navigator.clipboard.writeText(input.value);toast('Ссылка скопирована.')}catch{input.select();toast('Ссылка выделена — выбери «Копировать».')}
    }
  }catch(error){if(error?.name!=='AbortError')toast('Не удалось выполнить действие. Попробуй ещё раз.')}
});
