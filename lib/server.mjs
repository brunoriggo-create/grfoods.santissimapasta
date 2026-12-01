// GR FOODS Central — servidor (v0.1). Painel privado do dono: um único usuário administrador.
import {randomBytes,randomUUID,scrypt as scryptCallback,timingSafeEqual,createHash} from 'node:crypto';
import {promisify} from 'node:util';
const scrypt=promisify(scryptCallback);
const COOKIE='__Host-grfoods_central';
export const LIMITS={tasks:300,decisions:100,log:150,rows:40,leads:500};
export const LEAD_STATUS=['novo','proposta','entrevista','territorio','contrato','ativo','perdido'];
export const LEAD_PROFILE=['iniciante','domiciliar','darkkitchen','negocio'];
const validDate=v=>v===''||(typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&new Date(v).toISOString().slice(0,10)===v);
export const STATUS=['todo','doing','done'];
const bad=(message,status=400)=>Object.assign(new Error(message),{status});
const digest=s=>createHash('sha256').update(s).digest('hex');
const clean=(v,n=200)=>typeof v==='string'?v.trim().slice(0,n):'';
const email=v=>clean(v,180).toLowerCase();
const validEmail=v=>/^\S+@\S+\.\S+$/.test(v);
const equal=(a,b)=>typeof a==='string'&&typeof b==='string'&&Buffer.byteLength(a)===Buffer.byteLength(b)&&timingSafeEqual(Buffer.from(a),Buffer.from(b));
const iso=t=>new Date(t).toISOString();
export async function hashPassword(password){if(typeof password!=='string'||password.length<12||password.length>128)throw bad('Use uma senha entre 12 e 128 caracteres.');const salt=randomBytes(16).toString('hex');const h=await scrypt(password,salt,64);return salt+':'+h.toString('hex');}
async function checkPassword(password,stored){if(typeof password!=='string'||password.length>128)return false;const [salt,expected]=(stored||'00:00').split(':');const h=await scrypt(password,salt,64);return equal(h.toString('hex'),expected);}
export async function mutate(store,key,fn,initial){for(let i=0;i<8;i++){const old=await store.getWithMetadata(key,{type:'json',consistency:'strong'});const data=old?.data||initial();const result=await fn(data);const w=await store.setJSON(key,data,old?{onlyIfMatch:old.etag}:{onlyIfNew:true});if(w.modified)return result;}throw bad('Outro registro está sendo salvo. Tente novamente.',409);}

import {seedTasks,seedDecisions,seedTables} from './seed.mjs';
import {DOCUMENTO} from './documento.mjs';
const emptyState=()=>({users:[],tasks:seedTasks(),decisions:seedDecisions(),tables:seedTables(),leads:[],log:[]});

