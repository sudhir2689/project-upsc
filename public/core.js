export const DAYS=['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
export const TZ='Asia/Kolkata';
export const uid=()=>globalThis.crypto.randomUUID();
export const dateKey=(value=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:TZ,year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(value));
export const addDays=(d,n)=>{const t=new Date(d+'T00:00:00Z');t.setUTCDate(t.getUTCDate()+n);return t.toISOString().slice(0,10)};
export const weekday=d=>(new Date(d+'T00:00:00Z').getUTCDay()+6)%7;
export const daysBetween=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/86400000);
export const pretty=d=>d?new Date(d+'T00:00:00Z').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}):'Not scheduled';
export const hms=s=>{s=Math.max(0,Math.floor(s||0));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
export const hours=s=>(s/3600).toFixed(1)+'h';
export const progress=subjects=>{const total=subjects.reduce((a,s)=>a+s.items.length,0),done=subjects.reduce((a,s)=>a+s.items.filter(x=>x.done).length,0);return {total,done,left:total-done,pct:total?done/total*100:0}};
export const makeSubject=(name,group,count=0,completed=0)=>({id:uid(),name,group,items:Array.from({length:count},(_,i)=>({id:uid(),title:'Lecture '+(i+1),done:i<completed,date:null}))});
export const CAT_SYLLABUS=[['Quantitative Aptitude',90],['LRDI',50],['VARC',50]];
// Upgrade only untouched, empty default CAT subjects; never replace recorded work.
export function upgradeCatSyllabus(state){
 if(state.catSyllabusSeeded===true)return false;
 for(const subject of state.subjects.filter(s=>s.group==='CAT')){
  const name=subject.name==='DILR'?'LRDI':subject.name;
  const entry=CAT_SYLLABUS.find(([n])=>n===name);
  if(!entry)continue;
  if(subject.name==='DILR')subject.name='LRDI';
  if(subject.items.length===0)subject.items=makeSubject(name,'CAT',entry[1]).items;
 }
 state.catSyllabusSeeded=true;
 return true;
}
export function seed(){
 const rows=[['Economy',65,0],['Polity',51,0],['Governance',15,0],['Ancient, Medieval & Art and Culture',35,16],['Modern History',35,0],['Post-Independence India',8,0],['World History',21,0],['Geography',44,30],['Mapping',11,0],['Environment',26,0],['Disaster Management',5,0],['Science and Technology',30,0],['Indian Society',9,0],['International Relations',22,0],['Internal Security',10,0],['Ethics',17,0]];
 return {schema:1,catSyllabusSeeded:true,subjects:[...rows.map(([n,t,c])=>makeSubject(n,'GS',t,c)),makeSubject('Sociology Paper 1','Optional'),makeSubject('Sociology Paper 2','Optional'),...CAT_SYLLABUS.map(([n,t])=>makeSubject(n,'CAT',t))],sessions:[],tasks:[],mocks:[],timer:null,settings:{start:'2027-01-01',target:'2027-12-31',minutes:150,catDate:'',upscDate:'',percentile:99.8,score:120,streakMinutes:30,dailyHours:6,wake:'07:30',sleep:'00:00',coachingStart:'17:00',coachingEnd:'20:00',base:[1,1,0,1,1,3,0],phases:[{id:uid(),start:'2027-01-01',end:'2027-02-28',slots:[2,2,0,2,2,3,0]},{id:uid(),start:'2027-03-01',end:'2027-08-31',slots:[1,1,0,1,1,3,0]},{id:uid(),start:'2027-09-01',end:'2027-09-30',slots:[1,1,0,1,0,3,0]},{id:uid(),start:'2027-10-01',end:'2027-10-31',slots:[1,0,0,1,0,2,0]},{id:uid(),start:'2027-11-01',end:'2027-11-30',slots:[0,0,0,0,0,1,0]},{id:uid(),start:'2027-12-01',end:'2027-12-31',slots:[2,2,0,2,2,3,0]}],overrides:[]}};
}
export function capacity(s,d){
 const o=s.overrides.find(x=>x.date===d);if(o)return o.slots;
 if(s.weeklyFrom&&d>=s.weeklyFrom)return s.base[weekday(d)];
 const phase=[...s.phases].reverse().find(x=>x.start<=d&&x.end>=d);
 return (phase?.slots||s.base)[weekday(d)]||0;
}
export const catPlan=s=>s.catPlan??{start:s.settings.start,minutes:240,base:Array(7).fill(1)};
export function forecast(state,now=dateKey(),group='GS'){
 const subjects=state.subjects.filter(s=>s.group===group);const pending=subjects.flatMap(s=>s.items.filter(x=>!x.done).map(x=>({subject:s.id,item:x})));
 const schedule=group==='CAT'?{...catPlan(state),phases:[],overrides:[]}:state.settings;
 const start=now>schedule.start?now:schedule.start;
 let d=start,i=0,ends={},plan=[];
 if(!pending.length)return {end:null,ends,plan,complete:true};
 for(let days=0;days<3660&&i<pending.length;days++,d=addDays(d,1)){
  let slots=capacity(schedule,d);
  if(d===now)slots=Math.max(0,slots-subjects.flatMap(s=>s.items).filter(x=>x.done&&x.date===now).length);
  for(let k=0;k<slots&&i<pending.length;k++,i++){const x=pending[i];ends[x.subject]=d;plan.push({date:d,...x})}
 }
 return {end:i===pending.length?plan.at(-1).date:null,ends,plan,complete:false};
}
export function splitSession(session){
 if(Array.isArray(session.parts))return session.parts;
 return [{date:session.date,seconds:session.seconds}];
}
export function splitInterval(start,end){
 const result=[];let t=start;
 while(t<end){const d=dateKey(t),midnight=Date.parse(addDays(d,1)+'T00:00:00+05:30'),stop=Math.min(end,midnight);result.push({date:d,seconds:Math.floor((stop-start)/1000)-Math.floor((t-start)/1000)});t=stop}
 return result;
}
export function scopedTimer(timer,category=''){
 return !category||timer?.category===category?timer:null;
}
export function timerSeconds(timer,now=Date.now()){
 if(!timer)return 0;
 return timer.parts.reduce((a,x)=>a+x.seconds,0)+(timer.runningSince?Math.max(0,Math.floor((now-timer.runningSince)/1000)):0);
}
export function stopSegment(timer,now=Date.now()){
 if(timer.runningSince){let start=Math.floor((timer.runningSince-Date.parse(dateKey(timer.runningSince)+'T00:00:00+05:30'))/1000);
  for(const p of splitInterval(timer.runningSince,now)){
   if(p.seconds)timer.parts.push({...p,start});
   start=0;
  }
  timer.runningSince=null}return timer;
}
export function dailyTotals(state){
 const out={};for(const s of state.sessions){for(const p of splitSession(s)){const x=out[p.date]??={UPSC:0,CAT:0,Other:0,total:0};x[s.category]=(x[s.category]??0)+p.seconds;x.total+=p.seconds}}
 return out;
}
export function streaks(state,now=dateKey()){
 const totals=dailyTotals(state),limit=state.settings.streakMinutes*60,keys=Object.keys(totals).filter(d=>totals[d].total>=limit&&d<=now).sort();
 let longest=0,run=0,prev='';for(const d of keys){run=prev&&daysBetween(prev,d)===1?run+1:1;longest=Math.max(longest,run);prev=d}
 let d=now;if((totals[d]?.total||0)<limit)d=addDays(d,-1);
 let current=0;while((totals[d]?.total||0)>=limit){current++;d=addDays(d,-1)}
 return {current,longest};
}
export const sumSessions=(state,category)=>state.sessions.filter(s=>!category||s.category===category).reduce((a,s)=>a+s.seconds,0);
export function validateState(s){
 const fail=()=>{throw new Error('Invalid study data')}, arr=(x,max)=>Array.isArray(x)&&x.length<=max, str=(x,max=200)=>typeof x==='string'&&x.length<=max, day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x+'T00:00:00Z'))&&new Date(x+'T00:00:00Z').toISOString().slice(0,10)===x, num=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max, slots=x=>arr(x,7)&&x.length===7&&x.every(v=>num(v,0,10)), cat=x=>['UPSC','CAT','Other',...(s.disciplines??[])].includes(x), part=p=>p&&day(p.date)&&num(p.seconds,0,86400)&&(p.start===undefined||num(p.start,0,86400-p.seconds));
 if(!s||s.schema!==1||(s.catSyllabusSeeded!==undefined&&typeof s.catSyllabusSeeded!=='boolean')||!arr(s.subjects,300)||!arr(s.sessions,20000)||!arr(s.tasks,10000)||!arr(s.mocks,10000)||!s.settings)fail();
 const ids=new Set();const id=x=>{if(!str(x,80)||!x||ids.has(x))fail();ids.add(x)};
 for(const x of s.subjects){id(x.id);if(!str(x.name)||!x.name||!['GS','Optional','CAT'].includes(x.group)||!arr(x.items,10000))fail();for(const l of x.items){id(l.id);if(!str(l.title)||!l.title||typeof l.done!=='boolean'||!(l.date===null||day(l.date)))fail()}}
 const names=s.disciplines??[];
 if(!arr(names,200)||names.some(n=>!validName(n))||new Set(names.map(n=>n.toLowerCase())).size!==names.length)fail();
 const c=s.catPlan;
 if(c&&(!day(c.start)||!slots(c.base)||!num(c.minutes,1,1440)||c.base.some(v=>v*c.minutes>1440)))fail();
 if(!arr(s.blocks??[],20000))fail();
 for(const b of s.blocks??[]){
  id(b.id);
  if(!day(b.date)||!num(b.start,0,86399)||!num(b.end,b.start+1,86400)||typeof b.plan!=='boolean'||!(b.category==='Personal'||cat(b.category))||!str(b.label,300))fail();
 }
 for(const x of s.sessions){id(x.id);if(!cat(x.category)||!day(x.date)||!num(x.seconds,1,604800)||!str(x.label,300)|| (x.parts!==undefined&&(!arr(x.parts,100)||!x.parts.every(part)||x.parts.reduce((a,p)=>a+p.seconds,0)!==x.seconds)))fail()}
 for(const x of s.tasks){id(x.id);if(!str(x.title,300)||!x.title||!cat(x.category)||!day(x.date)||typeof x.done!=='boolean')fail()}
 for(const x of s.mocks){id(x.id);
  if(x.exam!==undefined){
   if(!['CAT','Prelims','Mains'].includes(x.exam)||!str(x.section,100)||!day(x.date)||!str(x.name)||!Number.isFinite(x.score)||!Number.isFinite(x.max)||x.max<=0||x.score>x.max)fail();
   continue;
  }
 if(!str(x.name)||!day(x.date)||!['quant','varc','dilr'].every(k=>typeof x[k]==='number'&&Number.isFinite(x[k])&&Math.abs(x[k])<=1000)||typeof x.percentile!=='number'||x.percentile<0||x.percentile>100)fail()}
 const q=s.settings;if((q.weeklyFrom!==undefined&&!day(q.weeklyFrom))||!day(q.start)||!day(q.target)||!num(q.minutes,1,1440)||!num(q.streakMinutes,1,1440)||!num(q.dailyHours,1,24)||!slots(q.base)||!arr(q.phases,100)||!arr(q.overrides,1000)||!(q.catDate===''||day(q.catDate))||!(q.upscDate===''||day(q.upscDate))||typeof q.percentile!=='number'||q.percentile<0||q.percentile>100||!num(q.score,0,1000))fail();
 for(const k of ['wake','sleep','coachingStart','coachingEnd'])if(q[k]!==undefined&&!(typeof q[k]==='string'&&/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(q[k])))fail();
 for(const p of q.phases){id(p.id);if(!day(p.start)||!day(p.end)||p.end<p.start||!slots(p.slots))fail()}
 for(const p of q.overrides){if(!day(p.date)||!num(p.slots,0,10))fail()}
 if(s.timer!==null){const t=s.timer;if(!t||!cat(t.category)||!str(t.label,300)||!arr(t.parts,100)||!t.parts.every(part)||!(t.runningSince===null||num(t.runningSince,0,Date.now()+60000)))fail()}
 return s;
}

