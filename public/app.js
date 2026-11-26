// GR FOODS Central — painel privado (JavaScript puro, sem etapa de compilação)
const $app=document.getElementById('app');
const h=(tag,attrs={},...kids)=>{const e=document.createElement(tag);for(const[k,v]of Object.entries(attrs||{})){if(k==='class')e.className=v;else if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(v===true)e.setAttribute(k,'');else if(v!==false&&v!=null)e.setAttribute(k,v)}for(const c of kids.flat(Infinity)){if(c==null||c===false)continue;e.append(c.nodeType?c:document.createTextNode(String(c)))}return e};
const fmtDate=s=>s?new Date(s).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'—';
const ST={todo:['Pendente','todo'],doing:['Em andamento','warn'],done:['Feito','']};
let S=null,setupNeeded=false,view='comercial',flash=null,DOC={};
async function api(body){const r=await fetch('/api/central',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||'Não foi possível concluir.');return d}
async function load(){const r=await fetch('/api/central',{cache:'no-store'});if(r.status===401){const d=await r.json().catch(()=>({}));S=null;setupNeeded=!!d.setupNeeded;return}S=await r.json()}
async function act(body,okMsg='Salvo.'){try{const d=await api(body);if(d&&d.tasks)S=d;else await load();flash={ok:okMsg};render();return d}catch(e){flash={err:e.message};render();return null}}
const msgBox=()=>{const m=flash;flash=null;return m?h('div',{class:'msg '+(m.ok?'ok':'err'),role:'status'},m.ok||m.err):null};

