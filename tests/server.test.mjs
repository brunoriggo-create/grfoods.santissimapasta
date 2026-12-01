import{test}from'node:test';import assert from'node:assert/strict';import{createApp}from'../lib/server.mjs';
class MemoryStore{m=new Map();n=0;async get(k){return structuredClone(this.m.get(k)?.data||null)}async getWithMetadata(k){return structuredClone(this.m.get(k)||null)}async setJSON(k,d,o={}){const old=this.m.get(k);if(o.onlyIfNew&&old||o.onlyIfMatch&&old?.etag!==o.onlyIfMatch)return{modified:false};const etag=String(++this.n);this.m.set(k,{data:structuredClone(d),etag});return{modified:true,etag}}async delete(k){this.m.delete(k)}}
const origin='https://central.example.com';
const env={ADMIN_EMAIL:'dono@example.com',SETUP_TOKEN:'a'.repeat(64),APP_ORIGIN:origin};
function client(app){let cookie='';return{async post(body,o=origin){const r=await app.handle(new Request(origin+'/api/central',{method:'POST',headers:{origin:o,'content-type':'application/json',cookie,'x-nf-client-connection-ip':'127.0.0.1'},body:JSON.stringify(body)}));if(r.headers.has('set-cookie'))cookie=r.headers.get('set-cookie').split(';')[0];return{status:r.status,data:await r.json()}},async get(){const r=await app.handle(new Request(origin+'/api/central',{headers:{cookie}}));return{status:r.status,data:await r.json()}}}}
const pw='senha-segura-1234';
async function boot(){const store=new MemoryStore(),app=createApp({store,env}),c=client(app);return{store,app,c}}

test('ativação única, login e proteção de acesso',async()=>{
 const{app,c}=await boot();
 assert.equal((await c.get()).status,401);assert.equal((await c.get()).data.setupNeeded,true);
 assert.equal((await c.post({action:'setup',setupToken:'x'.repeat(40),password:pw})).status,403);
 assert.equal((await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:'curta'})).status,400);
 assert.equal((await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw})).status,200);
 assert.equal((await client(app).post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw})).status,403);
 const g=await c.get();assert.equal(g.status,200);assert.equal(g.data.user.email,'dono@example.com');assert.ok(g.data.tasks.length>20);
 assert.equal((await client(app).get()).status,401);
 assert.equal((await client(app).post({action:'save-task',id:'t1',status:'done'})).status,401);
 const o=client(app);assert.equal((await o.post({action:'login',email:'dono@example.com',password:'errada-errada-12'})).status,401);
 assert.equal((await o.post({action:'login',email:'dono@example.com',password:pw})).status,200);assert.equal((await o.get()).status,200);
 assert.equal((await o.post({action:'logout'})).status,200);assert.equal((await o.get()).status,401);
 assert.equal((await c.post({action:'save-task',id:'t1',status:'done'},'https://evil.example')).status,403);
});

test('acompanhamento: situação, nota, registro de atualizações e novos itens',async()=>{
 const{c}=await boot();await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw});
 const first=(await c.get()).data.tasks.find(t=>t.status==='todo');
 let r=await c.post({action:'save-task',id:first.id,status:'doing',note:'em curso'});assert.equal(r.status,200);
 const x=r.data.tasks.find(t=>t.id===first.id);assert.equal(x.status,'doing');assert.equal(x.note,'em curso');assert.ok(x.updatedAt);
 assert.match(r.data.log[0].text,/pendente → em andamento/);
 assert.equal((await c.post({action:'save-task',id:first.id,status:'xx'})).status,400);
 assert.equal((await c.post({action:'save-task',id:'nao',status:'done'})).status,404);
 r=await c.post({action:'add-task',section:'Plataforma',title:'Novo item'});assert.equal(r.status,200);const n=r.data.tasks.at(-1);assert.equal(n.title,'Novo item');
 assert.equal((await c.post({action:'add-task',section:'Inexistente',title:'x'})).status,400);
 r=await c.post({action:'del-task',id:n.id});assert.ok(!r.data.tasks.some(t=>t.id===n.id));
});

