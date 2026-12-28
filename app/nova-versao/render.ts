// Blocos visuais da nova versão. Só HTML: estilos em public/nova-versao.css e interações em public/nova-versao.js.
import type {SitePage} from '../pages';
import type {defaults} from '../settings';
import {consultas,guiasNovos,sinais} from './conteudo';

const e=(v:unknown)=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const reais=(centavos:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(centavos/100);
const caminho=(slug:string)=>slug==='home'?'/':'/'+slug;

/** Valor por tipo de consulta. Ausente quando a oferta configurada não está disponível. */
export type Precos=Partial<Record<string,number>>;

export function abas(tipos:string[]){
 return tipos.length<2?'':`<div class="nv-tabs" id="nv-tabs" role="group" aria-label="O que você quer conferir" hidden>${tipos.map((t,i)=>`<button type="button" data-tipo="${e(t)}" aria-pressed="${i===0}">${e(consultas.find(c=>c.tipo===t)?.nome||t)}</button>`).join('')}</div>`;
}

export function listaDePrecos(precos:Precos){
 return `<div class="nv-lista">${consultas.map(c=>`<div class="nv-row"><h3>${e(c.nome)}</h3><p>${e(c.texto)}</p><span class="nv-valor">${precos[c.tipo]===undefined?'Sob consulta':reais(precos[c.tipo]!)}</span><a class="btn nv-line" href="/?tipo=${encodeURIComponent(c.tipo)}#inicio" aria-label="Consultar ${e(c.nome)}">Consultar</a></div>`).join('')}</div>`;
}

export function blocoPrecos(precos:Precos){
 return `<section class="nv-band" id="consultas-disponiveis"><div class="nv-in"><div class="nv-top"><h2>Escolha o que você quer conferir</h2><p class="lead">Um preço por consulta. A equipe confirma a disponibilidade antes de você contratar.</p></div>${listaDePrecos(precos)}</div></section>`;
}

export function checklist(){
 return `<section class="nv-band nv-sea" id="checklist"><div class="nv-in nv-two"><div><h2>Vai fazer um Pix? Procure estes sinais</h2><p class="lead">Marque o que está acontecendo na sua negociação.</p><div id="nv-veredito" role="status"><strong>Nenhum sinal marcado</strong><p>Mesmo assim, confira o nome que aparece na tela do Pix antes de confirmar.</p></div></div><div id="nv-sinais">${sinais.map(([texto,peso],i)=>`<label class="nv-chk" for="sinal-${i}"><input type="checkbox" id="sinal-${i}" data-peso="${peso}"><span>${e(texto)}</span></label>`).join('')}</div></div></section>`;
}

export function guiasEmDestaque(pages:SitePage[]){
 const artigos=pages.filter(p=>p.template==='article'&&p.status==='published');
 const escolhidos=[...guiasNovos.map(s=>artigos.find(p=>p.slug===s)).filter(p=>!!p),...artigos.filter(p=>!guiasNovos.includes(p.slug))].slice(0,3);
 if(!escolhidos.length)return '';
 return `<section class="nv-band" id="guias"><div class="nv-in"><div class="nv-top"><h2>Guias para negociar com calma</h2><p class="lead"><a href="/blog">Ver todos os guias</a></p></div><div class="nv-cards">${escolhidos.map(p=>`<a class="nv-card" href="${e(caminho(p.slug))}">${p.options?.socialImage?`<img src="${e(p.options.socialImage)}" alt="" width="1200" height="675" loading="lazy" decoding="async">`:''}<div><h3>${e(p.heroTitle)}</h3><p>${e(p.description)}</p></div></a>`).join('')}</div></div></section>`;
}

type Campo=[rotulo:string,nome:string,tipo:'text'|'email'|'textarea'|string[]];
function formulario(assunto:string,campos:Campo[],config:typeof defaults,email:string){
 const zap=String(config.whatsapp||'').replace(/\D/g,''),temZap=/^\d{10,15}$/.test(zap);
 return `<form class="nv-form" data-assunto="${e(assunto)}" data-email="${e(email)}"${temZap?` data-whatsapp="${zap}"`:''}>${campos.map(([rotulo,nome,tipo])=>{const id='campo-'+nome;return `<label for="${id}">${e(rotulo)}</label>`+(Array.isArray(tipo)?`<select id="${id}" name="${nome}" data-rotulo="${e(rotulo)}">${tipo.map(o=>`<option>${e(o)}</option>`).join('')}</select>`:tipo==='textarea'?`<textarea id="${id}" name="${nome}" rows="5" maxlength="1500" required data-rotulo="${e(rotulo)}"></textarea>`:`<input id="${id}" name="${nome}" type="${tipo}" maxlength="200" required data-rotulo="${e(rotulo)}">`)}).join('')}<div class="nv-acts">${temZap?'<button class="btn nv-red" type="submit" value="whatsapp">Enviar pelo WhatsApp</button>':''}<button class="btn ${temZap?'nv-line':'nv-red'}" type="submit" value="email">Enviar por e-mail</button></div><p class="nv-small">Abrimos o aplicativo com a mensagem pronta. Ela só é enviada quando você confirmar por lá.</p><noscript><p>Escreva para <a href="mailto:${e(email)}">${e(email)}</a>.</p></noscript></form>`;
}

function contatos(config:typeof defaults){
 const email=config.supportEmail||config.email,zap=String(config.whatsapp||'').replace(/\D/g,'');
 const linhas=[['E-mail',`<a href="mailto:${e(email)}">${e(email)}</a>`]];
 if(/^\d{10,15}$/.test(zap))linhas.push(['WhatsApp',`<a href="https://wa.me/${zap}" rel="noopener noreferrer">+${zap.replace(/^(55)(\d{2})(\d{4,5})(\d{4})$/,'$1 ($2) $3-$4')}</a>`]);
 if(config.address)linhas.push(['Endereço',e(config.address)]);
 if(config.businessHours)linhas.push(['Horário de atendimento',e(config.businessHours)]);
 linhas.push(['Privacidade e proteção de dados',`<a href="mailto:${e(config.privacyEmail||email)}">${e(config.privacyEmail||email)}</a>`]);
 return `<dl class="nv-contatos">${linhas.map(([t,v])=>`<div><dt>${t}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
}

const passos=[['Digite o número','O site confere o formato antes de continuar, para o pedido não sair com erro de digitação.'],['Confira o valor','O preço aparece antes de você registrar o pedido.'],['Registre o pedido','Seu pedido recebe um número e segue para o atendimento.'],['Receba a confirmação','A equipe confirma disponibilidade, prazo e condições antes da contratação.']];

/** Conteúdo próprio de cada página institucional, antes e depois das seções editáveis no admin. */
export function blocosDaPagina(slug:string,config:typeof defaults,precos:Precos):{antes:string;depois:string}{
 const email=config.supportEmail||config.email,nada={antes:'',depois:''};
 const faixa=(html:string)=>`<section class="nv-band"><div class="nv-in">${html}</div></section>`;
 const chamada='<section class="cta center"><h2>Vai fechar negócio? Confira primeiro</h2><a class="btn consulttrigger" href="/">Fazer uma consulta</a></section>';
 switch(slug){
  case 'como-funciona':return {antes:faixa(`<h2>Consulta pelo site</h2><p class="lead">Para CPF, CNPJ, placa, telefone e nome completo.</p><ol class="nv-route">${passos.map(([t,d])=>`<li><h3>${t}</h3><p>${d}</p></li>`).join('')}</ol>`),depois:chamada};
  case 'precos':return {antes:faixa(listaDePrecos(precos)),depois:'<section class="nv-band nv-yel"><div class="nv-in nv-two"><h2>Consulta com frequência?</h2><div><p>Veja os pacotes disponíveis ou peça uma proposta para a sua empresa.</p><div class="nv-acts"><a class="btn" href="/pacotes">Ver pacotes</a><a class="btn nv-line" href="/contato">Pedir orçamento</a></div></div></div></section>'};
  case 'sobre':return {antes:'',depois:'<section class="nv-band nv-sea"><div class="nv-in nv-two"><h2>Seus dados estão aqui?</h2><div><p>Você pode perguntar o que temos sobre você, corrigir ou pedir a exclusão.</p><div class="nv-acts"><a class="btn nv-amarelo" href="/seus-direitos">Fazer um pedido</a></div></div></div></section>'};
  case 'contato':return {antes:faixa(`<div class="nv-two">${contatos(config)}${formulario('Contato pelo site',[['Seu nome','nome','text'],['Seu e-mail','email','email'],['Assunto','assunto',['Dúvida sobre uma consulta','Andamento de um pedido','Atendimento para empresas','Outro assunto']],['Mensagem','mensagem','textarea']],config,email)}</div>`),depois:''};
  case 'seus-direitos':return {antes:faixa(`<div class="nv-two"><div><h2>Faça seu pedido</h2><p class="lead">Não é preciso ser cliente.</p></div>${formulario('Pedido sobre dados pessoais',[['O que você quer pedir?','pedido',['Saber quais dados vocês têm','Corrigir uma informação','Excluir meus dados','Me opor ao uso dos meus dados']],['Nome completo','nome','text'],['E-mail para resposta','email','email']],config,config.privacyEmail||email)}</div>`),depois:''};
  case 'reembolso':return {antes:faixa(`<div class="nv-two"><div><h2>Dados do pedido</h2><p class="lead">O número aparece na confirmação e começa com CC.</p></div>${formulario('Pedido de reembolso',[['Número do pedido','pedido','text'],['E-mail da compra','email','email'],['O que aconteceu?','motivo',['O relatório veio sem dados','Os dados são de outra pessoa ou bem','Paguei e não recebi','Desisti da compra']]],config,email)}</div>`),depois:''};
  default:return nada;
 }
}

/** Menu e rodapé só mostram páginas publicadas; o rodapé recebe as consultas cadastradas no admin. */
export function completarModelo(html:string,pages:SitePage[]){
 const publicadas=new Set(pages.filter(p=>p.status==='published').map(p=>p.slug));
 return html.replace(/<a href="\/([a-z0-9-]+)" data-pagina>([^<]*)<\/a>/g,(_,slug,nome)=>publicadas.has(slug)?`<a href="/${slug}">${nome}</a>`:'')
  .replace('<!--consultas-->',pages.filter(p=>p.status==='published'&&p.template==='consultation'&&p.slug!=='home'&&p.indexable).slice(0,8).map(p=>`<a href="/${e(p.slug)}">${e(p.name)}</a>`).join(''));
}
