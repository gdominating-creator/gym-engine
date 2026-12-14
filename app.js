const raw=[
['abduction','Leg Abduction','Ноги','lbs',null,null,''],
['calf','Calf Press','Икры','lbs',null,null,'250 × 11'],['hbsq','HBSQ','Ноги','kg',15,null,'25 кг'],['hack','Hack Squat','Квадрицепсы','kg',50,5,'120 × 7'],['legext','Leg Extension','Квадрицепсы','lbs',130,5,'210 × 8'],['add','Adductors','Приводящие','lbs',null,null,'Full stack × 20'],['curl','Leg Curl','Задняя поверхность бедра','lbs',130,5,'190 × 10'],['row','T-Bar Row','Спина','kg',25,5,'60 × 9'],['lat','Lat Pulldown','Спина','lbs',70,5,'130 × 8'],['erect','Erectors','Спина','lbs',150,5,'230 × 10'],['pec','Pec Deck','Грудь','lbs',60,5,'Full stack + 4 × 10'],['chest','Chest Incline','Грудь','lbs',null,null,'150 × 8'],['hammer','Hammer Incline Press','Грудь','lbs',50,5,'80 × 6'],['press','Shoulder Press','Передняя дельта','lbs',50,5,'100 × 8'],['raise','Lateral Raise','Средняя дельта','kg',10,5,'30 × 10'],['rear','Rear Delt Fly','Задняя дельта','lbs',null,null,''],['bicep','Bicep Curl','Бицепс','kg',35,5,'72,5 × 7'],['machine','Machine Bicep','Руки','lbs',70,null,'130 × 8'],['dips','Tricep Dips','Трицепс','lbs',130,null,'170 × 10'],['tri','Triceps Extension','Трицепс','lbs',25,5,'57,5 × 7'],['abs','Ab Crunches','Пресс','lbs',50,5,'130 × 12'],['squat','Squats','Квадрицепсы','kg',null,null,''],['widerow','Wide Grip Horizontal Row','Спина','kg',null,null,''],['ohtri','Triceps Overhead','Трицепс','kg',null,null,''],['bayes','Bayesian Curl','Бицепс','lbs',null,null,'']];
const exercises=Object.fromEntries(raw.map(([id,name,group,unit,w,r,pr])=>[id,{id,name,group,unit,w,r,pr}]));
const retiredExercises=new Set(['abduction','chest','machine','hbsq','dips']);
const activeExercises=Object.values(exercises).filter(e=>!retiredExercises.has(e.id));
const plans=[
  {day:'Понедельник',ro:'LUNI',date:'01',split:'PUSH',sets:[['hammer',2],['pec',2],['press',2],['raise',2],['tri',2],['ohtri',2]]},
  {day:'Вторник',ro:'MARȚI',date:'02',split:'PULL',sets:[['lat',2],['row',2],['widerow',2],['rear',2],['bicep',2],['bayes',2],['erect',2]]},
  {day:'Четверг',ro:'JOI',date:'04',split:'LEGS',sets:[['hack',2],['legext',2],['curl',2],['add',2],['calf',2],['abs',2]]},
  {day:'Пятница',ro:'VINERI',date:'05',split:'UPPER',sets:[['hammer',2],['pec',2],['row',2],['lat',2],['press',1],['raise',2],['bicep',2],['tri',2]]},
  {day:'Суббота',ro:'SÂMBĂTĂ',date:'06',split:'LOWER',sets:[['hack',2],['legext',2],['curl',2],['add',1],['calf',2],['abs',2]]}
];
let state;try{state=JSON.parse(localStorage.getItem('forma-v1'))}catch{}state=state||{drafts:{},history:[]};state.drafts=state.drafts||{};state.history=state.history||[];state.trash=state.trash||[];let day=0,page='train';const content=document.querySelector('#content');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function validWeight(value){return /^\d+(?:[.,]\d+)?(?:\s*\+\s*\d+(?:[.,]\d+)?)*$/.test(String(value).trim())}
function normalizeExercisePr(value){return String(value??'').trim().replace(/\s*(?:kg|кг|lbs?|фунт(?:ов|а)?)\s*$/i,'').trim().replace(/(\d)\s*[xх×]\s*(?=\d)/gi,'$1 × ')}
function getExercisePr(id) {
  let record = normalizeExercisePr(state.records?.[id] ?? exercises[id]?.pr ?? '');
  const parse = value => {
    const match = value.match(/^(\d+(?:[.,]\d+)?)(?:\s*×\s*(\d+))?$/);
    return match ? [Number(match[1].replace(',', '.')), Number(match[2] || 0)] : null;
  };
  const consider = set => {
    if (!set?.done || !validWeight(set.weight) || !Number.isSafeInteger(Number(set.reps)) || Number(set.reps) < 1) return;
    const candidate = String(set.weight).trim() + ' × ' + Number(set.reps);
    const a = parse(record), b = parse(candidate);
    const [weightA, repsA] = record.split(/\s*×\s*/);
    const [weightB, repsB] = candidate.split(/\s*×\s*/);
    const sameWeight = weightA.replace(/\s/g, '').replace(/,/g, '.') === weightB.replace(/\s/g, '').replace(/,/g, '.');
    if (!record || (a && b && b[0] > a[0]) || (sameWeight && Number(repsB) > Number(repsA || 0))) record = candidate;
  };
  for (const workout of state.history) {
    for (const entry of workout.exercises) if (entry.id === id) entry.sets.slice(1).forEach(consider);
  }
  for (const [dayIndex, workout] of Object.entries(state.drafts)) {
    for (const [slot, count] of plans[dayIndex]?.sets || []) {
      const alternative = alternatives[slot];
      const exercise = alternative && workout.choices?.[slot] === alternative ? alternative : slot;
      if (exercise === id) for (let n = 1; n <= count; n++) consider(workout.values?.[slot + '-' + n]);
    }
  }
  return record;
}
function setExercisePr(id,value){
  const text=normalizeExercisePr(value);
  if(!Object.hasOwn(exercises,id)||!text||text.length>120)return false;
  state.records=state.records||{};state.records[id]=text;save();return true;
}
function refreshRecordViews(){
  const query=document.querySelector('#search')?.value||'',scroll=window.scrollY,opened=[...document.querySelectorAll('details.exercise')].map(e=>e.open);
  if(page==='catalog')catalog(query);else{render();document.querySelectorAll('details.exercise').forEach((e,i)=>{if(opened[i]!==undefined)e.open=opened[i]})}
  window.scrollTo(0,scroll);
}
function openRecordEditor(id){
  if(!Object.hasOwn(exercises,id)||retiredExercises.has(id))return;
  const e=exercises[id];let dialog=document.querySelector('#pr-dialog');
  if(!dialog){dialog=document.createElement('dialog');dialog.id='pr-dialog';dialog.className='pr-dialog';document.body.append(dialog);}
  dialog.innerHTML=`<form id="pr-edit-form"><div class="pr-dialog-header"><h2 id="pr-dialog-title">Рекорд · ${esc(e.name)}</h2><button type="button" class="pr-close" aria-label="Закрыть редактор рекорда">✕</button></div><label for="pr-value">Твой PR · ${e.unit}</label><input id="pr-value" name="record" type="text" maxlength="120" required autocomplete="off" value="${esc(getExercisePr(id))}" placeholder="Например: 79+4 × 10"><p class="pr-help" id="pr-help">Укажи вес и повторы, например 130 × 12 или Full stack + 4 × 10. Единицы ${e.unit} добавляются автоматически.</p><p class="pr-original">Исходный PR: ${esc(normalizeExercisePr(e.pr))} ${e.unit}</p><div class="pr-dialog-actions"><button type="submit" class="primary">Сохранить рекорд</button><button type="button" class="pr-cancel">Отмена</button>${Object.hasOwn(state.records||{},id)?'<button type="button" class="pr-reset">Вернуть исходный</button>':''}</div></form>`;
  dialog.setAttribute('aria-labelledby','pr-dialog-title');
  const input=dialog.querySelector('#pr-value');input.setAttribute('aria-describedby','pr-help');
  const close=()=>dialog.close();dialog.querySelector('.pr-close').addEventListener('click',close);dialog.querySelector('.pr-cancel').addEventListener('click',close);
  input.addEventListener('input',()=>input.setCustomValidity(''));
  dialog.querySelector('form').addEventListener('submit',event=>{event.preventDefault();if(!setExercisePr(id,input.value)){input.setCustomValidity('Укажи рекорд длиной от 1 до 120 символов.');input.reportValidity();return;}close();refreshRecordViews();toast('Рекорд сохранён.');});
  dialog.querySelector('.pr-reset')?.addEventListener('click',()=>{delete state.records[id];save();close();refreshRecordViews();toast('Вернули исходный рекорд.');});
  dialog.showModal();input.focus();input.select();
}