test('decisões e tabelas editáveis',async()=>{
 const{c}=await boot();await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw});
 let r=await c.post({action:'save-decision',index:0,status:'done',decision:'R$ 1.499,00 em 12x'});assert.equal(r.data.decisions[0].status,'done');assert.equal(r.data.decisions[0].decision,'R$ 1.499,00 em 12x');
 assert.equal((await c.post({action:'save-decision',index:99,status:'done'})).status,404);
 r=await c.post({action:'add-decision',title:'Nova',a:'A',b:'B'});assert.equal(r.data.decisions.at(-1).status,'open');
 const rows=(await c.get()).data.tables.territory.rows.map(x=>[...x]);rows[0][3]='20';
 r=await c.post({action:'save-table',name:'territory',rows});assert.equal(r.data.tables.territory.rows[0][3],'20');
 assert.equal((await c.post({action:'save-table',name:'territory',rows:[['a']]})).status,400);
 assert.equal((await c.post({action:'save-table',name:'outra',rows})).status,400);
});

test('recuperação de acesso exige a chave de ativação',async()=>{
 const{app,c}=await boot();await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw});
 const o=client(app);assert.equal((await o.post({action:'recover-admin',setupToken:'b'.repeat(64),password:'outra-senha-1234'})).status,403);
 assert.equal((await o.post({action:'recover-admin',setupToken:env.SETUP_TOKEN,password:'outra-senha-1234'})).status,200);
 assert.equal((await c.get()).status,401);assert.equal((await o.post({action:'login',email:'dono@example.com',password:'outra-senha-1234'})).status,200);
});

test('CRM: cadastro de interessados, funil e validações',async()=>{
 const{c}=await boot();await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw});
 assert.equal((await c.post({action:'add-lead',name:'',phone:'7199',profile:'iniciante'})).status,400);
 assert.equal((await c.post({action:'add-lead',name:'Ana',profile:'iniciante'})).status,400);
 assert.equal((await c.post({action:'add-lead',name:'Ana',phone:'71999990000',profile:'xx'})).status,400);
 assert.equal((await c.post({action:'add-lead',name:'Ana',phone:'71999990000',email:'x',profile:'iniciante'})).status,400);
 let r=await c.post({action:'add-lead',name:'Ana',phone:'(71) 99999-0000',city:'Salvador',uf:'ba',bairro:'Pituba',profile:'domiciliar',source:'instagram'});assert.equal(r.status,200);
 const l=r.data.leads[0];assert.equal(l.uf,'BA');assert.equal(l.status,'novo');
 r=await c.post({action:'save-lead',id:l.id,status:'proposta',nextContact:'2026-12-01',notes:'enviar proposta'});assert.equal(r.data.leads[0].status,'proposta');assert.equal(r.data.leads[0].nextContact,'2026-12-01');
 assert.match(r.data.log[0].text,/novo → proposta/);
 assert.equal((await c.post({action:'save-lead',id:l.id,status:'x'})).status,400);assert.equal((await c.post({action:'save-lead',id:l.id,status:'novo',nextContact:'amanhã'})).status,400);
 assert.equal((await c.post({action:'save-lead',id:'zz',status:'novo'})).status,404);
 r=await c.post({action:'del-lead',id:l.id});assert.equal(r.data.leads.length,0);
});

test('documento interno só é entregue depois do login',async()=>{
 const{c}=await boot();
 const anon=await c.get();assert.equal(anon.status,401);assert.equal(anon.data.doc,undefined);
 await c.post({action:'setup',setupToken:env.SETUP_TOKEN,password:pw});
 const logged=await c.get();assert.equal(logged.status,200);assert.match(logged.data.doc,/Programa de Parceiros/);
});
