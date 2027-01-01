import test from 'node:test';
import assert from 'node:assert/strict';
test('all seven workspace views plus dashboard render from seeded data',async()=>{
 const elements=new Map(),windowHandlers={},documentHandlers={},elementHandlers=new Map(),store=new Map();
 const node=(key)=>({hidden:true,setAttribute(){},innerHTML:'',textContent:'',classList:{add(){},remove(){}},addEventListener(k,fn){elementHandlers.set(key+':'+k,fn)},showModal(){},close(){}});
 globalThis.document={querySelector(k){if(!elements.has(k))elements.set(k,node(k));return elements.get(k)},querySelectorAll(){return []},addEventListener(k,fn){documentHandlers[k]=fn},title:''};
 globalThis.location={hostname:'localhost',hash:'#dashboard'};
 globalThis.window={addEventListener(k,fn){windowHandlers[k]=fn}};
 globalThis.localStorage={getItem(k){return store.get(k)||null},setItem(k,v){store.set(k,v)},removeItem(k){store.delete(k)}};
 const old=globalThis.setInterval;globalThis.setInterval=()=>0;

 const oldFormData=globalThis.FormData,oldNow=Date.now;
 const navigate=hash=>{location.hash='#'+hash;windowHandlers.hashchange();return elements.get('#app').innerHTML};
 const click=(action,id='')=>documentHandlers.click({target:{closest(){return {dataset:{action,id}}}}});
 const submit=data=>{globalThis.FormData=class extends Map{constructor(){super(Object.entries(data))}};elementHandlers.get('#modalform:submit')({preventDefault(){},target:{}});globalThis.FormData=oldFormData;Date.now=oldNow};
 try {
  await import('../public/app.js');
  for(const [hash,heading] of [['dashboard','Your study workspace'],['upsc','UPSC preparation'],['cat','CAT preparation'],['calendar','Study calendar'],['routine','Daily routine'],['analytics','Analytics'],['study-logs','Study logs'],['settings','Planning &amp; settings']]){
   const html=navigate(hash);assert.ok(html.includes(heading),heading);assert.ok(html.length>500);assert.ok(!html.includes('NaN'));
  }
  const slots=Object.fromEntries(Array.from({length:7},(_,i)=>['s'+i,'2']));
  const form={id:'baseform',checkValidity:()=>true};
  globalThis.FormData=class extends Map{constructor(){super(Object.entries(slots))}};
  documentHandlers.input({target:{form}});
  const preview=elements.get('#gsforecast').textContent;
  assert.match(preview,/ \(unsaved\)$/);
  await documentHandlers.submit({target:form,preventDefault(){}});
  globalThis.FormData=oldFormData;
  assert.ok(navigate('settings').includes('aria-live="polite">'+preview.split(' (')[0]+'</div>'));
  assert.match(elements.get('#app').innerHTML,/Date ranges paused/);
  await click('whatif');
  submit(slots);
  assert.equal(elements.get('#whatifresult').textContent,'Projected finish: '+preview.split(' (')[0]);
  await click('resume-phases');
  assert.doesNotMatch(navigate('settings'),/Date ranges paused/);
  const planning=navigate('settings');
  assert.doesNotMatch(planning,/Date-range schedules|phase-new/);
  assert.match(planning,/GS weekly lecture capacity.*CAT weekly lecture capacity.*Sociology weekly lecture capacity.*Current GS forecast.*Current CAT syllabus forecast.*Current Sociology forecast/s);
  for(const prefix of ['cat','sociology']){
   const form={id:prefix+'form',checkValidity:()=>true};
   const values={[prefix+'Start']:'2027-01-01',[prefix+'Minutes']:'120'};
   for(let i=0;i<7;i++)values[prefix+i]=prefix==='cat'?'2':'3';
   globalThis.FormData=class extends Map{constructor(){super(Object.entries(values))}};
   documentHandlers.input({target:{form}});
   assert.match(elements.get('#'+prefix+'forecast').textContent,/unsaved/);
   await documentHandlers.submit({target:form,preventDefault(){}});
   globalThis.FormData=oldFormData;
  }
  const plans=JSON.parse(store.get('project2028.local.v1'));
  assert.equal(plans.catPlan.base[0],2);
  assert.equal(plans.sociologyPlan.base[0],3);
  navigate('upsc');
  await click('group','Optional');
  assert.match(navigate('upsc'),/Sociology completion.*Remaining Sociology lectures.*Projected Sociology finish.*Add lectures/s);
  await click('group','GS');
  assert.match(navigate('upsc'),/GS completion/);
  const overview=navigate('dashboard');
  assert.match(elements.get('#nav').innerHTML,/Today.*Courses.*Settings/);
  await click('account');
  assert.equal(elements.get('#profile-actions').hidden,false);
  assert.match(elements.get('#profile-actions').innerHTML,/Settings/);
  await click('account');
  assert.equal(elements.get('#profile-actions').hidden,true);
  for(const heading of ['Today’s plan','Weekly review','Syllabus progress','Focus timer','358','190','11.4%','0.0%'])assert.ok(overview.includes(heading),heading);
  await click("workspace-mode");assert.match(navigate("dashboard"),/Deadlines/);await click("workspace-mode");
  assert.ok(!overview.includes('UPSC target')&&!overview.includes('CAT target')&&!overview.includes('Today’s lecture plan'));
  const upsc=navigate('upsc');
  assert.ok(upsc.includes('UPSC timer')&&upsc.includes('UPSC target'));
  assert.ok(!upsc.includes('CAT timer')&&!upsc.includes('CAT target'));
  const cat=navigate('cat');
  for(const html of [upsc,cat])assert.equal((html.match(/class="panel metric"/g)||[]).length,3);
  assert.equal((cat.match(/data-action="mock-new"/g)||[]).length,1);
  assert.match(cat,/Test results.*mock-new.*sectional/s);
  assert.doesNotMatch(cat,/CAT study time|Edit schedule|Mock result/);
  assert.ok(cat.includes('CAT timer')&&cat.includes('CAT target')&&cat.includes('0 / 190 lectures'));
  assert.ok(!cat.includes('UPSC timer')&&!cat.includes('UPSC target'));
  await click('timer-open','CAT');
  let state=JSON.parse(store.get('project2028.local.v1'));assert.equal(state.timer.category,'CAT');
  assert.ok(navigate('upsc').includes('A different study session is active'));
  assert.ok(!navigate('upsc').includes('CAT · Study'));
  assert.ok(navigate('dashboard').includes('CAT · Study'));
  assert.ok(navigate('cat').includes('CAT · Study'));
  const started=state.timer.runningSince;
  Date.now=()=>started+30_000;
  await click('finish','CAT'); Date.now=oldNow;
  state=JSON.parse(store.get('project2028.local.v1'));
  assert.equal(state.timer,null);assert.equal(state.sessions.length,1);
  assert.equal(state.sessions[0].category,'CAT');assert.equal(state.sessions[0].seconds,30);
  assert.ok(navigate('dashboard').includes('CAT 00:00:30'));
  assert.ok(navigate('cat').includes('00:00:30'));
  assert.ok(!navigate('upsc').includes('00:00:30'));
  await click('timer-open','UPSC');
  const read=()=>JSON.parse(store.get('project2028.local.v1'));
  assert.equal(read().timer.category,'UPSC');
  const start=read().timer.runningSince;
  Date.now=()=>start+60000;
  await click('finish','UPSC');Date.now=oldNow;
  const [catEntry,upscEntry]=read().sessions;
  assert.ok(navigate('upsc').includes(upscEntry.id));
  assert.ok(!navigate('upsc').includes(catEntry.id));
  const originalConfirm=globalThis.confirm;
  try{
   globalThis.confirm=()=>false;
   await click('session-delete',upscEntry.id);
   assert.equal(read().sessions.length,2);
   globalThis.confirm=()=>true;
   await click('session-delete',upscEntry.id);
   assert.deepEqual(read().sessions,[catEntry]);
   assert.ok(!navigate('upsc').includes('00:01:00'));
  }finally{globalThis.confirm=originalConfirm}
  await click('discipline');submit({name:'Newspaper'});
  assert.match(navigate('analytics'),/Newspaper/);
  await click('timer-open');
  assert.match(elements.get('#modalbody').innerHTML,/Newspaper/);
  await click('routine-date');submit({date:'2025-01-01'});
  const block={category:'Newspaper',label:'Editorial',start:'07:00',end:'08:00'};
  await click('block','plan');submit(block);
  await click('block','actual');submit({...block,start:'07:30'});
  assert.doesNotMatch(navigate("routine"), /<h2>Tasks<|task-new/);
  assert.match(navigate('routine'),/50.0% matched/);
  assert.match(navigate('analytics'),/00:30:00/);
  await click('routine-log',read().sessions.at(-1).id);submit(block);
  assert.match(navigate('routine'),/100.0% matched/);
  for(const score of [30,40]){
   await click('sectional','UPSC');submit({exam:'Mains',section:'GS II',date:'2025-01-01',name:'Practice',max:50,score});
  }
  assert.match(navigate('upsc'),/\+20 percentage points/);
  assert.doesNotMatch(navigate('cat'),/GS II/);
  await click('upsc-target');submit({target:'2027-12-25',upscDate:''});
  state=JSON.parse(store.get('project2028.local.v1'));assert.equal(state.settings.target,'2027-12-25');assert.equal(state.settings.percentile,99.8);
  navigate('cat');await click('cat-target');submit({percentile:'99.9',score:'130',catDate:''});
  state=JSON.parse(store.get('project2028.local.v1'));assert.equal(state.settings.percentile,99.9);assert.equal(state.settings.score,130);assert.equal(state.settings.target,'2027-12-25');
  const week=navigate('settings');
  assert.equal((week.match(/data-action="plan-day"/g)||[]).length,21);
  const key=week.match(/data-id="CAT\|(\d{4}-\d{2}-\d{2})"/)[1];
  await click('plan-day','CAT|'+key);
  assert.doesNotMatch(elements.get('#modalbody').innerHTML,/Economy/);
  submit({pick0:'on',pick1:'on'});
  assert.equal(read().lectureAssignments.length,2);
  assert.match(navigate('cat'),/Today’s lecture plan.*Pending.*Pending.*CAT timer/s);
  assert.match(navigate('upsc'),/Today’s lecture plan.*No lectures selected.*UPSC timer/s);
  // Complete a CAT lecture and verify independent overview counts.
  const id=state.subjects.find(x=>x.group==='CAT').items[0].id;
  documentHandlers.change({target:{dataset:{change:'lecture',id},checked:true}});
  state=JSON.parse(store.get('project2028.local.v1'));
  assert.equal(state.subjects.filter(x=>x.group==='CAT').flatMap(x=>x.items).filter(x=>x.done).length,1);
  assert.match(navigate('cat'),/Today’s lecture plan.*Completed.*Pending.*CAT timer/s);
  const updated=navigate('dashboard');assert.ok(updated.includes('189')&&updated.includes('358'));
 } finally {globalThis.setInterval=old;globalThis.FormData=oldFormData;Date.now=oldNow}
});

