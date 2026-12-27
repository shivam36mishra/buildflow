// Local production-upgrade contract checks; mocked database and email, real HTTP routes.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Readable } from 'node:stream';
import { setTimeout as delay } from 'node:timers/promises';
import { readBudget, canonicalBudget } from '../src/services/budget.js';
import * as uiBudget from '../../frontend/src/utils/budget.ts';
import { clientRateLimitKey } from '../src/middleware/security.js';
import { validateEnv } from '../src/config/env.js';
import { encryptArchive, decryptArchive } from '../scripts/backup-codec.js';

test('currency parser: exact units, historical records and validation on frontend/API', () => {
  for (const [input, expected] of [['2.5cr',25000000],['2.5',25000000],['₹2,50,00,000',25000000],['₹2,000.25',2000.25],['6 lakh',600000],['₹0.01',0.01],['1.25k',1250],['cement',null],['₹0',null],['-2 Cr',null],['₹0.001',null],['₹12,34',null],['1e6',null],['₹1000000000001',null]]) {
    assert.equal(readBudget(input), expected, input);
    assert.equal(uiBudget.readBudget(input), expected, input);
    assert.equal(uiBudget.canonicalBudget(input),canonicalBudget(input));
  }
  assert.equal(uiBudget.budgetFromInput('2.25','100000'), '₹225000');
  assert.deepEqual(uiBudget.portfolioBudget([{budget:'2.5Cr'},{budget:'₹20.25'},{budget:'bad'}]), {total:25000020.25,invalid:1});
  assert.equal(uiBudget.budgetFromInput('abc','1'),null);
});

test('Render client rate key only trusts the configured public edge, ignores spoofed and malformed headers otherwise', () => {
  const req = (ip,edge) => ({ip, socket:{remoteAddress:ip},get: name => name === 'CF-Connecting-IP' ? edge : undefined});
  const env = {TRUST_RENDER_EDGE:'1',RENDER:'true',NODE_ENV:'production'};
  assert.equal(clientRateLimitKey(req('10.0.0.1','203.0.113.1'),env),'203.0.113.1');
  assert.notEqual(clientRateLimitKey(req('10.0.0.1','203.0.113.1'),env), clientRateLimitKey(req('10.0.0.1','203.0.113.2'),env));
  assert.equal(clientRateLimitKey(req('10.0.0.1','203.0.113.1'),{}),'10.0.0.1');
  assert.equal(clientRateLimitKey(req('10.0.0.1','203.0.113.1, 203.0.113.2'),env),'10.0.0.1');
  assert.equal(clientRateLimitKey(req('10.0.0.1','2001:db8::1'),env),clientRateLimitKey(req('10.0.0.1','2001:db8::2'),env));
  const config={MONGODB_URI:'mongodb://localhost/test',JWT_SECRET:'x'.repeat(40),CLIENT_URL:'https://buildflow.example',...env};
  assert.equal(validateEnv(config),5000);
  assert.throws(()=>validateEnv({...config,RENDER:'false'}), /TRUST_RENDER_EDGE/);
  assert.throws(()=>validateEnv({...config,TRUST_PROXY_HOPS:'1'}), /TRUST_RENDER_EDGE/);
  assert.throws(()=>validateEnv({...config,RESEND_API_KEY:'test-only'}), /email settings/);
});

test('encrypted backup authenticates contents and refuses wrong keys, tampering and overwrite', async () => {
  const dir=await mkdtemp(path.join(tmpdir(),'bf-codec-test-'));
  try {
    const file=path.join(dir,'test.bfbak'), out=path.join(dir,'archive');
    const payload=Buffer.from('sample private test archive\n'.repeat(1000));
    const key='test-only-long-backup-passphrase';
    await encryptArchive(Readable.from(payload),file,key);
    const blob=await readFile(file);
    assert.ok(!blob.includes(payload.subarray(0,80)));
    await decryptArchive(file,out,key);assert.deepEqual(await readFile(out),payload);
    await assert.rejects(encryptArchive(Readable.from(payload),file,key),/EEXIST/);
    assert.deepEqual(await readFile(file),blob);
    await assert.rejects(decryptArchive(file,path.join(dir,'wrong'),'wrong-test-only-backup-passphrase'),/authentication failed/);
    blob[50]^=1;await writeFile(file,blob);
    await assert.rejects(decryptArchive(file,path.join(dir,'damaged'),key),/authentication failed/);
  } finally {await rm(dir,{recursive:true,force:true});}
});

