// Textos e páginas da nova versão do Descobridor (dezembro de 2026).
// São os padrões do site: qualquer página salva no admin continua valendo mais que eles.
import {pageOptions} from '../page-options';
import type {SitePage} from '../pages';

/** Páginas salvas depois da nova versão carregam esta marca e são exibidas exatamente como foram salvas. */
export const REVISAO='nova-versao-20261228';

type Secao=SitePage['sections'][number];
const secao=(title:string,...paragraphs:string[]):Secao=>({title,paragraphs});

export const consultas:{tipo:string;nome:string;texto:string}[]=[
 {tipo:'CPF',nome:'CPF',texto:'Conferência de um cadastro seu ou de quem autorizou você.'},
 {tipo:'CNPJ',nome:'CNPJ',texto:'Dados cadastrais da empresa com quem você vai negociar.'},
 {tipo:'Veículo',nome:'Placa',texto:'Informações do veículo antes de você pagar qualquer sinal.'},
 {tipo:'Telefone',nome:'Telefone',texto:'Conferência de um número seu, autorizado ou de contato comercial público.'},
 {tipo:'Nome',nome:'Nome completo',texto:'Para separar pessoas com o mesmo nome em uma negociação.'}
];

export const sinais:[string,number][]=[
 ['A pessoa tem pressa e pressiona para pagar agora',2],
 ['O preço está muito abaixo do normal',1],
 ['A conta que recebe está em outro nome',3],
 ['Pediram para sair do aplicativo ou site de venda',2],
 ['Alguém conhecido pediu dinheiro por um número novo',3],
 ['Pediram código, senha ou acesso ao seu celular',3]
];

/** Início: troca só os textos visíveis; título de SEO, descrição e endereço continuam os da página salva. */
export const inicio={
 heroTitle:'Confira antes de fechar negócio',heroHighlight:'',badge:'',
 heroDescription:'Peça a conferência de um CPF, CNPJ, veículo, telefone ou nome e acompanhe tudo pela sua conta.',
 ctaText:'Fazer uma consulta',
 faq:[
  {question:'O que acontece depois que eu envio a consulta?',answer:'O pedido fica registrado e a equipe confirma se há informações disponíveis, o prazo e as condições. O envio do formulário não faz busca automática nem confirma que algo foi encontrado.'},
  {question:'Enviar o formulário gera cobrança?',answer:'Não. Você vê o valor antes de contratar, e não há assinatura nem renovação automática.'},
  {question:'Posso consultar qualquer pessoa?',answer:'Não. Consulte dados seus, dados de quem autorizou você ou contatos comerciais públicos. A equipe pode pedir a comprovação. Perseguição, assédio e discriminação são usos proibidos.'},
  {question:'De onde vêm as informações?',answer:'As fontes dependem do tipo de consulta e são informadas pela equipe antes da contratação.'},
  {question:'Como acompanho meu pedido?',answer:'Entre na área do cliente com a mesma conta usada para registrar a solicitação.'},
  {question:'E se eu desistir ou o relatório vier errado?',answer:'Envie o número do pedido pela página de reembolso. Em compras pela internet, você pode desistir em até 7 dias.'}
 ],
 options:{
  formLabel:'O que você quer conferir?',formButton:'Continuar',
  howTitle:'Da dúvida ao relatório',howIntro:'',
  steps:[
   {title:'Crie sua conta',description:'Informe nome, telefone e e-mail uma única vez.'},
   {title:'Informe o dado',description:'Escolha a consulta e digite o número. O site confere o formato antes de continuar.'},
   {title:'Confira o valor',description:'Um preço por consulta, sem assinatura. A equipe confirma a disponibilidade antes da contratação.'},
   {title:'Acompanhe o pedido',description:'Veja o andamento na área do cliente e fale com a equipe quando precisar.'}
  ],
  trustItems:['Sem assinatura','Valor antes de contratar','Referência mascarada no pedido'],
  faqTitle:'Perguntas frequentes',faqIntro:'Não achou a resposta? Fale com a equipe na página de contato.',
  ctaTitle:'Vai fechar negócio? Confira primeiro'
 }
};