export function createApp({store,env={},now=()=>Date.now()}){
const json=(data,status=200,extra={})=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...extra}});
const read=async()=>await store.get('central',{type:'json',consistency:'strong'})||emptyState();
const core=fn=>mutate(store,'central',fn,emptyState);
const cookie=(token,age=28800)=>`${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${age}`;
async function session(req,state){
 const token=(req.headers.get('cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1);
 if(!token||!/^[a-f0-9]{64}$/.test(token))return null;
 const row=await store.get('session/'+digest(token),{type:'json',consistency:'strong'});
 if(!row||row.expires<=now())return null;
 const u=state.users.find(x=>x.id===row.userId);if(!u||u.epoch!==row.epoch)return null;
 return {...u,sessionKey:'session/'+digest(token)};
}
async function loginSession(u){const token=randomBytes(32).toString('hex');await store.setJSON('session/'+digest(token),{userId:u.id,epoch:u.epoch,expires:now()+8*3600e3});return cookie(token);}
async function limit(req,scope){const ip=req.headers.get('x-nf-client-connection-ip')||'unknown';const key='limit/'+digest(ip+'|'+scope);
 const n=await mutate(store,key,d=>{if(d.expires<=now()){d.n=0;d.expires=now()+15*60e3}d.n++;return d.n},()=>({n:0,expires:0}));if(n>10)throw bad('Muitas tentativas. Aguarde 15 minutos.',429);}
const view=s=>({user:{email:s.users[0]?.email},doc:DOCUMENTO,tasks:s.tasks,decisions:s.decisions,tables:s.tables,leads:s.leads||[],log:s.log,limits:LIMITS});
const addLog=(d,text)=>{d.log.unshift({at:iso(now()),text});d.log=d.log.slice(0,LIMITS.log)};

async function handle(req){try{
 const origin=new URL(req.url).origin;
 if(env.APP_ORIGIN&&new URL(env.APP_ORIGIN).origin!==origin)throw bad('Acesse pelo endereço principal configurado da Central.',403);
 if(req.method==='POST'&&req.headers.get('origin')!==origin)throw bad('Origem de solicitação inválida.',403);
 const state=await read();const u=await session(req,state);
 if(req.method==='GET'){if(!u)return json({error:'Faça login para acessar.',setupNeeded:!state.users.length},401);return json(view(state));}
 if(req.method!=='POST')throw bad('Método não permitido.',405);
 if(!req.headers.get('content-type')?.startsWith('application/json'))throw bad('Formato inválido.',415);
 const raw=await req.text();if(Buffer.byteLength(raw)>60000)throw bad('Conteúdo muito grande.',413);
 let b;try{b=JSON.parse(raw)}catch{throw bad('Dados inválidos.')}
 const action=clean(b.action,30);
 if(['login','setup','recover-admin'].includes(action))await limit(req,action);
 if(action==='setup'){
  if(state.users.length)throw bad('Central já ativada.',403);
  if(!validEmail(email(env.ADMIN_EMAIL))||!env.SETUP_TOKEN||env.SETUP_TOKEN.length<32)throw bad('Configure ADMIN_EMAIL e SETUP_TOKEN no Netlify antes de ativar.',503);
  if(!equal(clean(b.setupToken,256),env.SETUP_TOKEN))throw bad('Chave de ativação inválida.',403);
  const admin={id:randomUUID(),email:email(env.ADMIN_EMAIL),password:await hashPassword(b.password),epoch:0};
  await core(d=>{if(d.users.length)throw bad('Central já ativada.',403);d.users.push(admin)});
  return json({ok:true},200,{'Set-Cookie':await loginSession(admin)});
 }
 if(action==='recover-admin'){
  if(!env.SETUP_TOKEN||env.SETUP_TOKEN.length<32||!equal(clean(b.setupToken,256),env.SETUP_TOKEN))throw bad('Chave de recuperação inválida.',403);
  const password=await hashPassword(b.password);
  await core(d=>{const a=d.users[0];if(!a)throw bad('Central ainda não ativada.');a.password=password;a.epoch++});
  return json({ok:true});
 }
 if(action==='login'){
  const user=state.users.find(x=>x.email===email(b.email));const valid=await checkPassword(b.password,user?.password);
  if(!user||!valid)throw bad('E-mail ou senha inválidos.',401);
  return json({ok:true},200,{'Set-Cookie':await loginSession(user)});
 }
 if(!u)throw bad('Faça login para continuar.',401);
 if(action==='logout'){await store.delete(u.sessionKey);return json({ok:true},200,{'Set-Cookie':cookie('',0)});}
 if(action==='save-task'){
  if(!STATUS.includes(b.status))throw bad('Situação inválida.');
  await core(d=>{const x=d.tasks.find(t=>t.id===b.id);if(!x)throw bad('Item não encontrado.',404);
   const note=clean(b.note,400);if(x.status!==b.status)addLog(d,`${x.title}: ${({todo:'pendente',doing:'em andamento',done:'feito'})[x.status]} → ${({todo:'pendente',doing:'em andamento',done:'feito'})[b.status]}`);
   x.status=b.status;x.note=note;x.updatedAt=iso(now())});return json(view(await read()));}
 if(action==='add-task'){
  const title=clean(b.title,160),section=clean(b.section,60);if(!title)throw bad('Informe o título.');
  await core(d=>{if(d.tasks.length>=LIMITS.tasks)throw bad('Limite de itens atingido.',409);if(!d.tasks.some(t=>t.section===section))throw bad('Seção inválida.');
   const id='t'+randomBytes(4).toString('hex');d.tasks.push({id,section,title,status:'todo',note:'',updatedAt:iso(now())});addLog(d,'Novo item: '+title)});return json(view(await read()));}
 if(action==='del-task'){await core(d=>{const x=d.tasks.find(t=>t.id===b.id);if(!x)throw bad('Item não encontrado.',404);d.tasks=d.tasks.filter(t=>t.id!==b.id);addLog(d,'Item removido: '+x.title)});return json(view(await read()));}
 if(action==='save-decision'){
  if(!['open','done'].includes(b.status))throw bad('Situação inválida.');
  await core(d=>{const x=d.decisions[Number(b.index)];if(!x)throw bad('Decisão não encontrada.',404);
   if(x.status!==b.status)addLog(d,`Decisão "${x.title}": ${b.status==='done'?'decidida':'reaberta'}`);x.status=b.status;x.decision=clean(b.decision,400)});return json(view(await read()));}
 if(action==='add-decision'){
  const title=clean(b.title,120);if(!title)throw bad('Informe o assunto.');
  await core(d=>{if(d.decisions.length>=LIMITS.decisions)throw bad('Limite atingido.',409);d.decisions.push({title,a:clean(b.a,300),b:clean(b.b,300),status:'open',decision:''});addLog(d,'Nova decisão em aberto: '+title)});return json(view(await read()));}
 if(action==='save-table'){
  if(!['conditions','territory'].includes(b.name))throw bad('Tabela inválida.');
  if(!Array.isArray(b.rows)||b.rows.length>LIMITS.rows)throw bad('Tabela inválida.');
  await core(d=>{const cols=d.tables[b.name].cols.length;d.tables[b.name].rows=b.rows.map(r=>{if(!Array.isArray(r)||r.length!==cols)throw bad('Tabela inválida.');return r.map(c=>clean(c,160))});addLog(d,'Tabela atualizada: '+(b.name==='conditions'?'condições comerciais':'exclusividade territorial'))});return json(view(await read()));}
 if(action==='add-lead'){
  const name=clean(b.name,120);if(!name)throw bad('Informe o nome.');const phone=clean(b.phone,30).replace(/[^\d+()\- ]/g,''),mail=email(b.email);if(mail&&!validEmail(mail))throw bad('E-mail inválido.');
  if(!phone&&!mail)throw bad('Informe o WhatsApp ou o e-mail.');if(!LEAD_PROFILE.includes(b.profile))throw bad('Escolha o perfil.');
  await core(d=>{d.leads=d.leads||[];if(d.leads.length>=LIMITS.leads)throw bad('Limite de interessados atingido.',409);
   d.leads.unshift({id:'l'+randomBytes(4).toString('hex'),name,phone,email:mail,city:clean(b.city,80),uf:clean(b.uf,2).toUpperCase(),bairro:clean(b.bairro,80),profile:b.profile,source:clean(b.source,60),status:'novo',nextContact:'',notes:clean(b.notes,500),createdAt:iso(now()),updatedAt:iso(now())});addLog(d,'Novo interessado: '+name)});return json(view(await read()));}
 if(action==='save-lead'){
  if(!LEAD_STATUS.includes(b.status))throw bad('Situação inválida.');if(!validDate(b.nextContact||''))throw bad('Data inválida.');
  await core(d=>{const x=(d.leads||[]).find(l=>l.id===b.id);if(!x)throw bad('Interessado não encontrado.',404);
   if(x.status!==b.status)addLog(d,`Interessado ${x.name}: ${x.status} → ${b.status}`);x.status=b.status;x.nextContact=b.nextContact||'';x.notes=clean(b.notes,500);x.updatedAt=iso(now())});return json(view(await read()));}
 if(action==='del-lead'){await core(d=>{const x=(d.leads||[]).find(l=>l.id===b.id);if(!x)throw bad('Interessado não encontrado.',404);d.leads=d.leads.filter(l=>l.id!==b.id);addLog(d,'Interessado removido: '+x.name)});return json(view(await read()));}
 throw bad('Ação inválida.');
}catch(e){return json({error:e.status?e.message:'Erro interno.'},e.status||500);}}
return {handle};
}
