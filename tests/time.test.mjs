import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {existsSync,readFileSync} from 'node:fs';
import {coachingBlock} from '../public/core.js';
import {readClasses,timeEnabled} from '../netlify/time.mjs';
const script=new URL('../integrations/TimeSchedule.gs',import.meta.url);
const code=existsSync(script)?readFileSync(script,'utf8'):null;
const scriptTest=code===null?test.skip:test;
const table=(date='Wed, 30 Dec',time='-5.15PM')=>'<table>'+[['DATE','TOPIC','HO','FM','TIME'],[date,'OMET Question<br>Types','LRHO1002807','Jitender K',time]].map(row=>'<tr>'+row.map(c=>'<td><span>'+c+'</span></td>').join('')+'</tr>').join('')+'</table>';
const context=vm.createContext({});
if(code!==null)vm.runInContext(code,context);
scriptTest('TIME screenshot, year rollover and midnight',()=>{
 const [row]=context.parseClasses(table(),'2026-12-26');
 assert.deepEqual(coachingBlock(row),{date:'2026-12-30',minute:1035,topic:'OMET Question Types',scheduled:'17:15',startDate:'2026-12-30',endDate:'2026-12-30',start:'17:00',end:'20:15'});
 const [next]=context.parseClasses(table('Fri, 1 Jan','12:05 AM'),'2026-12-26');
 assert.equal(next.date,'2027-01-01');
 assert.equal(coachingBlock(next).startDate,'2026-12-31');
 assert.equal(coachingBlock(next).start,'23:50');
 assert.throws(()=>context.parseClasses(table('Mon, 30 Dec'),'2026-12-26'));
 assert.throws(()=>context.parseClasses(table(undefined,'invalid'),'2026-12-26'));
});
scriptTest('only matching bodies read, future messages only, idempotent cache and token check',()=>{
 const subject='DW-Schedule CAT 27 BATCH-WEEKDAY',sender='delhi.dwarka@time4education.com';
 const props={TIME_SYNC_TOKEN:'x'.repeat(40)};
 const headers=[[sender,subject],['other@example.com',subject],[sender,'27 revised CAT class SCHEDULE extra'],['owner@example.com',subject+' | 2026-12-26'],[sender,subject]];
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
 assert.deepEqual(full,[0,2]);
 props.TIME_FORWARDER='owner@example.com';
 headers.push([props.TIME_FORWARDER,'Fwd: '+subject]);
 context.syncTime();context.syncTime();
 assert.deepEqual(full,[0,2,5]);
 assert.ok(props.done_5);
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

scriptTest('manual forwards require the configured sender and TIME subject',()=>{
 const title='DW-Schedule CAT 27 BATCH-WEEKDAY';
 const check=(from,subject,forwarder)=>context.sourceDate([
   {name:'From',value:from},{name:'Subject',value:subject}
 ],Date.now(),forwarder);
 const owner='owner@example.com';
 for(const prefix of ['Fwd: ','FW:']) {
   assert.ok(check('Owner <owner@example.com>',prefix+title,owner));
   assert.equal(check(owner,prefix+title),null);
   assert.equal(check('other@example.com',prefix+title,owner),null);
 }
 assert.ok(check(owner,'Fwd: CAT - updated 27 January Schedule',owner));
 for(const value of ['Schedule CAT 28','Schedule CAT 2027','Schedule 27','CAT 27','Reschedule CAT 27'])
   assert.equal(check(owner,'Fwd: '+value,owner),null);
});

scriptTest('December 30 schedule with short subject and MAT header',()=>{
 const owner='owner@example.com';
 const title='DW-Schedule CAT 27 BATCH';
 const sent='2026-12-30';
 const reader=vm.createContext({Utilities:{formatDate:()=>sent}});
 vm.runInContext(code,reader);
 for(const [from,value] of [['delhi.dwarka@time4education.com',title],[owner,'Fwd: '+title]]) {
   assert.equal(reader.sourceDate([{name:'From',value:from},{name:'Subject',value}],Date.parse(sent),owner),sent);
 }
 const html='<table><tr><th>DATE</th><th>TOPIC</th><th>MAT</th><th>FM</th><th>BATCH TIME</th></tr>'+
   '<tr><td>Sat, 2 Jan</td><td>Venn Diagrams</td><td>SM1002805</td><td>Jitender K</td><td>-5.15pm</td></tr></table>';
 const [row]=reader.parseClasses(html,sent);
 assert.deepEqual({...row},{date:'2027-01-02',topic:'Venn Diagrams',minute:1035});
});

scriptTest('multipart HTML handles decoded Gmail bytes and base64url strings',()=>{
 const reader=vm.createContext({Utilities:{
   newBlob:bytes=>({getDataAsString:()=>Buffer.from(bytes).toString('utf8')}),
   base64DecodeWebSafe:value=>{
     assert.equal(typeof value,'string');
     assert.equal(value.length%4,0);
     return Buffer.from(value,'base64url');
   }
 }});
 vm.runInContext(code,reader);
 const html='Class – '+table();
 const bytes=Buffer.from(html);
 for(const data of [Array.from(new Int8Array(bytes)),bytes.toString('base64url'),bytes.toString('base64'),html]){
   assert.equal(reader.htmlBody({parts:[
     {filename:'ignore.html',mimeType:'text/html',body:{data}},
     {mimeType:'text/html',body:{data}}
   ]}),html);
 }
});
scriptTest('January 5 MAT and TIME header with dotted PM start',()=>{
 const html=table('Tue, 5 Jan','-5.15PM').replace('>HO<','>MAT<').replace('OMET Question','DI Question');
 const [row]=context.parseClasses(html,'2027-01-02');
 assert.deepEqual(coachingBlock(row),{date:'2027-01-05',minute:1035,topic:'DI Question Types',scheduled:'17:15',startDate:'2027-01-05',endDate:'2027-01-05',start:'17:00',end:'20:15'});
});
