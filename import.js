// Import a backup made with «Экспорт» (gym-engine-backup.json), for example from the old site.
// Workouts are merged by date, so importing the same file twice creates no duplicates.
(function(){
  const button=document.querySelector('#import'),input=document.querySelector('#import-file');
  if(!button||!input)return;
  const key=w=>String(w?.date)+'|'+String(w?.day);
  function mergeList(local,incoming){
    const seen=new Set(local.map(key)),merged=[...local];
    for(const workout of incoming)if(workout&&workout.date&&!seen.has(key(workout))){merged.push(workout);seen.add(key(workout));}
    return merged.sort((a,b)=>new Date(b.date)-new Date(a.date));
  }
  button.addEventListener('click',()=>input.click());
  input.addEventListener('change',async()=>{
    const file=input.files?.[0];input.value='';
    if(!file)return;
    let data;
    try{data=JSON.parse(await file.text())}catch{toast('Это не файл резервной копии Gym Engine.');return;}
    if(!data||typeof data!=='object'||!Array.isArray(data.history)){toast('В файле нет истории тренировок.');return;}
    const before=state.history.length;
    if(!confirm(`Импортировать ${data.history.length} тренировок из файла? Тренировки на этом устройстве сохранятся, совпадающие не продублируются.`))return;
    state.history=mergeList(state.history,data.history);
    state.trash=mergeList(state.trash||[],Array.isArray(data.trash)?data.trash:[]);
    if(data.settings&&typeof data.settings==='object')state.settings={...(state.settings||{}),...data.settings};
    if(data.drafts&&typeof data.drafts==='object'&&!Object.keys(state.drafts).length)state.drafts=data.drafts;
    save();
    window.applyGymTheme?.(state.settings?.theme||'light',state.settings?.customPalette);
    render();
    toast(`Импортировано тренировок: ${state.history.length-before}`);
  });
})();
