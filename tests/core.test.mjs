import test from 'node:test';
import assert from 'node:assert/strict';
import {seed,progress,forecast,upgradeCatSyllabus,scopedTimer,makeSubject,capacity,dailyTotals,streaks,splitInterval,validateState,uid,timerSeconds,stopSegment} from '../public/core.js';
test('initial 404 lectures, 46 completed, 358 pending; no invented study sessions',()=>{const s=seed();assert.deepEqual(progress(s.subjects.filter(x=>x.group==='GS')),{total:404,done:46,left:358,pct:46/404*100});assert.equal(s.sessions.length,0);assert.equal(forecast(s,'2026-12-28').end,'2027-12-23');validateState(s)});
function simple(n){const s=seed();s.subjects=[makeSubject('Test','GS',n)];s.settings.start='2027-01-01';s.settings.phases=[];s.settings.base=[1,1,1,1,1,1,0];return s}
test('extra lecture advances future prediction if calendar permits',()=>{const s=simple(8);const before=forecast(s,'2027-01-01').end;s.subjects[0].items[0].done=true;s.subjects[0].items[0].date='2026-12-31';assert.ok(forecast(s,'2027-01-01').end<before)});
test('today completed lecture consumes capacity without double count',()=>{const s=simple(2);assert.equal(forecast(s,'2027-01-01').end,'2027-01-02');s.subjects[0].items[0].done=true;s.subjects[0].items[0].date='2027-01-01';assert.equal(forecast(s,'2027-01-01').end,'2027-01-02')});
test('missed day moves deadline, additional subject shifts prediction',()=>{const s=simple(2);assert.equal(forecast(s,'2027-01-02').end,'2027-01-04');s.subjects.push(makeSubject('New','GS',1));assert.equal(forecast(s,'2027-01-02').end,'2027-01-05')});
test('holidays override phase and weekly schedule',()=>{const s=simple(2);s.settings.overrides.push({date:'2027-01-01',slots:0});assert.equal(capacity(s.settings,'2027-01-01'),0);assert.equal(forecast(s,'2027-01-01').end,'2027-01-04')});
test('zero capacity safely returns null; completed syllabus has no future finish',()=>{const s=simple(1);s.settings.base=Array(7).fill(0);assert.equal(forecast(s,'2027-01-01').end,null);s.subjects[0].items[0].done=true;assert.equal(forecast(s,'2027-01-01').complete,true)});
test('subject order and date-range phases are respected',()=>{const s=simple(3);s.subjects.push(makeSubject('Next','GS',2));s.settings.phases=[{id:uid(),start:'2027-01-01',end:'2027-01-02',slots:[0,0,0,0,2,3,0]}];const f=forecast(s,'2027-01-01');assert.equal(f.ends[s.subjects[0].id],'2027-01-02');assert.equal(f.end,'2027-01-02')});
test('midnight crossing splits seconds in India; streak uses actual study',()=>{const s=seed(),parts=splitInterval(Date.parse('2027-01-01T23:30:00+05:30'),Date.parse('2027-01-02T00:30:00+05:30'));assert.deepEqual(parts,[{date:'2027-01-01',seconds:1800},{date:'2027-01-02',seconds:1800}]);s.sessions.push({id:uid(),category:'UPSC',label:'Study',date:parts[0].date,seconds:3600,parts});assert.equal(dailyTotals(s)['2027-01-02'].total,1800);assert.deepEqual(streaks(s,'2027-01-03'),{current:2,longest:2});validateState(s)});
test('timer persists elapsed timestamps and paused segments',()=>{const now=Date.parse('2027-01-01T10:00:00+05:30'),t={category:'CAT',label:'Quant',parts:[],runningSince:now};assert.equal(timerSeconds(t,now+30000),30);stopSegment(t,now+30000);assert.equal(timerSeconds(t,now+90000),30);t.runningSince=now+90000;assert.equal(timerSeconds(t,now+120000),60)});
test('invalid backup and duplicate IDs rejected',()=>{const s=seed();s.subjects.push(s.subjects[0]);assert.throws(()=>validateState(s));assert.throws(()=>validateState({foo:1}))});
test('pace forecast waits for sufficient history',async()=>{const {realisticForecast}=await import('../public/core.js');const s=simple(20);assert.equal(realisticForecast(s,'2027-01-05'),null);s.subjects[0].items[0].done=true;s.subjects[0].items[0].date='2027-01-01';const r=realisticForecast(s,'2027-01-20');assert.ok(r.ratio>0&&r.ratio<1);assert.ok(r.end>forecast(s,'2027-01-20').end)});
test('every weekday and weekend can accept ten lecture slots',()=>{const s=simple(22);s.settings.base=Array(7).fill(10);validateState(s);assert.equal(forecast(s,'2027-01-01').end,'2027-01-03');s.settings.overrides=[{date:'2027-01-01',slots:10}];validateState(s);s.settings.base[0]=11;assert.throws(()=>validateState(s))});