function toast(t){const el=document.querySelector('#toast');el.textContent=t;el.style.display='block';setTimeout(()=>el.style.display='none',2800)}
function save(){try{localStorage.setItem('forma-v1',JSON.stringify(state));window.gymSync?.localChanged()}catch{toast('Не удалось сохранить. Экспортируй результаты.')}}
function draft(){if(!state.drafts[day])state.drafts[day]={values:{},choices:{},notes:{}};return state.drafts[day]}
const alternatives={hack:'squat',squat:'hack'};
function chosen(id){const choice=draft().choices[id];return alternatives[id]&&choice===alternatives[id]?choice:id}
function total(){return plans[day].sets.reduce((a,s)=>a+s[1],0)}
function done(){return plans[day].sets.reduce((a,[id,n])=>a+Array.from({length:n},(_,i)=>draft().values[id+'-'+(i+1)]?.done?1:0).reduce((x,y)=>x+y,0),0)}
function progress(){document.querySelector('#count').textContent=done()+' / '+total()+' рабочих подходов';document.querySelector('#bar').style.width=done()/total()*100+'%'}
function render(){document.querySelectorAll('#main-nav a').forEach(link=>{const active=link.dataset.page===page||(page==='analysisHistory'&&link.dataset.page==='analysis');link.classList.toggle('active',active);if(active)link.setAttribute('aria-current','page');else link.removeAttribute('aria-current');});document.querySelector('#section').textContent={train:'ТРЕНИРОВКА',catalog:'УПРАЖНЕНИЯ',history:'ИСТОРИЯ',analysis:'АНАЛИЗ',analysisHistory:'ИСТОРИЯ АНАЛИЗА',settings:'НАСТРОЙКИ'}[page];if(page==='analysis')return renderAnalysis();if(page==='analysisHistory')return renderAnalysisHistory();if(page==='settings')return renderIconSettings();if(page==='catalog')return catalog();if(page==='history')return renderHistory();content.innerHTML=`<div class="hero"><div><h1>Albert's</h1><p class="sub">Gym Data. Hard Discipline and Work</p></div><span class="badge">● ${plans.length} дней тренировок</span></div><p class="sub rest-days">Среда и воскресенье — дни отдыха.</p><div class="days">${plans.map((p,i)=>`<button class="day ${i===day?'selected':''}" data-day="${i}" aria-pressed="${i===day}"><small>${p.ro} / ${p.date}</small><strong>${p.day}</strong><span>${p.split} · ${p.sets.length} упражнений · ${p.sets.reduce((a,s)=>a+s[1],0)} сетов</span></button>`).join('')}</div><div class="summary"><strong>${plans[day].day} · ${plans[day].split} <span class="rir-target">/ 1–2 RIR</span></strong><span id="count" role="status"></span></div><div class="progress"><div id="bar"></div></div>${plans[day].sets.map(([id,n],index)=>exerciseCard(id,n,index)).join('')}<button class="finish" id="finish">Завершить и сохранить тренировку ↗</button>`;progress();}
// Index zero in saved sets is reserved for legacy warm-up data.
function lastWorkingSets(exerciseId) {
  for (const workout of state.history) {
    const entry = workout.exercises.find(item => item.id === exerciseId);
    if (entry?.sets.slice(1).some(set => set?.done)) return entry.sets;
  }
  return [];
}

