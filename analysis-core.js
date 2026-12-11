(function(root){
  const DAY=86400000, START=Date.UTC(2026,10,2), ZONE='Europe/Bucharest';
  function localDay(value){const date=new Date(value);if(!Number.isFinite(+date))return NaN;const parts=new Intl.DateTimeFormat('en-CA',{timeZone:ZONE,year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(date);const get=t=>Number(parts.find(p=>p.type===t).value);return Date.UTC(get('year'),get('month')-1,get('day'));}
  const iso=n=>new Date(n).toISOString().slice(0,10);
  function cycle(index){const start=START+index*21*DAY;return {id:iso(start),index,start,end:start+18*DAY,close:start+19*DAY,next:start+21*DAY};}
  function current(now=Date.now()){return cycle(Math.max(0,Math.floor((localDay(now)-START)/(21*DAY))));}
  function weight(value){const s=String(value??'').trim().replace(/,/g,'.');return /^\d+(?:\.\d+)?$/.test(s)&&Number(s)>0?Number(s):null;}
  function sets(e){return (e.sets||[]).slice(1).filter(s=>s?.done&&Number.isInteger(Number(s.reps))&&Number(s.reps)>0&&String(s.weight??'').trim());}
  const label=s=>String(s.weight).trim().replace(/\s+/g,'').replace(/,/g,'.');
  function summarize(history,c,exercises){
    const rows=(history||[]).filter(h=>{const d=localDay(h.date);return d>=c.start&&d<=c.end}).sort((a,b)=>Date.parse(a.date)-Date.parse(b.date));
    const byExercise={},volume={kg:0,lbs:0};let completed=0,rirSum=0,rirCount=0,unweighed=0;
    const sessions=new Set(),weeks=[0,0,0],dates=new Set();
    for(const h of rows){let count=0;for(const e of h.exercises||[]){if(!Object.hasOwn(exercises,e.id))continue;const work=sets(e);if(!work.length)continue;count+=work.length;completed+=work.length;const definition=exercises[e.id];const list=byExercise[e.id]||=[];list.push({date:h.date,sets:work.map(s=>({weight:String(s.weight),reps:Number(s.reps),rir:s.rir}))});for(const s of work){const w=weight(s.weight);if(w!==null&&Object.hasOwn(volume,definition.unit))volume[definition.unit]+=w*Number(s.reps);else unweighed++;if(String(s.rir??'').trim()!==''&&Number.isFinite(Number(s.rir))&&Number(s.rir)>=0&&Number(s.rir)<=10){rirSum+=Number(s.rir);rirCount++;}}}if(count){const d=localDay(h.date);dates.add(iso(d));sessions.add(iso(d)+'|'+h.day);weeks[Math.floor((d-c.start)/(7*DAY))]++;}}
    const changes=Object.entries(byExercise).map(([id,list])=>{const first=list[0],last=list.at(-1);const best=session=>session.sets.reduce((a,s)=>!a||((weight(s.weight)??-1)>(weight(a.weight)??-1))||(label(s)===label(a)&&s.reps>a.reps)?s:a,null);let repGain=null,atWeight=null;for(const s of first.sets){const a=Math.max(...first.sets.filter(x=>label(x)===label(s)).map(x=>x.reps));const matched=last.sets.filter(x=>label(x)===label(s));if(matched.length){const delta=Math.max(...matched.map(x=>x.reps))-a;if(repGain===null||delta>repGain){repGain=delta;atWeight=s.weight;}}}const a=best(first),b=best(last);return {id,sessions:list.length,first:{date:first.date,best:a},last:{date:last.date,best:b},weightChange:weight(a.weight)!==null&&weight(b.weight)!==null?weight(b.weight)-weight(a.weight):null,repGain,atWeight};});
    return {version:1,id:c.id,index:c.index,start:iso(c.start),end:iso(c.end),sessions:sessions.size,trainingDays:dates.size,logged:rows.length,completed,volume,unweighed,averageRir:rirCount?rirSum/rirCount:null,rirCount,weeks,changes};
  }
  function reports(history,exercises,now=Date.now()){const today=localDay(now),out=[];for(let i=0,c=cycle(0);c.close<=today;i++,c=cycle(i))out.push(summarize(history,c,exercises));return out;}
  root.GymAnalysis={START,ZONE,localDay,cycle,current,summarize,reports,weight};
})(typeof globalThis==='object'?globalThis:this);
