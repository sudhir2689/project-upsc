import {timeEnabled,readClasses} from '../time.mjs';
import mongoose from 'mongoose';
import {createHmac,createHash,timingSafeEqual} from 'node:crypto';
import {seed,validateState} from '../../public/core.js';
const KEY='owner';
const SESSION_SECONDS=90*86400;
const MIN_PASSWORD_LENGTH=8;
const schema=new mongoose.Schema({_id:String,revision:{type:Number,required:true},state:{type:mongoose.Schema.Types.Mixed,required:true}},{timestamps:true,minimize:false});
const Workspace=mongoose.models.Workspace||mongoose.model('Workspace',schema);
const response=(statusCode,data,extra={})=>({statusCode,headers:{'Content-Type':'application/json','Cache-Control':'no-store',...extra},body:JSON.stringify(data)});
const equal=(a,b)=>timingSafeEqual(createHash('sha256').update(String(a)).digest(),createHash('sha256').update(String(b)).digest());
const sign=exp=>createHmac('sha256',process.env.SESSION_SECRET).update(String(exp)+':'+createHash('sha256').update(process.env.APP_PASSWORD).digest('hex')).digest('hex');
const secureCookie=(token,max)=>'p28_session='+token+'; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age='+max;
const authenticated=e=>{const match=(e.headers.cookie||'').match(/(?:^|;\s*)p28_session=([^;]+)/);if(!match)return false;const [exp,sig]=match[1].split('.');return Number(exp)>Date.now()&&Number(exp)<=Date.now()+SESSION_SECONDS*1000&&equal(sig,sign(exp))};
let connection;
async function connect(){if(mongoose.connection.readyState===1)return;connection??=mongoose.connect(process.env.MONGODB_URI,{serverSelectionTimeoutMS:8000,maxPoolSize:5}).catch(e=>{connection=null;throw e});await connection}
export async function handler(event){
 console.log("Environment check:", {
   MONGODB_URI: Boolean(process.env.MONGODB_URI),
   APP_PASSWORD: Boolean(process.env.APP_PASSWORD),
   SESSION_SECRET: Boolean(process.env.SESSION_SECRET),
   passwordValid: (process.env.APP_PASSWORD?.length || 0) >= MIN_PASSWORD_LENGTH,
   secretValid: (process.env.SESSION_SECRET?.length || 0) >= 32
 });
 if(!process.env.MONGODB_URI||!process.env.APP_PASSWORD||process.env.APP_PASSWORD.length<MIN_PASSWORD_LENGTH||!process.env.SESSION_SECRET||process.env.SESSION_SECRET.length<32)return response(503,{error:'Cloud credentials have not been configured securely'});
 const method=event.httpMethod;
 if(!['GET','POST','PUT'].includes(method))return response(405,{error:'Method not allowed'});
 if(method!=='GET'){
  const origin=event.headers.origin;
  if(origin){try{if(new URL(origin).host!==event.headers.host)return response(403,{error:'Origin forbidden'})}catch{return response(403,{error:'Origin forbidden'})}}
  if(!event.headers['content-type']?.startsWith('application/json'))return response(415,{error:'JSON required'});
 }
 let body;try{if((event.body?.length||0)>4*1024*1024)return response(413,{error:'Workspace exceeds size limit'});body=event.body?JSON.parse(event.body):{}}catch{return response(400,{error:'Invalid JSON'})}
 if(method==='POST'){
  if(body.action==='time-list'){
   if(!authenticated(event))return response(401,{error:'Sign in required'});
   if(!timeEnabled())return response(200,{classes:[]});
   try{return response(200,{classes:await readClasses()})}
   catch{return response(502,{error:'TIME schedule unavailable. Check Apps Script deployment and token.'})}
  }
  if(body.action==='login'){if(!equal(body.password||'',process.env.APP_PASSWORD)){await new Promise(r=>setTimeout(r,600));return response(401,{error:'Invalid password'})}const exp=Date.now()+SESSION_SECONDS*1000;return response(200,{ok:true},{'Set-Cookie':secureCookie(exp+'.'+sign(exp),SESSION_SECONDS)})}
  if(body.action==='logout')return response(200,{ok:true},{'Set-Cookie':secureCookie('',0)});
  return response(400,{error:'Unknown action'});
 }
 if(!authenticated(event))return response(401,{error:'Sign in required'});
 try{
  await connect();
  if(method==='GET'){let doc=await Workspace.findById(KEY).lean();if(!doc){try{doc=await Workspace.create({_id:KEY,revision:0,state:seed()})}catch(e){if(e.code!==11000)throw e;doc=await Workspace.findById(KEY).lean()}}return response(200,{state:doc.state,revision:doc.revision,timeEnabled:timeEnabled()})}
  if(!Number.isInteger(body.revision)||body.revision<0)return response(400,{error:'Invalid revision'});
  try{validateState(body.state)}catch{return response(400,{error:'Invalid study data'})}
  const doc=await Workspace.findOneAndUpdate({_id:KEY,revision:body.revision},{$set:{state:body.state},$inc:{revision:1}},{new:true}).lean();
  if(!doc)return response(409,{error:'Workspace changed on another device. Export local edits before reloading.'});
  return response(200,{revision:doc.revision});
 }catch(e){console.error('Database operation failed:',e.name);return response(503,{error:'Database unavailable; check Atlas connection and access settings'})}
}
