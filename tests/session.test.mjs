import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {handler} from '../netlify/functions/state.mjs';

test('password minimum and persistent cloud session',async t=>{
 Object.assign(process.env,{MONGODB_URI:'unused',SESSION_SECRET:'s'.repeat(32),APP_PASSWORD:'1234567'});
 const post=action=>handler({httpMethod:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({action,password:process.env.APP_PASSWORD})});
 assert.equal((await post('login')).statusCode,503);
 process.env.APP_PASSWORD='12345678';
 t.mock.method(mongoose,"connect",async()=>mongoose); t.mock.method(mongoose.models.LoginWindow,"findOneAndUpdate",()=>({lean:()=>({hits:1})}));
 const start=Date.now();
 t.mock.method(Date,'now',()=>start);
 const cookie=(await post('login')).headers['Set-Cookie'];
 assert.match(cookie,/HttpOnly; Secure; SameSite=Strict; Max-Age=7776000$/);
 const reopen=()=>handler({httpMethod:'GET',headers:{cookie:cookie.split(';')[0]}});
 t.mock.method(mongoose,'connect',async()=>mongoose);
 t.mock.method(mongoose.models.Workspace,'findById',()=>({lean:()=>({state:{},revision:1})}));
 Date.now.mock.mockImplementation(()=>start+89*86400000);
 assert.equal((await reopen()).statusCode,200);
 assert.match((await post('logout')).headers['Set-Cookie'],/^p28_session=;.*Max-Age=0$/);
 Date.now.mock.mockImplementation(()=>start+90*86400000);
 assert.equal((await reopen()).statusCode,401);
});
test("sign-in window rejects attempt nine",async t=>{
 t.mock.method(mongoose.models.LoginWindow,"findOneAndUpdate",()=>({lean:()=>({hits:9})}));
 const result=await handler({httpMethod:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"login",password:process.env.APP_PASSWORD})});
 assert.equal(result.statusCode,429);
});