test('CAT has exactly 90 Quant, 50 LRDI, 50 VARC, independent of UPSC progress',()=>{
 const s=seed(),list=s.subjects.filter(x=>x.group==='CAT');
 assert.deepEqual(list.map(x=>[x.name,x.items.length]),[['Quantitative Aptitude',90],['LRDI',50],['VARC',50]]);
 assert.deepEqual(progress(list),{total:190,done:0,left:190,pct:0});
 list[0].items[0].done=true; assert.equal(progress(list).left,189);
 assert.equal(progress(s.subjects.filter(x=>x.group==='GS')).left,358);
});
test('upgrade fills empty legacy defaults once without replacing existing CAT or UPSC progress',()=>{
 const s=seed(); delete s.catSyllabusSeeded;
 s.subjects=s.subjects.filter(x=>x.group!=='CAT');
 const quant=makeSubject('Quantitative Aptitude','CAT',7,2),dilr=makeSubject('DILR','CAT'),varc=makeSubject('VARC','CAT');
 s.subjects.push(quant,dilr,varc);
 s.sessions.push({id:uid(),category:'UPSC',label:'Study',date:'2027-01-01',seconds:3600});
 assert.equal(upgradeCatSyllabus(s),true);
 assert.equal(quant.items.length,7);assert.equal(progress([quant]).done,2);
 assert.equal(dilr.name,'LRDI');assert.equal(dilr.items.length,50);assert.equal(varc.items.length,50);
 assert.equal(s.sessions.length,1);assert.equal(progress(s.subjects.filter(x=>x.group==='GS')).done,46);
 varc.items=[];assert.equal(upgradeCatSyllabus(s),false);assert.equal(varc.items.length,0);validateState(s);
});
test('scope filters timer without creating duplicate session state',()=>{
 const t={category:'UPSC',label:'Economy',parts:[],runningSince:Date.now()};
 assert.equal(scopedTimer(t,'UPSC'),t);assert.equal(scopedTimer(t,''),t);assert.equal(scopedTimer(t,'CAT'),null);
 assert.equal(scopedTimer({...t,category:'CAT'},'UPSC'),null);
});
test('weekly plan pauses phases from its start and keeps holidays',()=>{
 const s=simple(4),q=s.settings;
 q.phases=[{id:uid(),start:'2027-01-01',end:'2027-12-31',slots:Array(7).fill(1)}];
 q.base=Array(7).fill(4);
 q.weeklyFrom='2027-01-02';
 q.overrides=[{date:'2027-01-02',slots:0}];
 validateState(s);
 assert.equal(capacity(q,'2027-01-01'),1);
 assert.equal(forecast(s,'2027-01-02').end,'2027-01-03');
 delete q.weeklyFrom;
 assert.equal(forecast(s,'2027-01-02').end,'2027-01-06');
});

test('independent CAT pace and paused routine at midnight',async()=>{
 const {catPlan,routineData}=await import('../public/core.js');
 const s=seed(),date='2027-01-01';
 assert.equal(catPlan(s).minutes,240);
 assert.equal(forecast(s,date,'CAT').end,'2027-07-09');
 s.catPlan={...catPlan(s),base:Array(7).fill(2)};
 assert.equal(forecast(s,date,'CAT').end,'2027-04-05');
 s.blocks=[{id:uid(),date,start:86340,end:86400,label:'Class',category:'CAT',plan:true}];
 const now=Date.parse(date+'T23:59:00+05:30');
 s.timer={category:'CAT',label:'Study',parts:[],runningSince:now};
 stopSegment(s.timer,now+10000);
 s.timer.runningSince=now+30000;
 assert.equal(routineData(s,date,now+70000).matched,40);
 assert.equal(routineData(s,'2027-01-02',now+70000).actual[0].end,10);
 assert.equal(s.timer.parts.length,1);
});

test('missed lectures use spare capacity and skip Sundays',async()=>{
 const {rolledAssignments}=await import('../public/core.js');
 const s=seed();
 s.subjects=[makeSubject('GS','GS',4),makeSubject('Soc','Optional',1),makeSubject('Quant','CAT',1)];
 const [a,b,c,d,soc,cat]=s.subjects.flatMap(x=>x.items);
 a.done=true;
 s.lectureAssignments=[a,b,c,d,soc,cat].map(({id},i)=>({lectureId:id,date:['2027-01-01','2027-01-01','2027-01-02','2027-01-07','2027-01-03','2027-01-04'][i]}));
 validateState(s);
 const dates=day=>rolledAssignments(s,day).map(r=>r.date);
 assert.deepEqual(dates('2027-01-02'),['2027-01-02','2027-01-02','2027-01-07','2027-01-03','2027-01-04']);
 s.lectureAssignments=rolledAssignments(s,'2027-01-03');
 b.done=true;
 assert.deepEqual(dates('2027-01-03'),['2027-01-04','2027-01-04','2027-01-07','2027-01-03','2027-01-04']);
 soc.done=true;
 assert.deepEqual(dates('2027-01-04'),['2027-01-04','2027-01-04','2027-01-07','2027-01-04']);
 s.lectureAssignments.push(s.lectureAssignments[0]);assert.throws(()=>validateState(s));
 s.lectureAssignments.pop();s.lectureAssignments.push({lectureId:'unknown',date:'2027-01-05'});assert.throws(()=>validateState(s));
});
test("independent offline logs merge and concurrent timer edits conflict",async()=>{
 const {reconcile}=await import("../public/core.js");
 const base={sessions:[],timer:null},local={...base,sessions:[{id:"a"}]},remote={...base,sessions:[{id:"b"}]};
 assert.deepEqual(reconcile(base,local,remote).sessions,[{id:"b"},{id:"a"}]);
 assert.throws(()=>reconcile(base,{...local,timer:{start:1}},{...remote,timer:{start:2}}));
});
