// Conteúdo inicial da Central: acompanhamento, validações, decisões e tabelas (editáveis depois no painel).
const t=(section,title,status='todo',note='')=>({section,title,status,note});
export const SECTIONS=['Plataforma','Site e comunicação','Comercial e jurídico','Validações antes do lançamento'];
export const seedTasks=()=>[
 t('Plataforma','Portal Condomínio Parceiro (v2) no ar','done'),
 t('Plataforma','Portal Condomínio Parceiro v2.1 (excluir cadastro)','todo','Arquivos prontos; aguardando sua revisão antes de subir.'),
 t('Plataforma','Painel de Parceiros v0.3 no ar','done','Embalagens, Link Tree, Suporte, andamento da implantação.'),
 t('Plataforma','Teste com a Rigoni Pizzas (parceiro do grupo)','doing'),
 t('Plataforma','Planilha de insumos e fichas técnicas Santíssima','doing','Em preenchimento pelo dono (cerca de 72 horas).'),
 t('Plataforma','Módulo de fichas técnicas no painel (50 fichas, 1 foto do prato)','todo','Começa quando a planilha estiver completa.'),
 t('Plataforma','Ligação da Central com o painel de parceiros (somente leitura)','todo'),
 t('Plataforma','CRM privado de interessados (GR FOODS Expansão)','todo','O documento cita a OMINIFLUX como desenvolvedora; confirmar.'),
 t('Plataforma','Campos de contrato no cadastro do parceiro (assinatura e vigência)','todo'),
 t('Plataforma','Botão de excluir parceiro e cancelar convite','todo'),
 t('Plataforma','Cadastrar as demais cozinhas e marcas do grupo na Central','todo','Depois da Santíssima.'),
 t('Site e comunicação','Seção "Seja um Parceiro" e página /parceiros/ no site principal','done'),
 t('Site e comunicação','Trocar "sem taxa de franquia / sem royalties" por "sem percentual sobre vendas"','doing','ZIP pronto; falta publicar no Netlify.'),
 t('Site e comunicação','Botão flutuante de WhatsApp removido do site','done'),
 t('Site e comunicação','Perfil do WhatsApp Business GR FOODS (descrição e capa)','done'),
 t('Site e comunicação','Vídeo de apresentação da página de parceiros','todo'),
 t('Site e comunicação','Página pública do bairro (santissimapasta.com.br/<bairro>)','todo'),
 t('Site e comunicação','Landing page de captação e formulário de interessados','todo','Fica para depois, conforme combinado.'),
 t('Site e comunicação','Proposta comercial digital (link responsivo)','todo'),
 t('Site e comunicação','Três iscas comerciais em criativos (feed, stories, WhatsApp)','todo'),
 t('Site e comunicação','E-mail de suporte com o domínio da marca','todo'),
 t('Comercial e jurídico','Definir valores: mensalidade e renovação (licenciamento definido: R$ 1.499 em até 12x)','todo','Ver Decisões e divergências.'),
 t('Comercial e jurídico','Tabela de exclusividade territorial','todo'),
 t('Comercial e jurídico','Contrato e termos do parceiro (advogado)','todo'),
 t('Comercial e jurídico','Política de privacidade e base legal do formulário (LGPD)','todo'),
 t('Comercial e jurídico','Lista de prestadores indicados (PDV e outros)','todo'),
 t('Comercial e jurídico','Texto da aba Consultoria','todo'),
 t('Validações antes do lançamento','Parecer jurídico: enquadramento na Lei nº 13.966/2019 (franquia/COF)','todo','Não usar "sem taxa de franquia" nem "sem royalties" até o parecer.'),
 t('Validações antes do lançamento','Validar as marcas no INPI e a cessão da marca ao grupo','todo'),
 t('Validações antes do lançamento','Obrigações contratuais: renovação, cancelamento e exclusividade','todo'),
 t('Validações antes do lançamento','Confirmar tabela territorial, parcelamento e domínios','todo'),
 t('Validações antes do lançamento','Confirmar suporte, condições do InstaDelivery e fornecedores homologados','todo'),
 t('Validações antes do lançamento','Escolher fotografias reais, logomarcas definitivas e contato comercial','todo'),
 t('Validações antes do lançamento','Exigências sanitárias, municipais e política de privacidade','todo'),
].map((x,i)=>({id:'t'+(i+1),...x,updatedAt:null}));
const d=(title,a,b,status='open',decision='')=>({title,a,b,status,decision});
export const seedDecisions=()=>[
 d('Valor do licenciamento','25/11: R$ 990,00 (licença de 12 meses).','Documento: R$ 1.499,00 em até 12 vezes.','decided','26/11: valor definido pelo dono: R$ 1.499,00 em até 12 vezes (set up).'),
 d('Renovação','25/11: 2º ano com 50% de desconto na taxa; reajuste pelo IPCA depois.','Documento: renovação automática sem nova taxa; mensalidade passa a R$ 149,00.'),
 d('Endereço do site do parceiro','Atual: santissimapasta.com.br/<bairro>.','Documento: santissimapastaerizo.com.br/<bairro> (domínio a confirmar).'),
 d('InstaDelivery','Atual no painel: botão com link de afiliado e aviso de custos acima de R$ 2.000/mês.','Documento: opcional, R$ 69,00/mês.'),
 d('Embalagens','Atual no painel: pedido com pagamento antecipado, entrega em até 7 dias úteis, frete à parte.','Documento: compra livre, com a GR FOODS ou com fornecedores homologados.'),
 d('Frases "sem taxa de franquia" e "sem royalties"','Estavam no site.','Documento: não usar até o parecer jurídico.','done','Removidas do site; valem "sem percentual sobre vendas" e "sem taxa de marketing".'),
 d('Prazo do suporte','24 horas úteis, segunda a sexta, das 8h às 17h.','Igual no documento.','done','24 horas úteis.'),
 d('Limite de fichas por parceiro','50 fichas (inclui subprodutos), com 1 foto do prato.','Igual no documento.','done','50 fichas.'),
 d('Endereço da Central','Provisório: grfoods.santissimapasta.com.br.','Futuro: domínio próprio da GR FOODS.','open'),
];
export const seedTables=()=>({
 conditions:{cols:['Item','Condição'],rows:[
  ['Licenciamento inicial (set up)','R$ 1.499,00 em até 12 vezes (definido em 26/11)'],['Mensalidade inicial','R$ 129,00 nos primeiros 12 meses'],['Vigência','12 meses'],
  ['Renovação','Automática, sem nova taxa (em análise)'],['Mensalidade após a renovação','R$ 149,00 (em análise)'],['Percentual sobre vendas','Não há'],['Taxa de marketing','Não há'],['InstaDelivery','Opcional, R$ 69,00/mês (em análise)']]},
 territory:{cols:['População municipal','Proposta inicial (km)','Sugestão (km)','Definido (km)'],rows:[
  ['Até 100 mil','25','15 ou município',''],['100 a 500 mil','25','10',''],['Acima de 500 mil até 1 milhão','15','7',''],['Acima de 1 milhão até 5 milhões','10','5',''],['Acima de 5 milhões','5','3','']]},
});