// ---------- documento (Markdown simples, renderizado sem innerHTML) ----------
const inline=t=>{const out=[];const re=/\*\*(.+?)\*\*|`([^`]+)`/g;let i=0,m;while((m=re.exec(t))){if(m.index>i)out.push(t.slice(i,m.index));out.push(m[1]!=null?h('strong',{},m[1]):h('code',{},m[2]));i=re.lastIndex}if(i<t.length)out.push(t.slice(i));return out};
function md(text){const nodes=[],lines=text.split('\n');let i=0;
 while(i<lines.length){const l=lines[i];
  if(!l.trim()){i++;continue}
  if(l.startsWith('### ')){nodes.push(h('h3',{},inline(l.slice(4))));i++;continue}
  if(l.startsWith('> ')){nodes.push(h('blockquote',{},inline(l.slice(2))));i++;continue}
  if(l.startsWith('- ')){const li=[];while(i<lines.length&&lines[i].startsWith('- ')){li.push(h('li',{},inline(lines[i].slice(2))));i++}nodes.push(h('ul',{},li));continue}
  if(l.startsWith('|')){const rows=[];while(i<lines.length&&lines[i].startsWith('|')){rows.push(lines[i]);i++}
   const cells=r=>r.split('|').slice(1,-1).map(c=>c.trim());const head=cells(rows[0]),body=rows.slice(2).map(cells);
   nodes.push(h('table',{},h('thead',{},h('tr',{},head.map(c=>h('th',{},inline(c))))),h('tbody',{},body.map(r=>h('tr',{},r.map(c=>h('td',{},inline(c))))))));continue}
  const p=[];while(i<lines.length&&lines[i].trim()&&!/^(### |> |- |\|)/.test(lines[i])){p.push(lines[i]);i++}nodes.push(h('p',{},inline(p.join(' '))))}
 return nodes}
async function loadDoc(){try{const t=await (await fetch('/documento.md')).text();const parts=t.split(/^## /m).slice(1);for(const p of parts){const nl=p.indexOf('\n');const title=p.slice(0,nl).trim();const n=title.match(/^(\d+)\./);DOC[n?n[1]:title]={title,body:p.slice(nl+1)}}}catch{}}
const docView=(key,heading)=>{const d=DOC[key];return h('div',{class:'card doc'},h('h2',{},heading||d?.title||'Documento'),d?md(d.body):h('p',{class:'mute'},'Conteúdo indisponível.'))};

// ---------- autenticação ----------
const field=(label,name,type='text',extra={})=>h('label',{},label,h('input',{name,type,required:true,autocomplete:type==='password'?'current-password':'off',...extra}));
function form(fields,submitLabel,onSubmit){const f=h('form',{onsubmit:async e=>{e.preventDefault();const btn=f.querySelector('button');btn.disabled=true;await onSubmit(Object.fromEntries(new FormData(f)));btn.disabled=false}},...fields,h('button',{type:'submit'},submitLabel));return f}
const shell=(title,sub,...body)=>h('div',{class:'auth'},h('img',{src:'/logo.png',alt:'GR FOODS'}),h('h1',{},title),sub?h('p',{class:'mute'},sub):null,msgBox(),...body);
function renderAuth(){const q=new URLSearchParams(location.search);
 const done=async(fn,d)=>{try{await fn(d);history.replaceState(null,'','/');await load();render()}catch(e){flash={err:e.message};render()}};
 if(q.get('setup')==='1'||setupNeeded&&q.get('recover')!=='1')return shell('Ativar a Central','Use o e-mail de administrador e a chave de ativação definidos no Netlify.',form([field('Chave de ativação','setupToken','password'),field('Nova senha (mínimo de 12 caracteres)','password','password',{minlength:12,autocomplete:'new-password'})],'Ativar',d=>done(x=>api({action:'setup',...x}),d)));
 if(q.get('recover')==='1')return shell('Recuperar acesso','Informe a chave de ativação e escolha uma nova senha.',form([field('Chave de ativação','setupToken','password'),field('Nova senha (mínimo de 12 caracteres)','password','password',{minlength:12,autocomplete:'new-password'})],'Redefinir senha',async d=>{try{await api({action:'recover-admin',...d});history.replaceState(null,'','/');flash={ok:'Senha redefinida. Entre com a nova senha.'}}catch(e){flash={err:e.message}}render()}));
 return shell('GR FOODS Central','Acesso restrito.',form([field('E-mail','email','email',{autocomplete:'username'}),field('Senha','password','password')],'Entrar',d=>done(x=>api({action:'login',...x}),d)))}

// ---------- componentes ----------
const tagOf=st=>h('span',{class:'tag '+ST[st][1]},ST[st][0]);
const count=(list,st)=>list.filter(t=>t.status===st).length;
const progress=list=>{const n=list.length||1;return h('div',{class:'bar',title:`${count(list,'done')} feitos, ${count(list,'doing')} em andamento, ${count(list,'todo')} pendentes`},h('i',{class:'d',style:`width:${count(list,'done')/n*100}%`}),h('i',{class:'g',style:`width:${count(list,'doing')/n*100}%`}))};
const sections=()=>[...new Set(S.tasks.map(t=>t.section))];
function taskTable(list){return h('table',{},h('thead',{},h('tr',{},['Item','Situação','Observação','Atualizado',''].map(x=>h('th',{},x)))),h('tbody',{},list.map(t=>{
 const sel=h('select',{'aria-label':'Situação'},Object.entries(ST).map(([v,[l]])=>h('option',{value:v,selected:t.status===v},l)));
 const note=h('input',{value:t.note||'','aria-label':'Observação',maxlength:400});
 const save=()=>act({action:'save-task',id:t.id,status:sel.value,note:note.value},'Atualizado.');
 sel.addEventListener('change',save);note.addEventListener('change',save);
 return h('tr',{},h('td',{},t.title),h('td',{style:'min-width:140px'},sel),h('td',{style:'min-width:200px'},note),h('td',{class:'mute'},fmtDate(t.updatedAt)),h('td',{},h('button',{class:'ghost small',title:'Remover item',onclick:()=>confirm('Remover "'+t.title+'"?')&&act({action:'del-task',id:t.id},'Item removido.')},'×')))})))}
const addTask=section=>form([h('div',{class:'row'},h('label',{},'Novo item em '+section,h('input',{name:'title',required:true,maxlength:160})))].map(x=>x),'Adicionar',d=>act({action:'add-task',section,title:d.title},'Item adicionado.'));

// ---------- telas ----------
function vResumo(){const all=S.tasks,open=S.decisions.filter(d=>d.status==='open'),val=all.filter(t=>t.section.startsWith('Validações')&&t.status!=='done');
 return h('div',{},h('h1',{},'Resumo'),h('p',{class:'mute'},'Programa de Parceiros Santíssima | Pasta & Rizo — acompanhamento geral.'),msgBox(),
  h('div',{class:'grid'},h('div',{class:'card'},h('div',{class:'big'},count(all,'done')+' de '+all.length),h('div',{class:'mute'},'itens feitos'),progress(all)),
   h('div',{class:'card'},h('div',{class:'big'},count(all,'doing')),h('div',{class:'mute'},'em andamento')),
   h('div',{class:'card'},h('div',{class:'big'},open.length),h('div',{class:'mute'},'decisões em aberto')),
   h('div',{class:'card'},h('div',{class:'big'},val.length),h('div',{class:'mute'},'validações antes do lançamento pendentes'))),
  h('div',{class:'card'},h('h2',{},'Por área'),sections().map(s=>{const l=all.filter(t=>t.section===s);return h('div',{style:'margin:12px 0'},h('b',{},s),h('span',{class:'mute'},` — ${count(l,'done')} de ${l.length} feitos`),progress(l))})),
  open.length?h('div',{class:'notice'},`Há ${open.length} decisões em aberto, entre elas: ${open.slice(0,3).map(d=>d.title).join('; ')}.`):null,
  h('div',{class:'card'},h('h2',{},'Últimas atualizações'),S.log.length?h('table',{},h('tbody',{},S.log.slice(0,12).map(l=>h('tr',{},h('td',{class:'mute',style:'white-space:nowrap'},fmtDate(l.at)),h('td',{},l.text))))):h('p',{class:'mute'},'Nenhuma alteração registrada ainda. As mudanças de situação aparecem aqui.')))}
function vAcomp(){return h('div',{},h('h1',{},'Acompanhamento'),h('p',{class:'mute'},'O que foi feito, o que está em andamento e o que falta.'),msgBox(),
 sections().filter(s=>!s.startsWith('Validações')).map(s=>h('div',{class:'card'},h('h2',{},s),progress(S.tasks.filter(t=>t.section===s)),taskTable(S.tasks.filter(t=>t.section===s)),addTask(s))))}
function vValid(){const s='Validações antes do lançamento';return h('div',{},h('h1',{},'Validações'),h('p',{class:'mute'},'Itens a confirmar antes de divulgar o programa.'),msgBox(),
 h('div',{class:'card'},h('h2',{},s),progress(S.tasks.filter(t=>t.section===s)),taskTable(S.tasks.filter(t=>t.section===s)),addTask(s)),docView('7','Validações previstas no documento'))}
function vDecis(){return h('div',{},h('h1',{},'Decisões e divergências'),h('p',{class:'mute'},'Pontos em que o que já está no ar ou foi combinado difere do documento.'),msgBox(),
 S.decisions.map((d,i)=>{const sel=h('select',{},h('option',{value:'open',selected:d.status==='open'},'Em aberto'),h('option',{value:'done',selected:d.status==='done'},'Decidida'));const txt=h('input',{value:d.decision||'',placeholder:'Decisão tomada',maxlength:400});
  return h('div',{class:'card'},h('div',{class:'row',style:'align-items:center'},h('h2',{style:'margin:0'},d.title),h('span',{class:'tag '+(d.status==='done'?'':'warn'),style:'flex:0 0 auto'},d.status==='done'?'Decidida':'Em aberto')),
   h('div',{class:'vs'},h('div',{},h('b',{},'Combinado / no ar'),d.a),h('div',{},h('b',{},'Documento'),d.b)),
   h('div',{class:'row'},h('label',{},'Situação',sel),h('label',{style:'flex:3 1 260px'},'Decisão',txt),h('button',{class:'small',onclick:()=>act({action:'save-decision',index:i,status:sel.value,decision:txt.value},'Decisão salva.')},'Salvar')))}),
 h('div',{class:'card'},h('h2',{},'Nova decisão'),form([h('div',{class:'row'},h('label',{},'Assunto',h('input',{name:'title',required:true,maxlength:120})),h('label',{},'Hoje',h('input',{name:'a',maxlength:300})),h('label',{},'Proposta',h('input',{name:'b',maxlength:300})))],'Adicionar',d=>act({action:'add-decision',...d},'Decisão adicionada.'))))}
function editTable(name,title,note){const T=S.tables[name];const rows=T.rows.map(r=>[...r]);
 const grid=h('table',{},h('thead',{},h('tr',{},T.cols.map(c=>h('th',{},c)))),h('tbody',{},rows.map((r,ri)=>h('tr',{},r.map((c,ci)=>h('td',{},h('input',{value:c,maxlength:160,'aria-label':T.cols[ci],onchange:e=>{rows[ri][ci]=e.target.value}})))))));
 return h('div',{class:'card'},h('h2',{},title),note?h('p',{class:'mute'},note):null,grid,h('p',{},h('button',{onclick:()=>act({action:'save-table',name,rows},'Tabela salva.')},'Salvar tabela')))}
function vCond(){return h('div',{},h('h1',{},'Condições e território'),msgBox(),h('div',{class:'notice'},'Valores em análise: não divulgar antes de definir as decisões em aberto e de validar com o jurídico.'),
 editTable('conditions','Investimento e condições comerciais','Itens marcados "em análise" divergem do que foi combinado antes. Veja Decisões e divergências.'),
 editTable('territory','Exclusividade territorial','Raios em quilômetros. A sugestão não é referência de mercado pesquisada; ajustar por densidade, logística e demanda. Não divulgar o raio definitivo antes da aprovação.'))}
function vMarcas(){const c=(t,p,n,extra)=>h('div',{class:'card'},h('h2',{},t),h('p',{},h('b',{},p)),h('p',{class:'mute'},n),extra);
 const pill=(txt,cls='')=>h('span',{class:'tag '+cls,style:'margin-right:6px'},txt);
 return h('div',{},h('h1',{},'Estrutura do grupo'),h('p',{class:'mute'},'A GR FOODS reúne as marcas e as soluções que sustentam cada cozinha.'),
  h('div',{class:'card',style:'text-align:center;background:#0b3d2e;color:#fff'},h('h2',{style:'color:#fff;margin:0'},'GR FOODS'),h('p',{style:'margin:4px 0 0;color:#cfe4da'},'Marcas, gastronomia e negócios')),
  h('h3',{},'Na frente: as marcas e cozinhas'),
  h('div',{class:'grid'},
   c('Santíssima Parceiros','Primeira marca em expansão','Pasta & Rizo, só delivery e retirada. Operação própria na Pituba (Salvador/BA) e programa de parceiros licenciados.',h('p',{},pill('Em implantação','warn'),pill('Projeto-piloto'))),
   c('Outras cozinhas e marcas','Em breve','Espaço para as próximas marcas do grupo, como a modalidade Pizza. Serão cadastradas aqui quando entrarem.',h('p',{},pill('A cadastrar','todo')))),
  h('h3',{},'Por trás: os serviços que sustentam as cozinhas'),
  h('div',{class:'grid'},
   c('PADRAZO','Padrão e Prazo','Padronização da cozinha: POPs, checklists, fichas técnicas, CMV e acompanhamento das rotinas.',h('p',{},pill('Bastidor'))),
   c('OMINIFLUX','Serviços digitais','Tecnologia: sites, painéis, portais, cardápios digitais e CRM de interessados.',h('p',{},pill('Bastidor')))),
  h('div',{class:'notice'},'Os clientes e parceiros usam os serviços da PADRAZO e da OMINIFLUX por trás da marca. Os nomes PADRAZO e OMINIFLUX não aparecem nas telas, nos materiais e no site dos parceiros.'))}

const LS=[['novo','Novo interessado'],['proposta','Proposta enviada'],['entrevista','Entrevista agendada'],['territorio','Território em análise'],['contrato','Contrato enviado'],['ativo','Licenciado ativo'],['perdido','Sem interesse']];
const PERFIL={iniciante:'Empreendedor iniciante',domiciliar:'Produtor domiciliar',darkkitchen:'Dark Kitchen',negocio:'Negócio de alimentação existente'};
const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'America/Sao_Paulo'});
const wa=p=>{const d=(p||'').replace(/\D/g,'');return d?'https://wa.me/'+(d.length<=11?'55'+d:d):null};
let leadFilter='';
function vComercial(){const L=S.leads||[],t=today();const due=L.filter(l=>l.nextContact&&l.nextContact<=t&&!['ativo','perdido'].includes(l.status));
 const shown=L.filter(l=>!leadFilter||l.status===leadFilter);
 return h('div',{},h('h1',{},'Comercial'),h('p',{class:'mute'},'Funil de interessados no Programa de Parceiros Santíssima | Pasta & Rizo.'),msgBox(),
  h('div',{class:'card'},h('h2',{},'Canal de venda'),h('p',{},'WhatsApp corporativo GR FOODS: (71) 98435-7866. É o canal oficial para receber interessados e enviar a proposta.'),h('p',{},h('a',{class:'btn',href:'https://wa.me/5571984357866?text='+encodeURIComponent('Olá! Quero conhecer o Programa de Parceiros Santíssima | Pasta & Rizo.'),target:'_blank',rel:'noopener'},'Abrir o WhatsApp GR FOODS'))),
  h('div',{class:'grid',style:'grid-template-columns:repeat(auto-fit,minmax(135px,1fr))'},LS.map(([k,l],i)=>h('div',{class:'card',style:'cursor:pointer;padding:12px;'+(leadFilter===k?'outline:2px solid var(--gold)':''),role:'button',tabindex:0,onclick:()=>{leadFilter=leadFilter===k?'':k;render()}},h('div',{class:'mute'},k==='perdido'?'—':(i+1)+'. '),h('div',{class:'big'},L.filter(x=>x.status===k).length),h('div',{class:'mute'},l)))),
  due.length?h('div',{class:'notice'},`${due.length} contato${due.length>1?'s':''} para fazer hoje ou atrasado${due.length>1?'s':''}: ${due.slice(0,4).map(l=>l.name).join(', ')}.`):null,
  h('div',{class:'card'},h('h2',{},'Interessados'+(leadFilter?' — '+LS.find(x=>x[0]===leadFilter)[1]:'')),leadFilter?h('p',{},h('button',{class:'ghost small',onclick:()=>{leadFilter='';render()}},'Mostrar todos')):null,
   shown.length?h('table',{},h('thead',{},h('tr',{},['Interessado','Região','Situação','Próximo contato / notas',''].map(x=>h('th',{},x)))),h('tbody',{},shown.map(l=>{
    const sel=h('select',{'aria-label':'Situação'},LS.map(([k,n])=>h('option',{value:k,selected:l.status===k},n)));const dt=h('input',{type:'date',value:l.nextContact||'','aria-label':'Próximo contato'});const nt=h('input',{value:l.notes||'',maxlength:500,placeholder:'Notas','aria-label':'Notas'});
    const save=()=>act({action:'save-lead',id:l.id,status:sel.value,nextContact:dt.value,notes:nt.value},'Interessado atualizado.');[sel,dt,nt].forEach(e=>e.addEventListener('change',save));
    const link=wa(l.phone);
    return h('tr',{},h('td',{},h('b',{},l.name),h('div',{class:'mute'},PERFIL[l.profile]),h('div',{class:'mute'},[l.phone,l.email].filter(Boolean).join(' · ')),l.source?h('div',{class:'mute'},'Origem: '+l.source):null,link?h('a',{href:link,target:'_blank',rel:'noopener noreferrer'},'Abrir WhatsApp'):null),
     h('td',{},[l.bairro,l.city,l.uf].filter(Boolean).join(', ')||'—'),h('td',{style:'min-width:150px'},sel),h('td',{style:'min-width:210px'},dt,nt,h('div',{class:'mute'},'Cadastrado em '+fmtDate(l.createdAt))),
     h('td',{},h('button',{class:'ghost small',title:'Remover',onclick:()=>confirm('Remover '+l.name+'?')&&act({action:'del-lead',id:l.id},'Interessado removido.')},'×')))}))):h('p',{class:'mute'},L.length?'Nenhum interessado nesta etapa.':'Nenhum interessado cadastrado ainda. Cadastre abaixo quem chegar pelo WhatsApp, Instagram ou indicação.')),
  h('div',{class:'card'},h('h2',{},'Novo interessado'),form([h('div',{class:'row'},h('label',{},'Nome completo',h('input',{name:'name',required:true,maxlength:120})),h('label',{},'WhatsApp',h('input',{name:'phone',maxlength:30,inputmode:'tel'})),h('label',{},'E-mail',h('input',{name:'email',type:'email',maxlength:180}))),
    h('div',{class:'row'},h('label',{},'Bairro',h('input',{name:'bairro',maxlength:80})),h('label',{},'Cidade',h('input',{name:'city',maxlength:80})),h('label',{style:'flex:0 1 80px'},'UF',h('input',{name:'uf',maxlength:2})),h('label',{},'Perfil',h('select',{name:'profile'},Object.entries(PERFIL).map(([k,v])=>h('option',{value:k},v)))),h('label',{},'Origem',h('input',{name:'source',maxlength:60,placeholder:'Instagram, indicação…'}))),h('label',{},'Notas',h('input',{name:'notes',maxlength:500}))],'Cadastrar',d=>act({action:'add-lead',...d},'Interessado cadastrado.')),
   h('p',{class:'mute'},'Estes dados são pessoais (LGPD): use só para o contato comercial combinado com o interessado. A política de privacidade e a base legal ainda precisam ser validadas.')))}
const NAV=[['comercial','Comercial',vComercial],['prop','Proposta comercial',()=>h('div',{},h('h1',{},'Proposta comercial'),docView('4','Proposta comercial digital — conteúdo integral'))],['cond','Condições e território',vCond],['iscas','Iscas comerciais',()=>h('div',{},h('h1',{},'Iscas comerciais'),docView('2','Iscas comerciais'))],['estrat','Estratégia',()=>h('div',{},h('h1',{},'Estratégia'),docView('1','Estratégia de captação'))],['resumo','Visão geral do projeto',vResumo],['acomp','Acompanhamento',vAcomp],['valid','Validações',vValid],['decis','Decisões',vDecis],
 ['crm','CRM e arquitetura',()=>h('div',{},h('h1',{},'CRM e arquitetura'),docView('5','CRM privado de interessados'),docView('6','Arquitetura digital e entregáveis'))],
 ['marcas','Estrutura do grupo',vMarcas]];
function renderApp(){const cur=NAV.find(n=>n[0]===view)||NAV[0];
 return h('div',{class:'layout'},h('nav',{class:'side'},h('div',{class:'brand'},h('img',{src:'/logo.png',alt:''}),h('div',{},h('b',{},'GR FOODS'),h('small',{},'Central do dono'))),
  NAV.map(([k,l])=>h('a',{class:'nav'+(k===view?' on':''),role:'button',tabindex:0,onclick:()=>{view=k;render();scrollTo(0,0)},onkeydown:e=>{if(e.key==='Enter'){view=k;render()}}},l)),
  h('div',{class:'sp'}),h('div',{class:'mute',style:'padding:6px 8px;font-size:.75rem'},S.user.email),h('button',{class:'ghost',onclick:async()=>{await api({action:'logout'}).catch(()=>{});S=null;await load();render()}},'Sair')),
  h('main',{},cur[2]()))}
function render(){$app.replaceChildren(S?renderApp():renderAuth())}
await Promise.all([load(),loadDoc()]);render();
