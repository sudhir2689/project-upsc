import {validName,catPlan,routineData,results,coachingBlock,DAYS,uid,dateKey,addDays,weekday,daysBetween,pretty,hms,hours,progress,makeSubject,seed,upgradeCatSyllabus,scopedTimer,capacity,forecast,realisticForecast,timerSeconds,stopSegment,dailyTotals,streaks,sumSessions,validateState} from './core.js';
const $=q=>document.querySelector(q), esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const today=()=>dateKey(), KEY='project2028.local.v1', DRAFT='project2028.cloud-draft.v1';
let state=seed(),mode='loading',rev=0,dirty=false,saving=false,locked=false,oldDraft=false,group='GS',month=today().slice(0,7),selected=today(),logFilter='All',openSubjects=new Set(),modalCallback=null,toastTimeout,forecastCache;
const pages=['Overview','UPSC','CAT','Calendar','Routine','Analytics','Study Logs','Settings'];
const path=()=>decodeURIComponent(location.hash.slice(1)||'dashboard').toLowerCase();
const pageKey=p=>p==='Overview'?'dashboard':p.toLowerCase().replaceAll(' ','-');
function toast(t){$('#toast').textContent=t;$('#toast').classList.add('show');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>$('#toast').classList.remove('show'),4800)}
function readLocal(key){try{const x=JSON.parse(localStorage.getItem(key));return x?validateState(x):null}catch{return null}}
function localSave(key=KEY){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{toast('Storage is full or unavailable. Export your data now.');return false}}
async function api(method='GET',data){const r=await fetch('/.netlify/functions/state',{method,credentials:'same-origin',headers:{'Content-Type':'application/json'},...(data?{body:JSON.stringify(data)}:{})});let x;try{x=await r.json()}catch{throw Object.assign(new Error('Cloud API unavailable'),{status:r.status})}if(!r.ok)throw Object.assign(new Error(x.error||'Cloud request failed'),{status:r.status});return x}
async function load(){
 if(['localhost','127.0.0.1','::1'].includes(location.hostname)){mode='local';state=readLocal(KEY)||seed();if(upgradeCatSyllabus(state))localSave();render();return}
 try{const x=await api();state=validateState(x.state);rev=x.revision;mode='cloud';if(x.timeEnabled){timeEnabled=true;void refreshClasses()}if(localStorage.getItem(DRAFT)){locked=true;oldDraft=true;toast('Unsynced draft found. Export it from Settings before continuing.')}if(!locked&&state.catSyllabusSeeded!==true)mutate(s=>upgradeCatSyllabus(s));else render()}
 catch(e){mode=e.status===401?'login':'unavailable';render()}
}
function storage(){
 const bar=$('#storagebar');
 if(mode==='local')bar.innerHTML='<div class="storage">Local preview · data stays in this browser <button data-action="export">Export backup</button></div>';
 else if(mode==='cloud'&&oldDraft)bar.innerHTML='<div class="storage warning">Unsynced draft found · editing paused <button data-action="draft-export">Export draft</button><button data-action="clear-draft">Resolve draft</button>'+'</div>';
 else if(mode==='cloud'&&!saving&&(locked||dirty))bar.innerHTML='<div class="storage warning">'+(locked?'Cloud conflict · changes preserved locally; export before reloading':'Unsynced changes · retry needed')+(locked?'':'<button data-action="retry">Retry</button>')+'<button data-action="export">Export</button></div>';
 else bar.innerHTML='';

}
function mutate(fn){if(!['local','cloud'].includes(mode))return;if(locked){toast('Resolve the unsynced draft in Settings before editing.');return}const previous=structuredClone(state);try{fn(state);validateState(state)}catch(e){state=previous;toast(e.message);return}forecastCache=null;if(mode==='local')localSave();else{dirty=true;localSave(DRAFT);void sync()}render()}
async function sync(){if(saving||!dirty||locked||mode!=='cloud')return;saving=true;storage();const snap=structuredClone(state);dirty=false;try{const x=await api('PUT',{state:snap,revision:rev});rev=x.revision;if(!dirty)localStorage.removeItem(DRAFT)}catch(e){dirty=true;if(e.status===409){locked=true;toast('Another device changed the workspace. Export your changes before reloading.')}else toast('Cloud save failed. Draft kept on this device. Retry when connected.')}finally{saving=false;storage();if(dirty&&!locked&&JSON.stringify(snap)!==JSON.stringify(state))void sync()}}
window.addEventListener('beforeunload',e=>{if(mode==='cloud'&&(dirty||saving)){e.preventDefault();e.returnValue=''}});window.addEventListener('online',()=>void sync());
const gs=()=>state.subjects.filter(x=>x.group==='GS');
function fc(){const d=today();if(!forecastCache||forecastCache.day!==d)forecastCache={day:d,value:forecast(state,d)};return forecastCache.value}
function pct(n){return n.toFixed(1)+'%'}
const bar=n=>'<div class="progressbar"><span style="width:'+Math.min(100,Math.max(0,n))+'%"></span></div>';
const metric=(label,value,sub)=>'<div class="panel metric"><div class="muted small">'+esc(label)+'</div><div class="value">'+esc(value)+'</div><div class="muted small">'+esc(sub)+'</div></div>';
const btn=(label,action,id='',cls='outline')=>'<button class="'+cls+'" data-action="'+action+'" data-id="'+esc(id)+'">'+esc(label)+'</button>';
function head(title,sub,actions=''){return '<div class="pagehead"><div><h1>'+esc(title)+'</h1><p class="sub">'+esc(sub)+'</p></div><div class="actions">'+actions+'</div></div>'}
function panel(title,body,actions=''){return '<section class="panel"><div class="row sectiontitle"><h2>'+esc(title)+'</h2><div class="actions">'+actions+'</div></div>'+body+'</section>'}
function empty(t){return '<div class="empty">'+esc(t)+'</div>'}
function field(label,name,value='',type='text',extra=''){return '<div class="field"><label for="f-'+name+'">'+esc(label)+'</label><input id="f-'+name+'" name="'+name+'" type="'+type+'" value="'+esc(value)+'" '+extra+'></div>'}
function select(label,name,options,value){return '<div class="field"><label for="f-'+name+'">'+esc(label)+'</label><select id="f-'+name+'" name="'+name+'">'+options.map(x=>'<option '+(x===value?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></div>'}
function modal(title,html,callback,submit='Save'){modalCallback=callback;$('#modaltitle').textContent=title;$('#modalbody').innerHTML=html+'<div id="modal-error" role="alert"></div>';$('#modalsubmit').textContent=submit;$('#modal').showModal()}
$('#modalform').addEventListener('submit',e=>{e.preventDefault();const data=Object.fromEntries(new FormData(e.target));try{if(modalCallback?.(data)!==false)$('#modal').close()}catch(err){$('#modal-error').textContent=err.message}});
function toggleProfile(open){
 $('#profile-actions').hidden=!open;
 $('#account').setAttribute('aria-expanded',String(open));
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&!$('#profile-actions').hidden){toggleProfile(false);$('#account').focus()}
});
document.addEventListener('focusin',e=>{
 if(!e.target.closest('.profile'))toggleProfile(false);
});
function render(){
 const workspace=mode==='local'||mode==='cloud';
 $('#account').hidden=!workspace&&mode!=='unavailable';
 $('#profile-actions').innerHTML=(workspace?'<button data-page="settings">Settings</button>':'')+
  (mode==='cloud'||mode==='unavailable'?btn('Log out','logout'):'');
 document.title='Project 2028 · '+(pages.find(p=>pageKey(p)===path())||'Overview');
 $('#nav').innerHTML=pages.filter(p=>p!=='Overview'&&p!=='Settings').map(p=>'<button data-page="'+pageKey(p)+'" class="'+(pageKey(p)===path()?'active':'')+'">'+p+'</button>').join('');
 storage();
 if(!['local','cloud'].includes(mode)){
  $('#app').innerHTML='<section class="panel" style="max-width:480px;margin:50px auto"><p class="eyebrow">Project 2028</p><h1>'+ (mode==='login'?'Your private workspace':mode==='loading'?'Loading workspace':'Cloud unavailable')+'</h1><p class="muted">'+(mode==='login'?'Enter your private access password to retrieve your study data.':mode==='loading'?'Connecting to storage.':'We couldn’t load your workspace. Retry the connection or open your profile to log out.')+'</p><div class="spacer"></div>'+(mode==='login'?'<form id="loginform">'+field('Access password','password','','password','required autocomplete="current-password"')+'<button class="primary" type="submit">Sign in</button></form>':btn('Retry','reload'))+'</section>';return
 }
 const s=streaks(state);$('#streak').textContent='◇ '+s.current+' day streak';
 const fns={dashboard,upsc,cat,calendar,routine,analytics,'study-logs':logs,settings};
 $('#app').innerHTML=(fns[path()]||dashboard)();updateTimer();mountActivity();
}
function weeklyChart(count=7){
 const totals=dailyTotals(state),days=Array.from({length:count},(_,i)=>addDays(today(),i-count+1));
 const max=Math.max(3600,...days.map(d=>totals[d]?.total||0));
 const series=tracked().map((name,i)=>({name,color:['#96db72','#429a63'][i]??'hsl('+Math.round(i*137.5)+' 58% 64%)'}));
 const columns=days.map(d=>{
  const v=totals[d]||{};
  const segments=series.map(({name,color})=>'<span title="'+esc(name+' · '+hms(v[name]))+'" style="background:'+color+';height:'+(v[name]||0)/max*100+'%"></span>').join('');
  return '<div class="chartcol"><small>'+hours(v.total||0)+'</small><div class="charttrack" title="'+esc(pretty(d)+' · '+hms(v.total))+'">'+segments+'</div><small>'+DAYS[weekday(d)]+'</small></div>';
 });
 return '<div class="chart">'+columns.join('')+'</div><div class="legend">'+series.map(({name,color})=>'<span><i style="background:'+color+'"></i>'+esc(name)+'</span>').join('')+'</div>';
}
function subjectBars(subjects){return subjects.map(s=>{const p=progress([s]);return '<div class="subjectrow"><span class="subjectname">'+esc(s.name)+'</span>'+bar(p.pct)+'<span class="number">'+p.done+'/'+p.total+'</span></div>'}).join('')||empty('No subjects yet.')}
function recentSessions(category){
 const items=state.sessions.filter(x=>x.category===category).reverse().slice(0,3);
 if(!items.length)return '';
 return '<div class="spacer"></div><div class="row"><strong>Recently added</strong>'+btn('View all','category-logs',category)+'</div>'+
  items.map(x=>'<div class="row recent-session"><div>'+esc(x.label)+'<div class="muted small">'+pretty(x.date)+' · '+hms(x.seconds)+'</div></div>'+btn('Delete','session-delete',x.id)+'</div>').join('');
}
function startTimer(category,label){
 mutate(s=>{
  if(s.timer)throw new Error('Finish the active session first.');
  s.timer={category,label:titleRequired(label),parts:[],runningSince:Date.now()};
 });
}
function timerPanel(category=''){
 const t=scopedTimer(state.timer,category), blocked=Boolean(state.timer&&!t);
 const title=category?category+' timer':'Overall study timer';
 const totals=dailyTotals(state)[today()]||{total:0,UPSC:0,CAT:0,Other:0};
 const total=category?totals[category]:totals.total;
 const description=blocked?'A different study session is active. Finish it in Overview first.':t?esc(t.category+' · '+t.label):category?'Start a '+category+' study session.':'Start a session for any discipline.';
 const controls=blocked?btn('Open Overview','go-dashboard','', 'primary'):t?(t.runningSince?btn('Pause','pause',category):btn('Resume','resume',category,'primary'))+btn('Finish & log','finish',category,'primary')+btn('Discard','discard',category):btn('Start session','timer-open',category,'primary');
 return panel(title,'<p class="muted small">'+description+'</p><div class="timerface" data-timer="'+esc(category)+'" aria-label="Current session duration">'+hms(timerSeconds(t))+'</div><div class="timeractions">'+controls+'</div><div class="spacer"></div><div class="row"><div><div class="muted small">Logged today</div><strong class="timer-total">'+hms(total)+'</strong></div><div>'+btn('Add time manually','manual-category',category)+'</div></div>'+(!category?'<p class="muted small" style="margin-top:10px">'+tracked().map(c=>esc(c)+' '+hms(totals[c])).join(' · ')+'</p>':recentSessions(category)));
}
function dashboard(){
 const p=progress(gs()),c=progress(state.subjects.filter(x=>x.group==='CAT'));
 return head('Your study workspace','CAT 2027 • UPSC CSE 2028 · Sociology optional')+'<div class="grid metrics">'+metric('UPSC completion',pct(p.pct),p.done+' / '+p.total+' GS lectures')+metric('CAT completion',pct(c.pct),c.done+' / '+c.total+' lectures')+metric('UPSC remaining lectures',p.left,'General Studies')+metric('CAT remaining lectures',c.left,'Quant · LRDI · VARC')+'</div><div class="overview-timer">'+timerPanel()+'</div>';
}
function upscTargets(){
 const f=fc(),real=realisticForecast(state),target=state.settings.target,diff=f.end?daysBetween(target,f.end):null;
 return panel('UPSC target','<div class="muted small">GS syllabus deadline</div><div class="bigforecast">'+pretty(target)+'</div><div class="muted small">Projected completion</div><div class="bigforecast">'+(f.complete?'Complete':f.end?pretty(f.end):'Unscheduled')+'</div><p class="note">'+(diff===null?'Configure your lecture schedule for a projection.':diff===0?'On target':Math.abs(diff)+' days '+(diff>0?'behind':'ahead')+' of target')+'</p><div class="spacer"></div><div class="muted small">UPSC exam date</div><strong>'+(state.settings.upscDate?pretty(state.settings.upscDate):'Not set')+'</strong><div class="spacer"></div><div class="muted small">Actual-pace estimate</div><strong>'+(real?real.end?pretty(real.end):'Not enough progress':'Gathering data')+'</strong><p class="note">'+(real?'Recent completion pace: '+Math.round(real.ratio*100)+'% of scheduled lectures. Estimate, not a guarantee.':'Based on your actual completion history after at least 14 days and seven planned lectures.')+'</p>',btn('Edit target','upsc-target'));
}
function todayUpscPlan(){
 const plan=fc().plan.filter(x=>x.date===today());
 return panel('Today’s lecture plan',plan.length?'<div class="today-plan">'+plan.map(x=>'<div class="listitem"><div class="grow"><b>'+esc(state.subjects.find(s=>s.id===x.subject)?.name)+'</b><div class="small muted">'+esc(x.item.title)+'</div></div>'+btn('Done','lecture-done',x.item.id)+'</div>').join('')+'</div>':empty('No pending lectures scheduled today.'));
}
function catTargets(){
 return panel('CAT target','<div class="muted small">Percentile goal</div><div class="bigforecast">'+state.settings.percentile+' percentile</div><div class="muted small">Personal score goal</div><div class="bigforecast">'+state.settings.score+' marks</div><div class="muted small">CAT exam date</div><strong>'+(state.settings.catDate?pretty(state.settings.catDate):'Not set')+'</strong>',btn('Edit target','cat-target'));
}
function subjectCard(s,catEnds={}){const p=progress([s]);const finish=s.group==='GS'?fc().ends[s.id]:catEnds[s.id];return '<details class="panel subject-card" data-subject="'+s.id+'" '+(openSubjects.has(s.id)?'open':'')+'><summary><div class="row"><div class="subjecttop"><h3>'+esc(s.name)+'</h3><div class="small muted">'+p.done+' / '+p.total+' '+(s.group==='Optional'?'items':'lectures')+' · '+(p.total?(p.left? p.left+' remaining':'Completed'):'Not configured')+(finish?' · '+pretty(finish):'')+'</div></div><span class="pill">'+pct(p.pct)+'</span><span class="muted">⌄</span></div>'+bar(p.pct)+'</summary><div class="details"><div class="actions">'+btn('Add items','lecture-add',s.id,'primary')+btn('Rename','subject-edit',s.id)+btn('Move up','subject-up',s.id)+btn('Move down','subject-down',s.id)+btn('Delete subject','subject-delete',s.id)+'</div><div class="spacer"></div><div class="items">'+(s.items.length?s.items.map(l=>'<div class="listitem"><input type="checkbox" data-change="lecture" data-id="'+l.id+'" '+(l.done?'checked':'')+' aria-label="Complete lecture"><div class="grow '+(l.done?'done':'')+'">'+esc(l.title)+(l.date?'<span class="small muted"> · '+pretty(l.date)+'</span>':'')+'</div>'+btn('Edit','lecture-edit',l.id)+btn('×','lecture-delete',l.id)+'</div>').join(''):empty('Add your lectures, chapters or topics.'))+'</div></div></details>'}
function upsc(){const p=progress(gs()),o=progress(state.subjects.filter(s=>s.group==='Optional')),f=fc();
 return head('UPSC preparation','CSE 2028 · track GS and Sociology separately',btn('+ Subject','subject-new',group,'primary'))+'<div class="grid metrics">'+metric('GS completion',pct(p.pct),p.done+' completed')+metric('Remaining GS lectures',p.left,(p.left*state.settings.minutes/60)+' hours')+metric('Projected GS finish',f.complete?'Complete':f.end?pretty(f.end):'Unscheduled','Target '+pretty(state.settings.target))+metric('Sociology',o.total?pct(o.pct):'Not set',o.total?o.done+' / '+o.total+' items':'Add your optional course')+'</div><div class="grid columns"><div><div class="group-tabs"><button data-action="group" data-id="GS" class="'+(group==='GS'?'active':'')+'">General Studies</button><button data-action="group" data-id="Optional" class="'+(group==='Optional'?'active':'')+'">Sociology optional</button></div>'+state.subjects.filter(s=>s.group===group).map(s=>subjectCard(s)).join('')+'</div><div class="grid">'+timerPanel('UPSC')+upscTargets()+todayUpscPlan()+testPanel(false)+'</div></div>';
}
let timeEnabled=false,timeLoading=false,timeError=false,classes=[];
async function refreshClasses(){
 if(!timeEnabled||timeLoading)return;
 timeLoading=true;
 try{
  const data=await api('POST',{action:'time-list'});
  classes=data.classes.map(coachingBlock).sort((a,b)=>a.date.localeCompare(b.date)||a.minute-b.minute);
  timeError=false;
 }catch{timeError=true}
 finally{
  timeLoading=false;
  if(mode==='cloud'&&['calendar','cat'].includes(path()))render();
 }
}
function classesOn(day){return classes.filter(c=>c.startDate<=day&&day<=c.endDate)}
function timePanel(day){
 if(!timeEnabled)return '';
 const rows=day?classesOn(day):classes.filter(c=>c.endDate>=today()).slice(0,8);
 const label=(d,t)=>d===day?t:pretty(d)+' '+t;
 const content=rows.map(c=>'<div class="listitem"><div class="grow"><strong>'+esc(c.topic)+'</strong><div>'+label(c.startDate,c.start)+' – '+label(c.endDate,c.end)+'</div><div class="muted small">Class starts at '+c.scheduled+' IST</div></div></div>').join('');
 return panel(day?'TIME coaching · IST':'Upcoming TIME classes · IST',
  (timeError?'<p role="alert">Refresh failed. Check the TIME connection. Times shown may be outdated.</p>':'')+
  (content||(timeLoading?'Loading schedule…':timeError?'':day?'No imported class for this date.':'No upcoming classes imported.')),
  btn('Refresh','time-refresh'));
}
function cat(){const list=state.subjects.filter(s=>s.group==='CAT'),p=progress(list),c=catPlan(state),f=forecast(state,today(),'CAT');return head('CAT preparation',timeEnabled&&classes.length?'CAT 2027 · TIME schedule in Calendar':'CAT 2027 · TIME coaching, weekdays '+(state.settings.coachingStart||'17:00')+'–'+(state.settings.coachingEnd||'20:00')+' (editable)',btn('+ Subject','subject-new','CAT','primary')+btn('Edit schedule','cat-plan')+btn('+ Mock result','mock-new'))+'<div class="grid metrics">'+metric('CAT completion',pct(p.pct),p.done+' / '+p.total+' lectures')+metric('Remaining CAT lectures',p.left,hours(p.left*c.minutes*60)+' remaining')+metric('CAT study time',hms(sumSessions(state,'CAT')),'Logged sessions')+metric('Projected CAT finish',forecastLabel(f),c.minutes+' min per lecture')+'</div><div class="grid columns"><div>'+list.map(s=>subjectCard(s,f.ends)).join('')+'</div><div class="grid">'+timePanel()+timerPanel('CAT')+catTargets()+testPanel(true)+'</div></div>'}
let heatObserver;
function heatmap(){
 return '<div class="activity"></div><div class="legend heat-key">Less '+[0,1,2,3,4,5].map(l=>'<i class="level'+l+'"></i>').join('')+' More</div>';
}
function mountActivity(){
 heatObserver?.disconnect();
 if(typeof ResizeObserver==='undefined')return;
 const box=document.querySelector('.activity');
 if(!box)return;
 const totals=dailyTotals(state),year=month.slice(0,4),start=year+'-01-01',end=year+'-12-31';
 const first=addDays(start,-weekday(start)),weeks=Math.floor(daysBetween(first,end)/7)+1;
 const selectedWeek=Math.floor(daysBetween(first,selected)/7);
 let anchor=selectedWeek,count=0,offset=0;
 function draw(){
  offset=Math.max(0,Math.min(weeks-count,anchor-Math.floor(count/2)));
  const from=addDays(first,offset*7),to=addDays(from,count*7-1);
  const arrow=(step,label,disabled)=>'<button class="outline" data-step="'+step+'" aria-label="'+label+'" '+(disabled?'disabled':'')+'>'+(step<0?'‹':'›')+'</button>';
  let labels='',cells='',last=-4;
  for(let i=0;i<count*7;i++){
   const d=addDays(from,i),col=Math.floor(i/7);
   if(d<start||d>end){cells+='<span></span>';continue}
   if(d.endsWith('-01')&&col-last>=3&&col<count-1){
    labels+='<span style="grid-column:'+(col+1)+' / span 2">'+pretty(d).split(' ')[1].slice(0,3)+'</span>';
    last=col;
   }
   const seconds=totals[d]?.total||0,level=Math.min(5,Math.ceil(seconds/7200));
   const label=pretty(d)+' · '+hms(seconds);
   cells+='<button class="heatcell level'+level+'" data-action="heat-date" data-id="'+d+'" title="'+label+'" aria-label="'+label+'" '+(d===selected?'aria-pressed="true"':'')+'></button>';
  }
  box.style.setProperty('--weeks',count);
  box.innerHTML='<div class="row heat-range">'+arrow(-1,'Earlier weeks',offset===0)+'<span aria-live="polite">'+pretty(from<start?start:from)+' – '+pretty(to>end?end:to)+'</span>'+arrow(1,'Later weeks',offset+count===weeks)+'</div><div class="heat-months">'+labels+'</div><div class="heat">'+cells+'</div>';
 }
 box.addEventListener('click',e=>{
  const step=Number(e.target.dataset.step);
  if(!step)return;
  anchor=offset+step*count+Math.floor(count/2);
  draw();
  (box.querySelector('button[data-step="'+step+'"]:enabled')||box.querySelector('button[data-step]:enabled'))?.focus({preventScroll:true});
 });
 heatObserver=new ResizeObserver(([entry])=>{
  const width=entry.contentRect.width;
  // Roomier touch targets on phones, denser weeks on larger screens.
  const pitch=Math.max(21,82-width/10);
  const next=Math.min(weeks,Math.max(4,Math.floor(width/pitch)));
  if(count!==next){
   if(count===weeks)anchor=selectedWeek;
   count=next;draw();
  }
 });
 heatObserver.observe(box);
}
function calendar(){const totals=dailyTotals(state),first=month+'-01',offset=weekday(first),count=new Date(Number(month.slice(0,4)),Number(month.slice(5)),0).getDate(),s=streaks(state),d=totals[selected]||{total:0,UPSC:0,CAT:0};const items=state.sessions.filter(x=>x.parts?x.parts.some(p=>p.date===selected):x.date===selected);return head('Study calendar','Daily study time, consistency and completed activities',btn('Log time','manual',selected,'primary'))+'<div class="grid metrics">'+metric('Current streak',s.current+' days','Minimum '+state.settings.streakMinutes+' minutes/day')+metric('Longest streak',s.longest+' days','Across logged history')+metric('Active days',Object.values(totals).filter(x=>x.total>0).length,'All logged study days')+metric('Selected date',hms(d.total),pretty(selected))+'</div><div class="grid columns">'+panel(new Date(first+'T12:00:00Z').toLocaleDateString('en-GB',{month:'long',year:'numeric'}),'<div class="calendar">'+DAYS.map(x=>'<div class="daylabel">'+x+'</div>').join('')+Array.from({length:offset},()=>'<div class="day blank"></div>').join('')+Array.from({length:count},(_,i)=>{const key=month+'-'+String(i+1).padStart(2,'0'),sec=totals[key]?.total||0;return '<button data-action="select-date" data-id="'+key+'" class="day '+(key===today()?'today ':'')+(key===selected?'selected ':'')+(sec?'level'+Math.min(5,Math.ceil(sec/7200)):'')+'"><span class="daydate">'+(i+1)+(classesOn(key).length?'<span title="TIME coaching" aria-label="TIME coaching"> •</span>':'')+'</span><span class="daytime">'+(sec?hours(sec):'—')+'</span></button>'}).join('')+'</div>',btn('‹','prev-month')+btn('Today','today-month')+btn('›','next-month'))+'<div>'+timePanel(selected)+panel(pretty(selected),'<div class="bigforecast">'+hms(d.total)+'</div><p class="muted">UPSC '+hms(d.UPSC)+' · CAT '+hms(d.CAT)+'</p><div class="spacer"></div>'+bar(d.total/(state.settings.dailyHours*3600)*100)+'<div class="small muted">'+Math.round(d.total/(state.settings.dailyHours*3600)*100)+'% of '+state.settings.dailyHours+'h daily goal</div><div class="spacer"></div>'+ (items.length?items.map(x=>'<div class="listitem"><div class="grow">'+esc(x.label)+'<div class="muted small">'+esc(x.category)+'</div></div><b>'+hms(x.parts?x.parts.filter(p=>p.date===selected).reduce((a,p)=>a+p.seconds,0):x.seconds)+'</b></div>').join(''):empty('No recorded study on this date.'))+'<div class="spacer"></div>'+btn('View routine','calendar-routine'),btn('Log time','manual',selected))+'</div></div><div class="spacer"></div>'+panel('Yearly activity · '+month.slice(0,4),heatmap())}
function logs(){const items=state.sessions.filter(s=>logFilter==='All'||s.category===logFilter).sort((a,b)=>b.date.localeCompare(a.date));return head('Study logs','Actual study sessions, recorded to the second.',btn('+ Manual log','manual','','primary')+btn('+ Discipline','discipline')+btn('Export CSV','csv'))+'<div class="grid metrics">'+metric('All study',hms(sumSessions(state)),'Lifetime')+tracked().map(c=>metric(c,hms(sumSessions(state,c)),'Lifetime')).join('')+'</div><div class="group-tabs">'+['All',...tracked()].map(x=>btn(x,'log-filter',x,logFilter===x?'active':'')).join('')+'</div>'+panel('Recorded sessions',items.length?'<div class="tablewrap"><table><thead><tr><th>Date</th><th>Category</th><th>Activity</th><th>Duration</th><th>Actions</th></tr></thead><tbody>'+items.map(x=>'<tr><td>'+pretty(x.date)+'</td><td>'+esc(x.category)+'</td><td>'+esc(x.label)+'</td><td>'+hms(x.seconds)+'</td><td>'+btn('Edit','session-edit',x.id)+btn('Delete','session-delete',x.id)+'</td></tr>').join('')+'</tbody></table></div>':empty('No study sessions yet. Start a timer or log time manually.'))}
function analytics(){const t=dailyTotals(state),active=Object.values(t).filter(x=>x.total>0),total=sumSessions(state),s=streaks(state),p=progress(gs()),f=fc();return head('Analytics','Actual effort and syllabus coverage, calculated from your records.')+'<div class="grid metrics">'+metric('Lifetime study',hms(total),'All categories')+metric('Avg. active day',hms(active.length?total/active.length:0),'Excludes inactive days')+metric('Longest streak',s.longest+' days','Actual recorded time')+metric('GS pace',p.left+' left',f.end?pretty(f.end):'No projected date')+'</div><div class="grid columns">'+panel('Last 14 days',weeklyChart(14))+panel('Study time by category',tracked().map(c=>'<div class="subjectrow"><span>'+esc(c)+'</span>'+bar(total?sumSessions(state,c)/total*100:0)+'<span class="number">'+hms(sumSessions(state,c))+'</span></div>').join(''),btn('+ Discipline','discipline'))+'</div><div class="spacer"></div>'+panel('Subject completion',subjectBars(state.subjects))+'<div class="spacer"></div>'+panel('Annual study activity',heatmap())}
function slotInputs(values,prefix='s'){return '<div class="slotgrid">'+DAYS.map((d,i)=>field(d,prefix+i,values[i],'number','min="0" max="10" required')).join('')+'</div>'}
function forecastLabel(f){return f.complete?'Complete':f.end?pretty(f.end):'No available slots'}
function applyWeekly(s,slots){
 s.settings.base=slots;
 s.settings.weeklyFrom=today();
}
document.addEventListener('input',e=>{
 const form=e.target.form;
 if(form?.id!=='baseform')return;
 const result=$('#gsforecast');
 if(!form.checkValidity()){result.textContent='Enter 0–10 lectures for each day';return}
 const data=new FormData(form),copy=structuredClone(state);
 applyWeekly(copy,DAYS.map((_,i)=>Number(data.get('s'+i))));
 result.textContent=forecastLabel(forecast(copy))+' (unsaved)';
});
function settings(){const q=state.settings,f=fc();return head('Planning & settings','Change your schedule and the forecast will recalculate immediately.',btn('Export backup','export')+btn('Restore backup','import'))+'<div class="grid columns"><div class="grid">'+panel('Weekly lecture capacity','<p class="muted small">Saving applies this weekly pattern from today onward and pauses date ranges. Single-day overrides still apply. Every day supports 0–10 lectures. At 150 minutes each, 10 lectures would require 25 hours; set realistic targets. Forecasts use lecture counts, not a hard daily hour cap.</p><div class="spacer"></div><form id="baseform">'+slotInputs(q.base)+'<button class="primary" type="submit">Save weekly schedule</button></form>')+panel('Current GS forecast','<div id="gsforecast" class="bigforecast" aria-live="polite">'+forecastLabel(f)+'</div><p class="note">Based on remaining lectures, calendar capacity, completed lectures today and date overrides. This is a planned forecast, not a guarantee.</p><div class="spacer"></div>'+btn('Preview alternate schedule','whatif'))+panel('Date-range schedules','<p class="muted small">'+(q.weeklyFrom?'Date ranges paused. '+btn('Use date ranges','resume-phases'):'The last matching date range takes priority over weekly capacity.')+'</p>'+q.phases.map(p=>'<div class="schedule-row"><div class="row"><div><b>'+pretty(p.start)+' — '+pretty(p.end)+'</b><p class="small muted">'+p.slots.reduce((a,b)=>a+b,0)+' lectures/week · '+DAYS.map((d,i)=>d+' '+p.slots[i]).join(' · ')+'</p></div><div class="actions">'+btn('Edit','phase-edit',p.id)+btn('×','phase-delete',p.id)+'</div></div></div>').join(''),btn('+ Phase','phase-new'))+panel('Single-day overrides',q.overrides.length?q.overrides.map(x=>'<div class="listitem"><div class="grow">'+pretty(x.date)+' · '+x.slots+' lectures</div>'+btn('Remove','override-delete',x.date)+'</div>').join(''):empty('No holidays or individual overrides.'),btn('+ Override','override-new'))+'</div><div class="grid">'+panel('Exam & study targets','<form id="settingsform">'+field('Planning start','start',q.start,'date','required')+field('GS target deadline','target',q.target,'date','required')+field('Lecture minutes','minutes',q.minutes,'number','min="1" max="1440" required')+field('CAT date (optional)','catDate',q.catDate,'date')+field('UPSC date (optional)','upscDate',q.upscDate,'date')+field('CAT percentile target','percentile',q.percentile,'number','min="0" max="100" step=".01" required')+field('CAT score target','score',q.score,'number','min="0" max="1000" required')+field('Streak minimum minutes','streakMinutes',q.streakMinutes,'number','min="1" max="1440" required')+field('Daily study-hour target','dailyHours',q.dailyHours,'number','min="1" max="24" required')+field('Wake time','wake',q.wake||'07:30','time','required')+field('Sleep time','sleep',q.sleep||'00:00','time','required')+field('TIME coaching starts','coachingStart',q.coachingStart||'17:00','time','required')+field('TIME coaching ends','coachingEnd',q.coachingEnd||'20:00','time','required')+'<button class="primary" type="submit">Save settings</button></form>')+panel('Data & storage','<p class="note">'+(mode==='local'?'Local browser storage only. Export JSON before clearing browser data or moving to the cloud.':'Your workspace is stored in MongoDB via a password-protected Netlify function. Export backups periodically.')+'</p><div class="spacer"></div><div class="actions">'+btn('Export JSON','export')+btn('Restore JSON','import')+btn('CSV logs','csv')+(mode==='cloud'?btn('Export unsynced draft','draft-export'):'')+'</div>')+'</div></div>'}
function findLecture(id){for(const s of state.subjects){const l=s.items.find(x=>x.id===id);if(l)return {s,l}}return {}}
const subject=id=>state.subjects.find(s=>s.id===id);
const titleRequired=x=>{const t=x.trim();if(!t)throw new Error('Please enter a name.');return t}
function markLecture(id,done){mutate(()=>{const {l}=findLecture(id);if(l){l.done=done;l.date=done?today():null}})}
function routineSlots(d){const a=DAYS.map((_,i)=>Number(d['s'+i]));if(a.some(n=>n*state.settings.minutes/60>state.settings.dailyHours))toast('Some lecture targets exceed your daily study-hour goal. Forecast assumes these slots are achievable.');return a}
function sessionDialog(x,date,category=''){let n=x?.seconds||0;modal(x?'Edit study log':'Manually log '+(category||'study'),(category?'<input type="hidden" name="category" value="'+esc(category)+'">':select('Category','category',categories(),x?.category||'UPSC'))+field('Activity','label',x?.label||'Study','text','required maxlength="300"')+field('Study date','date',x?.date||date||today(),'date','required max="'+today()+'"')+'<div class="formgrid">'+field('Hours','h',Math.floor(n/3600),'number','min="0" max="168" required')+field('Minutes','m',Math.floor(n/60)%60,'number','min="0" max="59" required')+field('Seconds','s',n%60,'number','min="0" max="59" required')+'</div><p class="note">Record only time not already included in another session. Changing the date or duration of a timed session replaces its date allocation with this manual entry.</p>',d=>{const seconds=Number(d.h)*3600+Number(d.m)*60+Number(d.s);if(seconds<=0||seconds>604800)throw new Error('Enter a positive duration of at most 168 hours.');mutate(s=>{const y={id:x?.id||uid(),category:category||d.category,label:titleRequired(d.label),date:d.date,seconds};if(x?.parts&&x.date===d.date&&seconds===n)y.parts=x.parts;if(x)s.sessions=s.sessions.map(a=>a.id===x.id?y:a);else s.sessions.push(y)})})}
function phaseDialog(p){modal(p?'Edit date range':'Add date range',field('Start','start',p?.start||today(),'date','required')+field('End','end',p?.end||today(),'date','required')+slotInputs(p?.slots||state.settings.base),d=>{if(d.end<d.start)throw new Error('End date must follow start date.');mutate(s=>{const a={id:p?.id||uid(),start:d.start,end:d.end,slots:routineSlots(d)};if(p)s.settings.phases=s.settings.phases.map(x=>x.id===p.id?a:x);else s.settings.phases.push(a)})})}
const categories=()=>['UPSC','CAT',...(state.disciplines??[])];
const tracked=()=>categories().concat(state.sessions.some(x=>x.category==='Other')?['Other']:[]);
function addDiscipline(){
 modal('Add discipline',field('Name','name','','text','required maxlength="60" placeholder="Newspaper reading"'),d=>{
  const n=titleRequired(d.name);
  if(!validName(n)||categories().some(x=>x.toLowerCase()===n.toLowerCase()))throw new Error('Choose a unique discipline name.');
  mutate(s=>(s.disciplines??=[]).push(n));
 });
}
function editCatPlan(){
 const c=catPlan(state);
 modal('CAT lecture schedule',field('Start date','start',c.start,'date','required')+
  field('Minutes per lecture','minutes',c.minutes,'number','min="1" max="1440" required')+
  '<p>Maximum lectures per day · 0 for a day off</p>'+slotInputs(c.base),d=>{
   const base=DAYS.map((_,i)=>+d['s'+i]);
   if(base.some(n=>n*d.minutes>1440))throw new Error('Daily lectures exceed 24 hours.');
   mutate(s=>s.catPlan={start:d.start,minutes:+d.minutes,base});
  });
}
function testPanel(cat){
 const list=results(state,cat);
 const rows=list.map(x=>{
  const change=x.delta===null?'First result':(x.delta>0?'+':'')+Number(x.delta.toFixed(2))+(x.max?' percentage points':' marks');
  const detail=x.max?'/'+x.max+' · '+pct(100*x.score/x.max):' marks · '+x.percentile+'%ile · Q '+x.quant+' / VARC '+x.varc+' / DILR '+x.dilr;
  return '<div class="listitem"><div class="grow"><strong>'+esc(x.exam+' · '+(x.section||'Full mock'))+'</strong><div>'+esc(x.name)+' · '+pretty(x.date)+'</div><div>'+Number(x.score.toFixed(2))+detail+'</div><div class="small muted">'+change+'</div></div>'+btn('Edit','mock-edit',x.id)+btn('Delete','mock-delete',x.id)+'</div>';
 }).join('');
 return panel('Test results','<p class="small muted">Change from the previous test in the same exam and section.</p>'+(rows||empty('No results yet.')),
  btn('+ Mock',cat?'mock-new':'upsc-test')+btn('+ Sectional','sectional',cat?'CAT':'UPSC'));
}
function scoreDialog(cat,sectional,x){
 modal((x?'Edit ':'Record ')+(sectional?'sectional test':'mock test'),
  (cat?'':select('UPSC exam','exam',['Prelims','Mains'],x?.exam))+
  (sectional?(cat?select('Section','section',['Quant','VARC','DILR'],x?.section):field('Section or paper','section',x?.section,'text','required maxlength="100" placeholder="GS II"')):'')+
  field('Test name','name',x?.name,'text','required maxlength="200"')+
  field('Date','date',x?.date??today(),'date','required max="'+today()+'"')+
  field('Marks earned','score',x?.score,'number','required step="any"')+
  field('Maximum marks','max',x?.max,'number','required min="0.01" step="any"'),d=>{
   if(+d.score>+d.max)throw new Error('Score exceeds maximum marks.');
   const row={id:x?.id??uid(),exam:cat?'CAT':d.exam,section:sectional?titleRequired(d.section):'',name:titleRequired(d.name),date:d.date,score:+d.score,max:+d.max};
   mutate(s=>{if(x)Object.assign(x,row);else s.mocks.push(row)});
  });
}
let routineDay=today();
function routine(){
 return head('Daily routine','India time · Personal activities stay separate from study totals.',
  btn('‹','routine-day','-1')+btn(pretty(routineDay),'routine-date')+btn('›','routine-day','1')+btn('Today','routine-day','0'))+
  '<div id="routine-body">'+routineBody()+'</div>';
}
function routineBody(){
 const {planned,actual,total,matched}=routineData(state,routineDay);
 const row=b=>{
  const detail=b.category==='Personal'?b.label:b.category+' · '+b.label;
  const actions=b.live?'Active timer':b.session?btn('Edit log','routine-log',b.session)+btn('Delete','session-delete',b.session):btn('Edit','block-edit',b.id)+btn('Delete','block-delete',b.id);
  return '<div class="listitem"><div class="grow"><strong>'+esc(detail)+'</strong><div>'+hms(b.start)+' – '+hms(b.end)+'</div><div class="small muted">'+hms(b.end-b.start)+(b.plan?' · '+pct(100*b.hit/(b.end-b.start))+' matched':'')+'</div></div>'+actions+'</div>';
 };
 return panel('Routine accuracy','<div class="bigforecast">'+(total?pct(100*matched/total):'No plan yet')+'</div>'+bar(total?100*matched/total:0)+
  '<p>'+hms(matched)+' of '+hms(total)+' planned time matched</p><p class="small muted">Study matches by discipline, personal activities by name. Only overlapping time counts. Logs without clock times are excluded.</p>',btn('+ Discipline','discipline'))+
  '<div class="spacer"></div><div class="grid columns">'+
  panel('Planned',planned.map(row).join('')||empty('Add a time block or copy a previous day.'),btn('Copy day','copy-day')+btn('+ Plan','block','plan','primary'))+
  panel('Actual',actual.map(row).join('')||empty('Start a timer or enter what you did.'),btn('+ Actual','block','actual','primary'))+'</div>';
}
function blockDialog(plan,x){
 const seconds=t=>t.split(':').reduce((n,v,i)=>n+Number(v)*[3600,60,1][i],0);
 modal(plan?'Planned activity':'Actual activity',
  select('Discipline or personal time','category',[...categories(),'Personal'],x?.category)+
  field('Activity','label',x?.label,'text','required maxlength="300"')+
  field('From','start',hms(x?.start??28800),'time','required step="1"')+
  field('Until (00:00 for end of day)','end',hms((x?.end??32400)%86400),'time','required step="1"')+
  (plan?'':'<p class="note">Study entries also appear in Study Logs. Personal entries only appear here.</p>'),d=>{
   const start=seconds(d.start),end=seconds(d.end)||86400,date=routineDay,label=titleRequired(d.label);
   if(end<=start)throw new Error('Choose a later end time. Split overnight entries at midnight.');
   const data=routineData(state,date);
   if((plan?data.planned:data.actual).some(b=>(!x||(b.id??b.session)!==x.id)&&b.start<end&&start<b.end))throw new Error('This overlaps another activity.');
   if(!plan&&Date.parse(date+'T00:00:00+05:30')+end*1000>Date.now())throw new Error('Enter actual time after the activity ends.');
   mutate(s=>{
    if(x?.session)s.sessions=s.sessions.filter(b=>b.id!==x.id);
    else if(x)s.blocks=s.blocks.filter(b=>b.id!==x.id);
    const id=x?.id??uid(),category=d.category;
    if(plan||category==='Personal')(s.blocks??=[]).push({id,date,category,label,start,end,plan});
    else s.sessions.push({id,date,category,label,seconds:end-start,parts:[{date,start,seconds:end-start}]});
   });
  });
}
function mockDialog(x){modal(x?'Edit mock result':'Record CAT mock',field('Mock name','name',x?.name||'','text','required maxlength="200"')+field('Date','date',x?.date||today(),'date','required max="'+today()+'"')+'<div class="formgrid">'+field('Quant score','quant',x?.quant??0,'number','step="any" required')+field('VARC score','varc',x?.varc??0,'number','step="any" required')+field('DILR score','dilr',x?.dilr??0,'number','step="any" required')+field('Overall percentile','percentile',x?.percentile??0,'number','min="0" max="100" step=".01" required')+'</div>',d=>mutate(s=>{const m={id:x?.id||uid(),name:titleRequired(d.name),date:d.date,quant:Number(d.quant),varc:Number(d.varc),dilr:Number(d.dilr),percentile:Number(d.percentile)};if(x)s.mocks=s.mocks.map(a=>a.id===x.id?m:a);else s.mocks.push(m)}))}
function download(filename,contents,type){const url=URL.createObjectURL(new Blob([contents],{type}));const a=document.createElement('a');a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function updateTimer(){document.querySelectorAll('[data-timer]').forEach(e=>e.textContent=hms(timerSeconds(scopedTimer(state.timer,e.dataset.timer))))}
setInterval(()=>{updateTimer();if(state.timer?.runningSince&&path()==='routine'&&$('#routine-body'))$('#routine-body').innerHTML=routineBody()},1000);
document.addEventListener('toggle',e=>{if(e.target.matches('details[data-subject]')){if(e.target.open)openSubjects.add(e.target.dataset.subject);else openSubjects.delete(e.target.dataset.subject)}},true);
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.change==='lecture')markLecture(t.dataset.id,t.checked)});
document.addEventListener('click',async e=>{
 const b=e.target.closest('button[data-action],button[data-page]');
 if(b?.dataset.action==='account'){toggleProfile($('#profile-actions').hidden);return}
 toggleProfile(false);
 if(!b)return;
 if(b.dataset.page){location.hash=b.dataset.page;return}
 const a=b.dataset.action,id=b.dataset.id;
 if(a==='close'){$('#modal').close();return}
 if(a==='logout'){
  if(dirty||saving){toast('Save pending changes before logging out.');return}
  b.disabled=true;
  try{await api('POST',{action:'logout'});location.reload()}
  catch(err){b.disabled=false;toast('Could not log out. '+err.message)}
  return
 }
 if(a==='reload'){location.reload();return}
 if(!['local','cloud'].includes(mode))return;
 if(a.startsWith('go-')){location.hash=a.slice(3);return}
 switch(a){
 case 'discipline':addDiscipline();break;
 case 'cat-plan':editCatPlan();break;
 case 'calendar-routine':routineDay=selected;location.hash='routine';break;
 case 'routine-day':routineDay=+id?addDays(routineDay,+id):today();render();break;
 case 'routine-date':modal('View routine',field('Day','date',routineDay,'date','required'),d=>{routineDay=d.date;render()},'View');break;
 case 'copy-day':modal('Copy plan',field('Copy from','date',addDays(routineDay,-1),'date','required'),d=>{
  const rows=(state.blocks??[]).filter(b=>b.plan&&b.date===d.date);
  if(!rows.length)throw new Error('No plan on that day.');
  if(state.blocks.some(b=>b.plan&&b.date===routineDay)&&!confirm('Replace this day’s plan?'))return false;
  mutate(s=>s.blocks=s.blocks.filter(b=>!b.plan||b.date!==routineDay).concat(rows.map(b=>({...b,date:routineDay,id:uid()}))));
 });break;
 case 'routine-log':{
  const x=state.sessions.find(s=>s.id===id);
  if(x.parts.length===1)blockDialog(false,{...x,start:x.parts[0].start,end:x.parts[0].start+x.seconds,session:id});
  else sessionDialog(x);
  break;
 }
 case 'block':blockDialog(id==='plan');break;
 case 'block-edit':{const b=state.blocks.find(b=>b.id===id);blockDialog(b.plan,b);break}
 case 'block-delete':if(confirm('Delete this activity?'))mutate(s=>s.blocks=s.blocks.filter(b=>b.id!==id));break;
 case 'upsc-test':scoreDialog(false,false);break;
 case 'sectional':scoreDialog(id==='CAT',true);break;
 case 'time-refresh':await refreshClasses();break;
 case 'group':group=id;render();break;
 case 'log-filter':logFilter=id;render();break;
 case 'select-date':selected=id;render();break;
 case 'heat-date':selected=id;month=id.slice(0,7);location.hash='calendar';render();break;
 case 'today-month':selected=today();month=selected.slice(0,7);render();break;
 case 'prev-month':case 'next-month':{const d=new Date(month+'-01T00:00:00Z');d.setUTCMonth(d.getUTCMonth()+(a==='prev-month'?-1:1));month=d.toISOString().slice(0,7);selected=month+'-01';render();break}
 case 'subject-new':modal('Add subject',field('Subject name','name','','text','required maxlength="200"')+field('Number of initial lectures or topics','count','0','number','min="0" max="1000" required')+field('Already completed','done','0','number','min="0" max="1000" required'),d=>{if(+d.done>+d.count)throw new Error('Completed count cannot exceed total.');mutate(s=>s.subjects.push(makeSubject(titleRequired(d.name),id,+d.count,+d.done)))});break;
 case 'subject-edit':modal('Rename subject',field('Name','name',subject(id).name,'text','required maxlength="200"'),d=>mutate(()=>subject(id).name=titleRequired(d.name)));break;
 case 'subject-delete':if(confirm('Delete this subject and all its lecture completion records? Export first if needed.'))mutate(s=>s.subjects=s.subjects.filter(x=>x.id!==id));break;
 case 'subject-up':case 'subject-down':mutate(s=>{const i=s.subjects.findIndex(x=>x.id===id),g=s.subjects[i].group,indices=s.subjects.map((x,j)=>x.group===g?j:-1).filter(j=>j>=0),j=indices[indices.indexOf(i)+(a==='subject-up'?-1:1)];if(j!==undefined)[s.subjects[i],s.subjects[j]]=[s.subjects[j],s.subjects[i]]});break;
 case 'lecture-add':modal('Add lectures or chapters',field('Number to add','count','1','number','min="1" max="1000" required')+field('Title prefix','prefix','Lecture','text','required maxlength="160"')+'<p class="note">Multiple entries receive sequential numbers. Edit individual names after adding.</p>',d=>mutate(()=>{const s=subject(id),n=s.items.length;for(let i=1;i<=+d.count;i++)s.items.push({id:uid(),title:titleRequired(d.prefix)+' '+(n+i),done:false,date:null});openSubjects.add(id)}));break;
 case 'lecture-edit':{const {l}=findLecture(id);modal('Edit lecture',field('Title','title',l.title,'text','required maxlength="200"')+field('Completion date (optional)','date',l.date||'','date','max="'+today()+'"'),d=>mutate(()=>{l.title=titleRequired(d.title);l.date=d.date||null;if(d.date)l.done=true}));break}
 case 'lecture-delete':if(confirm('Remove this lecture?'))mutate(()=>{const {s}=findLecture(id);s.items=s.items.filter(x=>x.id!==id)});break;
 case 'lecture-done':markLecture(id,true);break;
 case 'manual':sessionDialog(null,id);break;
 case 'manual-category':sessionDialog(null,'',id);break;
 case 'upsc-target':modal('Edit UPSC target',field('GS syllabus deadline','target',state.settings.target,'date','required')+field('UPSC exam date (optional)','upscDate',state.settings.upscDate,'date'),d=>mutate(s=>{s.settings.target=d.target;s.settings.upscDate=d.upscDate}));break;
 case 'cat-target':modal('Edit CAT target',field('Percentile goal','percentile',state.settings.percentile,'number','min="0" max="100" step=".01" required')+field('Personal score goal','score',state.settings.score,'number','min="0" max="1000" required')+field('CAT exam date (optional)','catDate',state.settings.catDate,'date'),d=>mutate(s=>{s.settings.percentile=+d.percentile;s.settings.score=+d.score;s.settings.catDate=d.catDate}));break;
 case 'session-edit':sessionDialog(state.sessions.find(x=>x.id===id));break;
 case 'category-logs':logFilter=id;location.hash='study-logs';break;
 case 'session-delete':{
  const entry=state.sessions.find(x=>x.id===id);
  if(entry&&confirm(`Delete ${entry.category} · ${entry.label} (${pretty(entry.date)}, ${hms(entry.seconds)})? This updates your totals and streaks.`)){
   mutate(s=>s.sessions.splice(s.sessions.indexOf(entry),1));
  }
  break
 }
 case 'timer-open':
  if(state.timer){location.hash='dashboard';break}
  if(id==='UPSC'||id==='CAT'){startTimer(id,'Study');break}
  modal('Start study session',select('Category','category',categories(),'UPSC')+field('Activity','label','Lecture / practice','text','required maxlength="300"'),d=>startTimer(d.category,d.label),'Start');
  break;
 case 'pause':if(scopedTimer(state.timer,id))mutate(s=>stopSegment(s.timer));break;
 case 'resume':if(scopedTimer(state.timer,id))mutate(s=>{if(!s.timer.runningSince)s.timer.runningSince=Date.now()});break;
 case 'finish':{if(!scopedTimer(state.timer,id))break;const seconds=timerSeconds(state.timer);if(seconds===0){toast('Study at least one second before saving.');break}if(seconds>86400&&!confirm('This session is over 24 hours. Are you sure the time is correct?'))break;mutate(s=>{const t=stopSegment(s.timer),total=t.parts.reduce((a,p)=>a+p.seconds,0);if(total>0)s.sessions.push({id:uid(),category:t.category,label:t.label,date:t.parts[0].date,seconds:total,parts:t.parts});s.timer=null});break}
 case 'discard':if(scopedTimer(state.timer,id)&&confirm('Discard timer without logging?'))mutate(s=>s.timer=null);break;
 case 'resume-phases':mutate(s=>{delete s.settings.weeklyFrom});break;
 case 'phase-new':phaseDialog();break;
 case 'phase-edit':phaseDialog(state.settings.phases.find(x=>x.id===id));break;
 case 'phase-delete':if(confirm('Remove schedule phase?'))mutate(s=>s.settings.phases=s.settings.phases.filter(x=>x.id!==id));break;
 case 'override-new':modal('Set a date override',field('Date','date',today(),'date','required')+field('Lecture capacity (0 for holiday)','slots','0','number','min="0" max="10" required'),d=>mutate(s=>{s.settings.overrides=s.settings.overrides.filter(x=>x.date!==d.date);s.settings.overrides.push({date:d.date,slots:+d.slots})}));break;
 case 'override-delete':mutate(s=>s.settings.overrides=s.settings.overrides.filter(x=>x.date!==id));break;
 case 'whatif':modal('What-if forecast','<p class="note">Preview a fixed schedule that replaces all future phases and overrides, without saving.</p>'+slotInputs(state.settings.base)+'<div id="whatifresult" class="bigforecast"></div>',d=>{const copy=structuredClone(state);copy.settings.base=routineSlots(d);copy.settings.phases=[];copy.settings.overrides=[];const f=forecast(copy);$('#whatifresult').textContent='Projected finish: '+forecastLabel(f);return false},'Calculate');break;
 case 'mock-new':mockDialog();break;
 case 'mock-edit':{const x=state.mocks.find(x=>x.id===id);if(x.exam)scoreDialog(x.exam==='CAT',!!x.section,x);else mockDialog(x);break}
 case 'mock-delete':if(confirm('Delete this mock result?'))mutate(s=>s.mocks=s.mocks.filter(x=>x.id!==id));break;
 case 'export':download('project-2028-'+today()+'.backup.json',JSON.stringify(state,null,2),'application/json');break;
 case 'clear-draft':if(oldDraft&&confirm('Have you exported the old unsynced draft? Continue with server data and remove the draft from this browser?')){localStorage.removeItem(DRAFT);oldDraft=false;locked=false;if(state.catSyllabusSeeded!==true)mutate(s=>upgradeCatSyllabus(s));else render()}break;
 case 'draft-export':{const d=localStorage.getItem(DRAFT);if(d)download('project-2028-unsynced.backup.json',d,'application/json');else toast('No unsynced draft found.');break}
 case 'import':$('#importfile').click();break;
 case 'csv':{const q=v=>'"'+String(v).replaceAll('"','""').replace(/^([=+\-@])/,"'$1")+'"';download('project-2028-study-logs.csv','Date,Category,Activity,Seconds\n'+state.sessions.map(s=>[s.date,s.category,s.label,s.seconds].map(q).join(',')).join('\n'),'text/csv');break}
 case 'retry':if(locked)toast('Export the draft, then reload to retrieve the latest cloud version. Restore only after reviewing differences.');else void sync();break;
 }
});
document.addEventListener('submit',async e=>{if(e.target.id==='modalform')return;const d=Object.fromEntries(new FormData(e.target));if(e.target.id==='baseform'){e.preventDefault();mutate(s=>applyWeekly(s,routineSlots(d)))}else if(e.target.id==='settingsform'){e.preventDefault();mutate(s=>{for(const k of ['start','target','catDate','upscDate','wake','sleep','coachingStart','coachingEnd'])s.settings[k]=d[k];for(const k of ['minutes','percentile','score','streakMinutes','dailyHours'])s.settings[k]=Number(d[k])})}else if(e.target.id==='loginform'){e.preventDefault();try{await api('POST',{action:'login',password:d.password});await load()}catch(err){toast(err.message)}}});
$('#importfile').addEventListener('change',async e=>{const file=e.target.files[0];if(!file)return;try{if(file.size>4*1024*1024)throw new Error('Backup exceeds size limit.');const data=validateState(JSON.parse(await file.text()));upgradeCatSyllabus(data);if(confirm('Replace the current workspace with this backup? Export your current data first.'))mutate(()=>{state=data})}catch(err){toast(err.message)}e.target.value=''});
window.addEventListener('hashchange',render);load();