test('logout remains available after a cloud 503',async t=>{
 const elements=new Map(),handlers={};
 globalThis.document={
  querySelector(k){if(!elements.has(k))elements.set(k,{setAttribute(){},addEventListener(){}});return elements.get(k)},
  addEventListener(k,fn){handlers[k]=fn}
 };
 globalThis.window={addEventListener(){}};
 globalThis.location={hostname:'example.org',hash:'',reload:t.mock.fn()};
 t.mock.method(globalThis,'setInterval',()=>0);
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  requests.push(options);
  return {ok:options.method==='POST',status:options.method==='POST'?200:503,json:async()=>({})};
 });
 await import('../public/app.js?cloud-error');
 await new Promise(resolve=>setImmediate(resolve));
 assert.doesNotMatch(elements.get('#app').innerHTML,/data-action="logout"/);
 assert.match(elements.get('#profile-actions').innerHTML,/data-action="logout"/);
 assert.equal(elements.get('#account').hidden,false);
 await handlers.click({target:{closest:()=>({dataset:{action:'logout'}})}});
 assert.equal(requests[1].method,'POST');
 assert.deepEqual(JSON.parse(requests[1].body),{action:'logout'});
 assert.equal(location.reload.mock.callCount(),1);
});

test('TIME schedule stays on CAT and Routine and is absent from Calendar',async t=>{
 const {seed,dateKey}=await import('../public/core.js');
 const elements=new Map(),handlers={};
 globalThis.document={
  querySelector(k){if(!elements.has(k))elements.set(k,{setAttribute(){},addEventListener(){}});return elements.get(k)},
  querySelectorAll(){return []},addEventListener(k,fn){handlers[k]=fn}
 };
 globalThis.window={addEventListener(){}};
 globalThis.localStorage={getItem:()=>null};
 globalThis.location={hostname:'example.org',hash:'#calendar'};
 t.mock.method(globalThis,'setInterval',()=>0);
 let fail=false;
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  if(fail)throw Error('Offline');
  return {ok:true,json:async()=>options.method==='GET'?{state:seed(),revision:1,timeEnabled:true}:
   {classes:[{date:dateKey(),topic:'OMET <Test>',minute:1035}]}};
 });
 await import('../public/app.js?time');
 await new Promise(resolve=>setImmediate(resolve));
 const app=elements.get('#app');
 assert.doesNotMatch(app.innerHTML,/TIME coaching/);
 assert.doesNotMatch(app.innerHTML,/time-refresh|OMET|TIME coaching · IST/);
 location.hash='#cat';
 await handlers.click({target:{closest:()=>({dataset:{action:'time-refresh'}})}});
 assert.match(app.innerHTML,/Upcoming TIME classes.*OMET &lt;Test&gt;/s);
 fail=true;
 await handlers.click({target:{closest:()=>({dataset:{action:'time-refresh'}})}});
 assert.match(app.innerHTML,/Refresh failed/);
 assert.match(app.innerHTML,/17:00 – .*20:15/);
 location.hash='#routine';
 await handlers.click({target:{closest:()=>({dataset:{action:'routine-day',id:'0'}})}});
 assert.match(app.innerHTML,/Planned.*TIME coaching · OMET &lt;Test&gt;.*17:00 – 20:15.*17:15 IST · Read-only.*Actual/s);
 assert.doesNotMatch(app.innerHTML,/block-edit|block-delete/);
});