export function realisticForecast(state,now=dateKey()){
 const start=state.settings.start,elapsed=daysBetween(start,now);
 if(elapsed<14)return null;
 const first=daysBetween(start,addDays(now,-28))>0?addDays(now,-28):start;
 let expected=0;for(let d=first;d<now;d=addDays(d,1))expected+=capacity(state.settings,d);
 if(expected<7)return null;
 const done=state.subjects.filter(x=>x.group==='GS').flatMap(x=>x.items).filter(x=>x.done&&x.date&&x.date>=first&&x.date<now).length;
 const ratio=Math.min(1.5,done/expected);
 if(ratio===0)return {ratio,end:null};
 let remaining=progress(state.subjects.filter(x=>x.group==='GS')).left,carry=0;
 if(!remaining)return {ratio,end:null};
 for(let i=0,d=now;i<3660;i++,d=addDays(d,1)){
  const used=d===now?state.subjects.filter(x=>x.group==='GS').flatMap(x=>x.items).filter(x=>x.done&&x.date===d).length:0;
  carry+=Math.max(0,capacity(state.settings,d)*ratio-used);
  const n=Math.floor(carry);carry-=n;remaining-=n;if(remaining<=0)return {ratio,end:d};
 }
 return {ratio,end:null};
}

export function coachingBlock({date,minute,topic}){
 const clock=m=>String(Math.floor(((m+1440)%1440)/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
 const start=minute-15,end=minute+180;
 return {date,topic,minute,startDate:addDays(date,Math.floor(start/1440)),endDate:addDays(date,Math.floor(end/1440)),
  start:clock((start+1440)%1440),end:clock(end),scheduled:clock(minute)};
}

export function validName(n){
 return typeof n==='string' && n.length<=60 && n.trim()===n && !!n &&
  !(n in Object.prototype) && !/^(all|other|others|total|personal|cat|upsc)$/i.test(n);
}
export function routineData(s,date,now=Date.now()){
 const rows=(s.blocks??[]).filter(b=>b.date===date);
 const plans=rows.filter(b=>b.plan),actual=rows.filter(b=>!b.plan);
 const sessions=s.timer?[...s.sessions,stopSegment(structuredClone(s.timer),now)]:s.sessions;
 for(const x of sessions)for(const p of x.parts??[]){
  if(p.date===date&&p.start!==undefined&&p.seconds)
   actual.push({...p,end:p.start+p.seconds,category:x.category,label:x.label,session:x.id,live:!x.id});
 }
 const order=(a,b)=>a.start-b.start;
 actual.sort(order);
 let total=0,matched=0;
 const key=b=>b.category==='Personal'?b.label.trim().toLowerCase():b.category;
 const planned=plans.sort(order).map(b=>{
  let cursor=b.start,hit=0;
  for(const a of actual){
   if(key(a)!==key(b)||a.category!==b.category)continue;
   const end=Math.min(b.end,a.end);
   hit+=Math.max(0,end-Math.max(cursor,a.start));
   cursor=Math.max(cursor,end);
  }
  total+=b.end-b.start;
  matched+=hit;
  return {...b,hit};
 });
 return {planned,actual,total,matched};
}
export function results(s,cat){
 const list=s.mocks.filter(x=>((x.exam??'CAT')==='CAT')===cat).map(x=>x.exam?x:
  {...x,exam:'CAT',section:'',score:x.quant+x.varc+x.dilr,max:null});
 const last=new Map();
 return list.sort((a,b)=>a.date.localeCompare(b.date)).map(x=>{
  const key=JSON.stringify([x.exam,x.section.toLowerCase(),!!x.max]);
  const score=x.max?100*x.score/x.max:x.score;
  const delta=last.has(key)?score-last.get(key):null;
  last.set(key,score);
  return {...x,delta};
 }).reverse();
}