function exerciseCard(id, count, index) {
  const exercise = exercises[chosen(id)];
  const current = draft();
  const previous = lastWorkingSets(exercise.id);
  const fallback = previous.slice(1).find(set => set?.done) || {};
  const swap = alternatives[exercise.id];
  const rows = Array.from({length: count}, (_, offset) => {
    const number = offset + 1;
    const key = id + '-' + number;
    const saved = current.values[key] || {};
    const prior = previous[number]?.done ? previous[number] : fallback;
    return `<div class="setrow">
      <span>Set ${number}</span>
      <div class="weight-field"><input aria-label="${exercise.name} Set ${number}, вес" type="text" inputmode="decimal" autocomplete="off" data-key="${key}" data-field="weight" value="${esc(saved.weight ?? prior.weight)}" placeholder="—"><button class="weight-plus" type="button" aria-label="Добавить плюс к весу, ${exercise.name} Set ${number}" data-weight-plus>+</button></div>
      <input aria-label="${exercise.name} ${number} повторы" type="number" min="1" step="1" data-key="${key}" data-field="reps" value="${esc(saved.reps ?? prior.reps)}" placeholder="—">
      <input aria-label="${exercise.name} ${number} RIR" type="number" min="0" max="10" step="1" data-key="${key}" data-field="rir" value="${esc(saved.rir ?? prior.rir)}" placeholder="1–2">
      <label class="set-check"><input aria-label="${exercise.name} Set ${number} выполнен" type="checkbox" data-key="${key}" data-field="done" ${saved.done ? 'checked' : ''}></label>
      <p class="set-error" id="error-${key}" role="alert" hidden></p>
    </div>`;
  }).join('');
  return `<details class="exercise" ${index===0?'open':''}>
    <summary><span class="num">${String(index+1).padStart(2,'0')}</span><div><h3>${exercise.name}</h3><div class="meta">${exercise.group} · ${count} рабочих</div></div><div class="record">Рекорд<strong>${esc(getExercisePr(exercise.id))} ${exercise.unit}</strong></div></summary>
    <div class="sets">
      ${swap ? `<div class="actions"><button data-swap="${id}">Выбрать ${exercises[swap].name} ⇄</button></div>` : ''}
      <div class="setrow labels"><span>ПОДХОД</span><span>ВЕС · ${exercise.unit}</span><span>ПОВТОРЫ</span><span>RIR</span><span>✓</span></div>
      ${rows}
      <input class="search" style="margin:8px 0" placeholder="Заметка по упражнению…" aria-label="Заметка ${exercise.name}" data-note="${id}" value="${esc(current.notes[id])}">
      <div class="actions"><button data-pr-edit="${exercise.id}">Изменить рекорд</button></div>
    </div>
  </details>`;
}