const pagina=(slug:string,name:string,dados:Partial<SitePage>&Pick<SitePage,'seoTitle'|'description'|'heroTitle'>):SitePage=>({
 heroHighlight:'',heroDescription:'',badge:'',queryType:'general',template:'content',sections:[],faq:[],ctaText:'Fazer uma consulta',
 status:'published',indexable:true,updatedAt:'2026-12-28T12:00:00.000Z',seoRevision:REVISAO,...dados,slug,name
});

const institucionais:SitePage[]=[
 pagina('como-funciona','Como funciona',{
  seoTitle:'Como funciona a consulta | Descobridor',
  description:'Veja o passo a passo de uma consulta no Descobridor, quando pedir uma pesquisa assistida e o que nunca entra em um relatório.',
  heroTitle:'Como funciona',
  heroDescription:'Há dois caminhos: a consulta por número, que você pede pelo site, e a pesquisa assistida, para casos que precisam de conversa.',
  sections:[
   secao('Pesquisa assistida','Para o que não se resolve com um número só. Você descreve o caso, recebe prazo e valor e decide se quer seguir.','Exemplos: certidões, matrícula de imóvel, cópia de processo público e conferência por nome completo. A equipe confirma se consegue atender antes de qualquer pagamento.'),
   secao('O que fica de fora','Dados bancários, senhas, saldos e movimentações.','Informações de saúde, religião, política ou vida íntima.','Localização, mensagens e registros de ligações.','Processos em segredo de justiça.')
  ]}),
 pagina('precos','Preços',{
  seoTitle:'Preços das consultas | Descobridor',
  description:'Confira o valor de cada consulta no Descobridor. Um preço por pedido, sem assinatura, confirmado antes da contratação.',
  heroTitle:'Um preço por consulta',
  heroDescription:'Sem assinatura. Você confere o valor antes de contratar.',
  sections:[secao('Precisa de certidão, matrícula de imóvel ou cópia de processo?','O valor depende do cartório ou tribunal. Descreva o caso na página de contato e a equipe informa o preço antes de você decidir.')]}),
 pagina('sobre','Sobre',{
  seoTitle:'Sobre o Descobridor',
  description:'Conheça o Descobridor: atendimento para conferência cadastral, com respeito a quem consulta e a quem é consultado.',
  heroTitle:'Informação para decidir melhor, sem invadir ninguém',
  heroDescription:'O Descobridor recebe pedidos de conferência cadastral e explica o que os registros querem dizer.',
  sections:[
   secao('Só o necessário','O relatório deve responder à dúvida da negociação. O que não ajuda a decidir não precisa entrar.'),
   secao('Clareza antes da contratação','Disponibilidade, fontes, prazo e valor são confirmados antes de você contratar.'),
   secao('Registro não é sentença','Um processo ou uma pendência é um ponto para perguntar, não um veredito sobre alguém.'),
   secao('Respeito a quem é consultado','Quem aparece em uma consulta também tem direitos. Para saber, corrigir ou pedir a exclusão de dados, use a página de direitos sobre dados, mesmo sem nunca ter comprado nada.')
  ]}),
 pagina('contato','Contato',{
  seoTitle:'Contato | Descobridor',
  description:'Fale com a equipe do Descobridor sobre consultas, pesquisas assistidas e atendimento para empresas.',
  heroTitle:'Fale com a equipe',heroDescription:'Dúvidas, pesquisas assistidas e empresas com volume de consultas.'}),
 pagina('seus-direitos','Seus direitos sobre dados',{
  seoTitle:'Seus direitos sobre seus dados | Descobridor',
  description:'Peça acesso, correção, oposição ou exclusão dos seus dados no Descobridor, como garante a LGPD.',
  heroTitle:'Seus direitos sobre seus dados',heroDescription:'A LGPD permite que você saiba, corrija e se oponha ao uso das suas informações.',
  sections:[
   secao('Como confirmamos sua identidade','Podemos pedir uma confirmação antes de responder, para não entregar seus dados a outra pessoa. Não envie fotos de documentos na primeira mensagem.'),
   secao('O que a exclusão alcança','Ela vale para os nossos registros, salvo os que a lei manda guardar. A informação continua no órgão de origem, que precisa ser procurado separadamente.')
  ]}),
 pagina('reembolso','Reembolso',{
  seoTitle:'Pedir reembolso | Descobridor',
  description:'Relatório vazio, errado ou que não chegou? Veja como pedir cancelamento ou reembolso ao Descobridor.',
  heroTitle:'Pedir reembolso',heroDescription:'Relatório vazio, errado ou que não chegou? Conte o que aconteceu e informe o número do pedido.',
  sections:[
   secao('Desistência','Em contratações pela internet, você pode desistir em até 7 dias, contados da contratação ou do recebimento do serviço, conforme o artigo 49 do Código de Defesa do Consumidor.'),
   secao('Item que não pôde ser entregue','Se algo pago não puder ser entregue, você pode pedir a devolução do valor correspondente ou o cancelamento, conforme o caso.')
  ]})
];

