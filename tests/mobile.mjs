import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {seed} from '../public/core.js';
import assert from 'node:assert/strict';
import {mkdtemp} from 'node:fs/promises';
import {tmpdir} from 'node:os';
let state=seed(),revision=0;
const harness=`<iframe width="360" height="780" src="/#dashboard"></iframe><pre></pre>
<script>
const frame=document.querySelector('iframe'),out=document.querySelector('pre');
const wait=ms=>new Promise(r=>setTimeout(r,ms));
frame.onload=async()=>{
frame.onload=null;
try{
const doc=()=>frame.contentDocument,win=()=>frame.contentWindow;
for(const width of [360,320,412]){
 frame.width=width;
 for(const page of ['dashboard','courses','upsc','analytics','calendar','routine','settings','study-logs','cat']){
 win().location.hash=page;await wait(80);
 if(!doc().querySelector('h1'))throw Error('missing '+page);
 if(doc().documentElement.scrollWidth>width)out.textContent+=page+' overflow '+width+' '+doc().documentElement.scrollWidth+' ';
 }}
doc().querySelector('[data-action=timer-open]').click();await wait(1500);
sessionStorage.setItem('offline','yes');
win().location.reload();await wait(500);
out.textContent+='timer '+doc().querySelector('[data-timer]').textContent;
doc().querySelector('[data-action=finish]').click();await wait(200);
if(!localStorage.getItem('project2028.cloud-draft.v1'))throw Error('no draft');
sessionStorage.removeItem('offline');
win().dispatchEvent(new Event('online'));await wait(500);
if(localStorage.getItem('project2028.cloud-draft.v1'))throw Error('sync failed');
out.textContent+=' passed';
}catch(e){out.textContent+=e.message}
}
</script>`;
const server=createServer(async(req,res)=>{
 const url=req.url;
 if(url==='/test')return res.end(harness);
 if(url==='/api/state'){
 if(req.method==='PUT'){let data='';for await(const c of req)data+=c;state=JSON.parse(data).state;revision++}
 return res.end(JSON.stringify({state,revision}));
 }
 if(!/^\/[\w.-]*$/.test(url))return res.writeHead(404).end();
 try{
 let data=await readFile('public'+(url==='/'?'/index.html':url));
 if(url==='/')data=data.toString().replace('<head>','<head><script>const original=fetch;window.fetch=(...args)=>sessionStorage.offline?Promise.reject(Error()):original(...args)</script>');
 if(url==='/app.js')data=data.toString().replace('["localhost", "127.0.0.1", "::1"]','[]');
 res.setHeader('Content-Type',url.endsWith('.js')?'text/javascript':url.endsWith('.css')?'text/css':'text/html');res.end(data)
 }catch{res.writeHead(404).end()}
});
server.listen(0,'127.0.0.1');
await new Promise(r=>server.once('listening',r));
try{
const profile=await mkdtemp(tmpdir()+'/p28-');
const {stdout}=await promisify(execFile)(process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless','--no-first-run','--disable-background-networking','--user-data-dir='+profile,'--virtual-time-budget=10000','--dump-dom','http://127.0.0.1:'+server.address().port+'/test'],{timeout:30000});
const result=stdout.match(/<pre>(.*?)<\/pre>/s)?.[1];
console.log(result);assert.match(result,/^timer 00:00:0[1-9] passed$/);assert.equal(state.sessions.length,1);
}finally{server.close()}
