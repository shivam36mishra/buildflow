import assert from 'node:assert/strict';
import { test } from 'node:test';
import { once } from 'node:events';
import { budgetScope, projectFinancials, utilizationLabel, expenseTotals } from '../../frontend/src/utils/expenses.ts';
import Expense from '../src/models/Expense.js';

test('project scopes and financials use stable project IDs, exact paise, legacy and invalid-budget handling', () => {
  const projects = [{id:'a',name:'Same name',budget:'₹1000'},{id:'b',name:'Same name',budget:'₹2000'},{id:'c',name:'Missing budget',budget:'invalid'}];
  const expenses = [
    {projectId:'a',amount:100.1,status:'Paid'},
    {projectId:'a',amount:0.2,status:'Paid'},
    {projectId:'a',amount:50.01,status:'Pending'},
    {projectId:'b',amount:2100,status:'Pending'},
    {projectId:null,amount:400,status:'Paid'},
    {projectId:'missing',amount:75,status:'Pending'},
  ];
  const a = budgetScope(projects,expenses,'a'), b = budgetScope(projects,expenses,'b');
  assert.equal(a.paid,100.3); assert.equal(a.pending,50.01);
  assert.equal(a.committed,150.31); assert.equal(a.remaining,849.69);
  assert.equal(b.total,2000); assert.equal(b.paid,0); assert.equal(b.remaining,-100);
  assert.equal(b.utilization,105);
  const all = budgetScope(projects,expenses,'all');
  assert.equal(all.total,3000); assert.equal(all.committed,2725.31);
  assert.equal(all.invalid,1); assert.equal(all.remaining,null);
  const legacy=budgetScope(projects,expenses,'unassigned');
  assert.equal(legacy.paid,400); assert.equal(legacy.pending,75);
  assert.equal(legacy.remaining,null); assert.equal(legacy.utilization,null);
  assert.equal(budgetScope(projects,expenses,'c').remaining,null);
  assert.equal(budgetScope(projects,expenses,'no-match').scope,'all');
  assert.equal(budgetScope([],expenses,'all').remaining,null);
  const finances = projectFinancials(projects,expenses);
  assert.equal(finances.get('a').committed,150.31);
  assert.equal(finances.get('b').remaining,-100);
  assert.equal(finances.get('c').remaining,null);
  assert.equal(utilizationLabel(400/25000000*100),'<0.01%');
  assert.equal(utilizationLabel(0),'0.0%'); assert.equal(utilizationLabel(null),'N/A');
  assert.equal(expenseTotals([{status:'Paid',amount:0.1},{status:'Pending',amount:0.2}]).committed,0.3);
});

test('project-linked expense API: create, legacy allocation, reassign, account isolation, safe deletion, reports', async t => {
  process.env.NODE_ENV='test';
  process.env.JWT_SECRET='test-only-project-budget-secret-length';
  process.env.CLIENT_URL='http://localhost:5173';
  const {rows, first, initialPassword}=await import('./mock-store.js');
  const {app}=await import('../src/app.js');
  const server=app.listen(0,'127.0.0.1'); await once(server,'listening'); t.after(()=>new Promise(r=>server.close(r)));
  const base='http://127.0.0.1:'+server.address().port+'/api';
  let cookie='';
  async function call(method,route,body,status=200,session=cookie) {
    const res=await fetch(base+route,{method,headers:{Origin:'http://localhost:5173','X-BuildFlow-Request':'1','Content-Type':'application/json',...(session?{Cookie:session}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
    const json=await res.json();assert.equal(res.status,status,method+' '+route+': '+JSON.stringify(json));
    return {json,cookie:res.headers.get('set-cookie')?.split(';')[0]};
  }
  cookie=(await call('POST','/auth/login',{email:'first@example.test',password:initialPassword},200,'')).cookie;
  const other=(await call('POST','/auth/login',{email:'second@example.test',password:initialPassword},200,'')).cookie;
  const data={name:'A',location:'Delhi',progress:10,budget:'₹1000',timeline:'2027',status:'On Track'};
  const a=(await call('POST','/projects',data,201)).json;
  const b=(await call('POST','/projects',{...data,name:'B'},201)).json;
  const c=(await call('POST','/projects',{...data,name:'Other account'},201,other)).json;
  const expense={date:'2027-01-01',description:'Cement',category:'Materials',amount:100.25,status:'Paid'};
  await call('POST','/expenses',expense,400);
  await call('POST','/expenses',{...expense,projectId:null},400);
  await call('POST','/expenses',{...expense,projectId:c._id},400);
  await call('POST','/expenses',{...expense,projectId:'not-an-id'},400);
  const e=(await call('POST','/expenses',{...expense,projectId:a._id,owner:c._id},201)).json;
  assert.equal(e.projectId,String(a._id));assert.equal(e.owner,undefined);
  // Simulate a record that existed before projectId was added to the schema.
  const legacy=await Expense.create({...expense,description:'Legacy expense',amount:200,owner:first});
  delete legacy.projectId;
  assert.equal(rows.get(Expense).length,2);
  const list=(await call('GET','/expenses')).json;
  assert.equal(list.find(r=>r.id===String(legacy._id)).projectId,null);
  const legacyReport=(await call('GET','/reports')).json;
  assert.equal(legacyReport.summary.paidExpenses,300.25);
  assert.equal(legacyReport.expenses.find(r=>r.id===String(legacy._id)).projectId,null);
  assert.equal((await call('GET','/expenses',undefined,200,other)).json.length,0);
  await call('GET','/expenses/'+e.id,undefined,404,other);
  await call('PATCH','/expenses/'+e.id,{amount:1},404,other);
  await call('DELETE','/expenses/'+e.id,undefined,404,other);
  await call('PATCH','/expenses/'+e.id,{projectId:c._id},400);
  await call('PATCH','/expenses/'+legacy._id,{amount:300},400);
  await call('PATCH','/expenses/'+legacy._id,{projectId:c._id},400);
  const assigned=(await call('PATCH','/expenses/'+legacy._id,{projectId:b._id})).json;
  assert.equal(assigned.amount,200);assert.equal(assigned.projectId,String(b._id));
  await call('DELETE','/projects/'+a._id,undefined,409);
  await call('PATCH','/expenses/'+e.id,{projectId:b._id,status:'Pending'});
  await call('PATCH','/expenses/'+e.id,{amount:105.25});
  await call('DELETE','/projects/'+a._id);
  await call('DELETE','/projects/'+b._id,undefined,409);
  const snapshot=(await call('GET','/reports?scope=workspace')).json;
  assert.deepEqual(snapshot.expenses.map(r=>r.projectId),[String(b._id),String(b._id)]);
  const report=(await call('GET','/reports')).json;
  assert.equal(report.summary.paidExpenses,200);assert.equal(report.summary.pendingInvoices,105.25);
  await call('DELETE','/expenses/'+e.id);
  await call('DELETE','/expenses/'+legacy._id);
  await call('DELETE','/projects/'+b._id);
  assert.equal((await call('GET','/expenses')).json.length,0);
});