const lgpd={label:'Planalto: Lei Geral de Proteção de Dados (Lei 13.709/2018)',url:'https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm'};
const guia=(slug:string,imagem:string,alt:string,titulo:string,resumo:string,sections:Secao[],sources:{label:string;url:string}[]):SitePage=>pagina(slug,titulo,{
 template:'article',seoTitle:titulo,description:resumo,heroTitle:titulo,heroDescription:resumo,badge:'Guia',sections,sources,
 publishedAt:'2026-12-28T12:00:00.000Z',ctaText:'Fazer uma consulta',
 options:pageOptions({showHow:false,schemaFaq:false,socialImage:'/images/guias/'+imagem+'.svg',socialImageAlt:alt})
});

export const guiasNovos=['cai-em-golpe-do-pix','o-que-conferir-antes-de-comprar-carro-usado','alugar-imovel-sem-cair-em-anuncio-falso'];
const guias:SitePage[]=[
 guia('cai-em-golpe-do-pix','pix','Ilustração de um barco de papel em mar agitado','Caí em um golpe do Pix: o que fazer agora','Os primeiros passos, em ordem, para tentar recuperar o dinheiro.',[
  secao('Conteste no aplicativo do banco','Abra o Pix no extrato e peça a contestação. Isso aciona o Mecanismo Especial de Devolução, que tenta bloquear o valor na conta de quem recebeu.','O prazo é de até 80 dias, mas a chance é maior nas primeiras horas, antes de o dinheiro sair dessa conta.'),
  secao('Guarde as provas','Separe o comprovante do Pix e o nome de quem recebeu.','Salve conversas, links, anúncios e números de telefone.'),
  secao('Registre a ocorrência','Muitos estados aceitam o boletim pela delegacia on-line. Anote no relato o protocolo do banco.'),
  secao('Se o banco negar','Procure a ouvidoria do banco e depois o Banco Central ou o consumidor.gov.br. A devolução não é garantida.')
 ],[{label:'Agência Brasil: regras e prazos de contestação do Pix',url:'https://agenciabrasil.ebc.com.br/economia/noticia/2026-09/nova-regra-do-pix-amplia-prazo-para-contestar-golpe'},{label:'Consumidor.gov.br',url:'https://www.consumidor.gov.br/'}]),
 guia('o-que-conferir-antes-de-comprar-carro-usado','carro','Ilustração de um carro visto de lado','O que conferir antes de comprar um carro usado','Placa, vendedor, dívidas e vistoria, antes de pagar o sinal.',[
  secao('O carro','Compare placa, chassi, cor e ano com o documento e com o próprio veículo. Diferenças precisam de explicação por escrito.'),
  secao('As pendências','Procure multas, IPVA, bloqueio judicial e financiamento em aberto. Um carro financiado depende da baixa do banco para ser transferido livre.'),
  secao('O vendedor','O nome no documento deve ser o de quem vende. Se houver um intermediário, peça a procuração e fale com o dono.'),
  secao('O pagamento','Faça a vistoria antes e pague na conta do proprietário. Desconfie de quem pede sinal para segurar o carro.')
 ],[{label:'Gov.br: consultar restrições e indicadores de veículos',url:'https://www.gov.br/pt-br/servicos/consultar-informacoes-sobre-restricoes-e-indicadores-de-veiculos'},{label:'Gov.br: solicitar transferência de veículo',url:'https://www.gov.br/pt-br/servicos/solicitar-transferencia-de-veiculo'}]),
 guia('alugar-imovel-sem-cair-em-anuncio-falso','imovel','Ilustração de uma casa e um prédio','Como alugar um imóvel sem cair em anúncio falso','Confirme o dono e visite o lugar antes de transferir qualquer valor.',[
  secao('Visite antes de pagar','Fotos bonitas e preço baixo são uma isca comum. Se a visita nunca é possível, encerre a conversa.'),
  secao('Confirme quem é o dono','A matrícula do imóvel, pedida no cartório de registro, mostra o proprietário. Compare com o documento de quem assina o contrato.'),
  secao('Tem imobiliária no meio?','Consulte o CNPJ e o registro no Creci do estado. Ligue para o telefone oficial, não para o do anúncio.'),
  secao('Contrato primeiro','Assine com valor, prazo e garantia definidos, e só então transfira.')
 ],[{label:'Registro de Imóveis do Brasil: certidão de matrícula',url:'https://www.registrodeimoveis.org.br/servicos-interno/certidao-de-matricula'}]),
 guia('como-ler-o-cadastro-de-uma-empresa','empresa','Ilustração de prédios comerciais','Como ler o cadastro de uma empresa','O que situação, atividade e sócios dizem sobre um fornecedor.',[
  secao('Situação cadastral','Ativa é o esperado. Suspensa, inapta ou baixada pede explicação antes de qualquer pagamento. A Receita Federal permite consultar o comprovante do CNPJ de graça.'),
  secao('Atividade e abertura','Veja se a atividade registrada combina com o que é vendido. Empresa nova não é problema, mas alegar vinte anos de mercado com cadastro recente é.'),
  secao('Sócios','Confirme se quem negocia é sócio ou tem autorização para assinar.'),
  secao('Conta de recebimento','O Pix da empresa deve mostrar a razão social ou, no caso de MEI, o nome do titular.')
 ],[{label:'Receita Federal',url:'https://www.gov.br/receitafederal/pt-br'}]),
 guia('encontrei-um-processo-no-nome-da-pessoa','processo','Ilustração de duas folhas de papel','Encontrei um processo no nome da pessoa. E agora?','Autor, réu, sigilo e o que não dá para concluir.',[
  secao('Veja o papel da pessoa','Autor é quem entrou com a ação e réu é contra quem ela corre. Ser réu não significa ter sido condenado.'),
  secao('Cuidado com nomes iguais','Buscas por nome misturam pessoas diferentes. Confirme por outro dado antes de concluir qualquer coisa.'),
  secao('O que não aparece','A regra é a publicidade, mas ações de família, por exemplo, correm em segredo de justiça e não são exibidas.'),
  secao('Use com justiça','Avalie se o assunto tem relação com o negócio e dê à pessoa a chance de explicar. Usar o histórico para discriminar pode ser ilegal.')
 ],[{label:'Planalto: Código de Processo Civil, artigo 189',url:'https://www.planalto.gov.br/ccivil_03/_ato2015-2018/2015/lei/l13105.htm'}]),
 guia('consultar-dados-de-alguem-e-permitido','lgpd','Ilustração de um escudo','Consultar dados de alguém é permitido?','O que a LGPD diz sobre informação pública e uso legítimo.',[
  secao('Público não quer dizer livre','A LGPD permite tratar dados de acesso público, desde que se respeitem a finalidade, a boa-fé e o interesse público que justificaram a divulgação.'),
  secao('Tenha um motivo','Uma compra, um aluguel ou um contrato são motivos claros. Curiosidade sobre um vizinho ou ex-parceiro não é.'),
  secao('Consulte só o necessário','Peça apenas o que ajuda a decidir. Para comprar um carro, por exemplo, comece pela placa e pelo documento do vendedor.'),
  secao('Os direitos de quem é consultado','A pessoa pode pedir acesso, correção e, conforme o caso, exclusão dos dados. No Descobridor, o pedido é feito na página de direitos sobre dados.')
 ],[lgpd])
];

export const paginasNovas:SitePage[]=[...institucionais,...guias];

/** Aplica a nova versão a páginas salvas antes dela, sem gravar nada no banco. */
export function comNovaVersao(p:SitePage):SitePage{
 if(p.seoRevision===REVISAO)return p;
 const semCores={...pageOptions(p.options),accentColor:'',backgroundColor:'',textColor:''};
 if(p.slug!=='home')return {...p,options:semCores};
 const {options,...textos}=inicio;
 return {...p,...textos,options:{...semCores,...options}};
}