function catalog(query='') {
  if (!document.querySelector('#cataloggrid')) {
    content.innerHTML = '<h1>Твоя база.</h1><p class="sub">Твои рекорды</p><input id="search" class="search" placeholder="Найти упражнение или группу…" aria-label="Поиск упражнений"><div class="grid" id="cataloggrid"></div>';
  }
  const filtered = activeExercises.filter(exercise => (exercise.name+' '+exercise.group).toLowerCase().includes(query.toLowerCase()));
  document.querySelector('#cataloggrid').innerHTML = filtered.map(exercise => `<article class="card">
    <small>${exercise.group.toUpperCase()} / ${exercise.unit}</small>
    <h3>${exercise.name}</h3>
    <div class="pr-card-row"><p>PR: <strong>${esc(getExercisePr(exercise.id))} ${exercise.unit}</strong></p><button class="pr-edit-button" data-pr-edit="${exercise.id}" aria-label="Изменить рекорд ${esc(exercise.name)}">Изменить рекорд</button></div>
  </article>`).join('') || '<p>Ничего не найдено.</p>';
}
function renderHistory(){content.innerHTML=`<h1>Работа в зачёт.</h1><p class="sub">${state.history.length} сохранённых тренировок · облачная история</p>${state.history.length?state.history.map((h,index)=>`<article class="card" style="margin-bottom:12px"><small>${new Date(h.date).toLocaleString('ru-RU')}</small><div class="historyhead"><h3>${esc(h.day)}</h3><button class="delete-workout" data-delete="${index}" aria-label="Удалить тренировку ${esc(h.day)} от ${esc(new Date(h.date).toLocaleString('ru-RU'))}">Удалить</button></div><div class="historysets">${h.exercises.map(e=>`<div><strong>${esc(exercises[e.id].name)}</strong>: ${e.sets.slice(1).map((s,i)=>`${'Set '+(i+1)} ${esc(s.weight||'—')} ${exercises[e.id].unit} × ${esc(s.reps||'—')}${s.rir!==undefined&&s.rir!==null&&s.rir!==''?' / RIR '+esc(s.rir):''}${s.done?' ✓':''}`).join(' · ')}${e.note?'<br>'+esc(e.note):''}</div>`).join('')}</div></article>`).join(''):'<div class="empty">Здесь появится первая завершённая тренировка.<br>Открой свой день и отметь выполненные подходы.</div>'}${state.trash.length?`<details class="trash"><summary>Удалённые тренировки (${state.trash.length})</summary>${state.trash.map((h,index)=>`<div class="trashrow"><div><strong>${esc(h.day)}</strong><br><small>${esc(new Date(h.date).toLocaleString('ru-RU'))}</small></div><button data-restore="${index}">Восстановить</button></div>`).join('')}</details>`:''}`}
document.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.prEdit){openRecordEditor(b.dataset.prEdit);return}if(b.dataset.delete!==undefined){const index=Number(b.dataset.delete);if(Number.isInteger(index)&&state.history[index]){state.trash.unshift(state.history.splice(index,1)[0]);save();renderHistory();toast('Тренировка удалена. Её можно восстановить ниже.')}return}if(b.dataset.restore!==undefined){const index=Number(b.dataset.restore);if(Number.isInteger(index)&&state.trash[index]){state.history.push(state.trash.splice(index,1)[0]);state.history.sort((a,b)=>new Date(b.date)-new Date(a.date));save();renderHistory();toast('Тренировка восстановлена')}return}if(b.dataset.page){navigate(b.dataset.page);return}if(b.dataset.day){day=Number(b.dataset.day);render();document.querySelector('.day.selected')?.focus({preventScroll:true})}if(b.dataset.swap){const id=b.dataset.swap;if(!alternatives[id])return;const scroll=window.scrollY,opened=[...document.querySelectorAll('details.exercise')].map(e=>e.open);draft().choices[id]=alternatives[chosen(id)];for(let i=0;i<3;i++)delete draft().values[id+'-'+i];save();render();document.querySelectorAll('details.exercise').forEach((e,i)=>e.open=opened[i]);window.scrollTo(0,scroll)}if(b.id==='finish'){if(done()===0)return toast('Отметь хотя бы один рабочий подход.');if(done()<total()&&!confirm('Выполнены не все рабочие подходы. Сохранить тренировку как частичную?'))return;const d=draft();state.history.unshift({date:new Date().toISOString(),day:plans[day].day,exercises:plans[day].sets.map(([id,n])=>({id:chosen(id),note:d.notes[id]||'',sets:[{},...Array.from({length:n},(_,i)=>({...d.values[id+'-'+(i+1)]}))]}))});delete state.drafts[day];window.gymWorkoutTimer?.stop();save();navigate('history');toast('Тренировка сохранена')}if(b.id==='export'){const blob=new Blob([JSON.stringify(state,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gym-engine-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}});
document.addEventListener('input',ev=>{const t=ev.target;if(t.id==='search')return catalog(t.value);if(t.dataset.note){draft().notes[t.dataset.note]=t.value;save()}if(t.dataset.key&&t.type!=='checkbox'){const d=draft();d.values[t.dataset.key]=d.values[t.dataset.key]||{};d.values[t.dataset.key][t.dataset.field]=t.value;save()}});

document.addEventListener('change', event => {
  const checkbox = event.target;
  if (checkbox.type !== 'checkbox' || !checkbox.dataset.key) return;
  const row = checkbox.closest('.setrow');
  const weight = row.querySelector('[data-field="weight"]');
  const reps = row.querySelector('[data-field="reps"]');
  const rir = row.querySelector('[data-field="rir"]');
  const error = row.querySelector('.set-error');
  const values = {weight: weight.value, reps: reps.value, rir: rir?.value ?? ''};
  const badReps = !Number.isInteger(Number(values.reps)) || Number(values.reps) < 1;
  const badRir = values.rir !== '' && (!Number.isInteger(Number(values.rir)) || Number(values.rir) < 0 || Number(values.rir) > 10);
  const invalid = !validWeight(values.weight) ? [weight, 'Укажи вес, например 79+4.'] :
    badReps ? [reps, 'Укажи целое число повторов от 1.'] :
    badRir ? [rir, 'Укажи целое число RIR от 0 до 10.'] : null;
  for (const field of [weight, reps, rir]) {
    field?.removeAttribute('aria-invalid');
    field?.removeAttribute('aria-describedby');
  }
  error.hidden = true;
  error.textContent = '';
  if (checkbox.checked && invalid) {
    checkbox.checked = false;
    const [field, message] = invalid;
    error.hidden = false;
    error.textContent = message;
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', error.id);
    field.focus();
    return;
  }
  const firstSet = checkbox.checked && done() === 0;
  draft().values[checkbox.dataset.key] = {...values, done: checkbox.checked};
  if (firstSet) window.gymWorkoutTimer?.start();
  const exercise = exercises[chosen(checkbox.dataset.key.split('-')[0])];
  const record = row.closest?.('.exercise')?.querySelector('.record strong');
  if (record) record.textContent = getExercisePr(exercise.id) + ' ' + exercise.unit;
  save();
  progress();
});

const sections = new Set(['train', 'catalog', 'history', 'analysis', 'analysisHistory', 'settings']);
function sectionFromAddress() {
  const section = window.location?.hash.slice(1);
  return sections.has(section) ? section : 'train';
}

function navigate(section, updateAddress = true) {
  if (!sections.has(section)) return;
  if (updateAddress && window.location.hash !== '#' + section) window.history.pushState(null, '', '#' + section);
  page = section;
  content.innerHTML = '';
  render();
  const heading = content.querySelector('h1') || document.querySelector('main');
  heading.tabIndex = -1;
  heading.focus({preventScroll: true});
  window.scrollTo(0, 0);
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-page]');
  if (link && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
    event.preventDefault();
    navigate(link.dataset.page);
  }
  const more = document.querySelector('.header-more');
  if (event.target.closest('.header-more')) {
    more.setAttribute('aria-expanded', String(more.getAttribute('aria-expanded') !== 'true'));
  } else if (!event.target.closest('#header-extra') || event.target.closest('#header-extra button')) {
    more?.setAttribute('aria-expanded', 'false');
  }
  const plus = event.target.closest('[data-weight-plus]');
  if (plus) {
    const weight = plus.closest('.weight-field').querySelector('input');
    if (validWeight(weight.value)) {
      weight.value += '+';
      weight.dispatchEvent(new Event('input', {bubbles: true}));
    }
    weight.focus();
  }
});
document.addEventListener('input', event => {
  const field = event.target;
  if (!field.matches?.('[aria-invalid="true"]')) return;
  field.removeAttribute('aria-invalid');
  field.removeAttribute('aria-describedby');
  const error = field.closest('.setrow').querySelector('.set-error');
  error.hidden = true;
  error.textContent = '';
});

window.addEventListener('popstate', () => {
  if (window.location.hash !== '#main-content') navigate(sectionFromAddress(), false);
});
page = sectionFromAddress();
render();


document.addEventListener('keydown', event => {
  const more = document.querySelector('.header-more[aria-expanded=true]');
  if (event.key === 'Escape' && more) {
    more.setAttribute('aria-expanded', 'false');
    more.focus();
  }
});