test('new production APIs: budgets, assignments, email recovery and verification', async t => {
  process.env.NODE_ENV='test';process.env.JWT_SECRET='test-only-production-upgrade-secret-value';
  process.env.CLIENT_URL='http://localhost:5173';
  process.env.RESEND_API_KEY='test-only';process.env.MAIL_FROM='BuildFlow <test@example.test>';process.env.APP_PUBLIC_URL='http://localhost:5173';
  const { userRows, initialPassword }=await import('./mock-store.js');
  const {setTestMailTransport,hashActionToken}=await import('../src/services/accountMail.js');
  const outbox=[];setTestMailTransport(async mail=>outbox.push(mail));
  const {app}=await import('../src/app.js');
  const server=app.listen(0,'127.0.0.1');await once(server,'listening');t.after(()=>new Promise(r=>server.close(r)));
  const base='http://127.0.0.1:'+server.address().port+'/api';
  let cookie='';
  async function call(method,route,body,expected=200,session=cookie,extra={}) {
    const res=await fetch(base+route,{method,headers:{Origin:'http://localhost:5173','X-BuildFlow-Request':'1','Content-Type':'application/json',Cookie:session,...extra},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const json=await res.json();assert.equal(res.status,expected,method+' '+route+': '+JSON.stringify(json));
    return {json,cookie:res.headers.get('set-cookie')?.split(';')[0],headers:res.headers};
  }
  const waitMail=async (count)=>{
    for(let i=0;i<100&&outbox.length<count;i++)await delay(20);
    assert.equal(outbox.length,count);
    const mail=outbox[count-1], url=new URL(mail.text.match(/http[^\s]+/)[0]);
    assert.equal(url.origin,process.env.APP_PUBLIC_URL);
    return new URLSearchParams(url.hash.slice(1)).get('token');
  };
  cookie=(await call('POST','/auth/login',{email:'first@example.test',password:initialPassword},200,'')).cookie;
  const data={name:'A',location:'Delhi',progress:10,budget:'₹2.5 Cr',timeline:'2027',status:'On Track'};
  await call('POST','/projects',{...data,budget:'cement'},400);
  const a=(await call('POST','/projects',data,201)).json;
  assert.equal(a.budget,'₹25000000');
  const b=(await call('POST','/projects',{...data,name:'B',budget:'₹50,000'},201)).json;
  await call('PATCH','/projects/'+a._id,{budget:'-1'},400);
  const worker=(await call('POST','/workers',{name:'Worker A',role:'Mason',phone:'1234567890',location:'Delhi',status:'Active',attendance:96,projectId:a._id},201)).json;
  const task={task:'Foundation',date:'2027-01-15',time:'09:30',status:'In Progress',projectId:a._id,workerId:worker.id};
  await call('POST','/schedules',{...task,projectId:b._id},400);
  const schedule=(await call('POST','/schedules',task,201)).json;
  await call('POST','/schedules',{...task,task:'Duplicate'},400);
  const second=(await call('POST','/schedules',{...task,task:'Another',time:'10:30'},201)).json;
  await call('PATCH','/schedules/'+second.id,{time:'09:30'},400);
  await call('PATCH','/workers/'+worker.id,{projectId:b._id},400);
  await call('PATCH','/schedules/'+schedule.id,{status:'Completed'});
  await call('PATCH','/schedules/'+second.id,{status:'Completed'});
  await call('PATCH','/workers/'+worker.id,{projectId:b._id});
  const report=(await call('GET','/reports?scope=workspace')).json;assert.deepEqual(report.projects,[]);
  const reset=(await call('POST','/auth/forgot-password',{email:'first@example.test'},202,'')).json;
  const unknown=(await call('POST','/auth/forgot-password',{email:'unregistered@example.test'},202,'')).json;
  assert.deepEqual(reset,unknown);
  let token=await waitMail(1);
  const user=userRows[0];assert.equal(user.resetTokenHash,hashActionToken(token));assert.notEqual(user.resetTokenHash,token);
  user.resetTokenExpiresAt=new Date(Date.now()-1000);
  await call('POST','/auth/reset-password',{token,password:'UpdatedPass123'},400,'');
  await call('POST','/auth/forgot-password',{email:'first@example.test'},202,'');token=await waitMail(2);
  await call('POST','/auth/reset-password',{token,password:'short'},400,'');
  await call('POST','/auth/reset-password',{token,password:'UpdatedPass123'},200,'');
  await call('POST','/auth/reset-password',{token,password:'UpdatedPass123'},400,'');
  await call('GET','/auth/me',undefined,401,cookie);
  await call('POST','/auth/login',{email:'first@example.test',password:initialPassword},401,'');
  cookie=(await call('POST','/auth/login',{email:'first@example.test',password:'UpdatedPass123'},200,'')).cookie;
  await call('POST','/auth/verification/resend',{},202);
  token=await waitMail(3);assert.equal(user.verifyTokenHash,hashActionToken(token));
  await call('POST','/auth/verify-email',{token},200,'');
  await call('POST','/auth/verify-email',{token},400,'');
  assert.equal((await call('GET','/auth/me')).json.user.emailVerified,true);
  await call('POST','/auth/forgot-password',{email:'first@example.test'},202,'');
  await call('POST','/auth/forgot-password',{email:'first@example.test'},429,'',{'CF-Connecting-IP':'203.0.113.55'});
  delete process.env.RESEND_API_KEY;
  await call('POST','/auth/forgot-password',{email:'second@example.test'},503,'');
});
