import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {coachingBlock} from '../public/core.js';
import {readClasses,timeEnabled} from '../netlify/time.mjs';
const code=readFileSync(new URL('../integrations/TimeSchedule.gs',import.meta.url),'utf8');
const table=(date='Wed, 30 Dec',time='-5.15PM')=>'<table>'+[['DATE','TOPIC','HO','FM','TIME'],[date,'OMET Question<br>Types','LRHO1002807','Jitender K',time]].map(row=>'<tr>'+row.map(c=>'<td><span>'+c+'</span></td>').join('')+'</tr>').join('')+'</table>';
const context=vm.createContext({});
vm.runInContext(code,context);
test('TIME screenshot, year rollover and midnight',()=>{
 const [row]=context.parseClasses(table(),'2026-12-26');
 assert.deepEqual(coachingBlock(row),{date:'2026-12-30',minute:1035,topic:'OMET Question Types',scheduled:'17:15',startDate:'2026-12-30',endDate:'2026-12-30',start:'17:00',end:'20:15'});
 const [next]=context.parseClasses(table('Fri, 1 Jan','12:05 AM'),'2026-12-26');
 assert.equal(next.date,'2027-01-01');
 assert.equal(coachingBlock(next).startDate,'2026-12-31');
 assert.equal(coachingBlock(next).start,'23:50');
 assert.throws(()=>context.parseClasses(table('Mon, 30 Dec'),'2026-12-26'));
 assert.throws(()=>context.parseClasses(table(undefined,'invalid'),'2026-12-26'));
});
test('only matching bodies read, future messages only, idempotent cache and token check',()=>{
 const subject='DW-Schedule CAT 27 BATCH-WEEKDAY',sender='delhi.dwarka@time4education.com';
 const props={TIME_SYNC_TOKEN:'x'.repeat(40)};
 const headers=[[sender,subject],['other@example.com',subject],[sender,subject+' extra'],['owner@example.com',subject+' | 2026-12-26'],[sender,subject]];
 const full=[];
 Object.assign(context,{
  PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v,getProperties:()=>props})},
  Gmail:{Users:{Messages:{list:()=>({messages:headers.map((_,id)=>({id}))}),get:(_,id,{format})=>{
   if(format==='metadata')return {internalDate:Number(props.TIME_START_MS)+(id===4?-1:1),payload:{headers:['From','Subject'].map((name,i)=>({name,value:headers[id][i]}))}};
   full.push(id);return {payload:{mimeType:'text/html',body:{data:sender+table()}}};
  }}}},
  Utilities:{formatDate:()=> '2026-12-26',base64DecodeWebSafe:x=>x,newBlob:x=>({getDataAsString:()=>x})},
  ContentService:{MimeType:{JSON:'json'},createTextOutput:x=>({text:x,setMimeType:()=>x})}
 });
 context.syncTime();
 assert.ok(Number(props.TIME_START_MS)>0);
 assert.deepEqual(full,[]);
 context.syncTime();context.syncTime();
 assert.deepEqual(full,[0]);
 assert.equal(context.doPost({postData:{contents:'wrong'}}).text,'Denied');
 const result=JSON.parse(context.doPost({postData:{contents:props.TIME_SYNC_TOKEN}}));
 assert.deepEqual(result,[{date:'2026-12-30',topic:'OMET Question Types',minute:1035}]);
});
test('optional schedule validates configuration and strips extra fields',async t=>{
 assert.equal(timeEnabled(),false);
 process.env.TIME_SCRIPT_URL='https://script.google.com/macros/s/example/exec';
 process.env.TIME_SYNC_TOKEN='y'.repeat(40);
 assert.equal(timeEnabled(),true);
 const row={date:'2026-12-30',minute:1035,topic:'OMET'};
 t.mock.method(globalThis,'fetch',async()=>({ok:true,json:async()=>[{...row,extra:'ignored'}]}));
 assert.deepEqual(await readClasses(),[row]);
 row.minute=-1;
 await assert.rejects(readClasses());
});
