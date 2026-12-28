import {env} from 'cloudflare:workers';
import {and,count,desc,eq,ne} from 'drizzle-orm';
import {getDb} from '../db';
import {orders,pixPayments,siteSettings} from '../db/schema';
import {hmacConfere} from '../lib/hmac';

/** Pagamento por Pix com a API de Orders do Mercado Pago. O navegador nunca decide se um pedido foi pago. */
export type Modo='teste'|'producao';
export type SituacaoPix='pendente'|'pago'|'expirado'|'cancelado'|'devolvido';
type Pedido=typeof orders.$inferSelect;
type Pagamento=typeof pixPayments.$inferSelect;
type OrderMP={id?:string;status?:string;status_detail?:string;external_reference?:string;total_amount?:string;transactions?:{payments?:{amount?:string;payment_method?:{qr_code?:string;qr_code_base64?:string}}[]}};

export class ErroDePagamento extends Error{constructor(mensagem:string,readonly status=400){super(mensagem)}}

const variavel=(nome:string)=>String((env as unknown as Record<string,string|undefined>)[nome]||'').trim();
/** Definido ao publicar, depois de consultar a conta. Sem essa certeza, nenhuma cobrança é criada. */
export function modoDoMercadoPago():Modo|null{
 const modo=variavel('MERCADO_PAGO_MODO');
 return variavel('MERCADO_PAGO_ACCESS_TOKEN')&&(modo==='teste'||modo==='producao')?modo:null;
}
export const avisosAssinados=()=>variavel('MERCADO_PAGO_WEBHOOK_SECRET').length>0;

const CHAVE='pagamento-pix',VALIDADE_MINUTOS=60;
const padrao={ativo:false,pagarAntes:false,entrega:''};
export type ConfiguracaoPix=typeof padrao;
export async function configuracaoPix():Promise<ConfiguracaoPix>{
 const [linha]=await getDb().select().from(siteSettings).where(eq(siteSettings.id,CHAVE));
 try{return {...padrao,...(linha?JSON.parse(linha.value):{})}}catch{return padrao}
}
export async function salvarConfiguracaoPix(dados:Record<string,unknown>){
 const nova={ativo:dados.ativo===true,pagarAntes:dados.pagarAntes===true,entrega:String(dados.entrega||'').trim()};
 if(nova.entrega.length>400)throw new ErroDePagamento('O texto de entrega pode ter até 400 caracteres.');
 if(nova.ativo){
  if(modoDoMercadoPago()!=='producao')throw new ErroDePagamento('O token salvo ainda é de teste. O Pix só pode ser aberto aos clientes com o token de produção.');
  if(!avisosAssinados())throw new ErroDePagamento('Falta salvar a assinatura secreta dos avisos (MERCADO_PAGO_WEBHOOK_SECRET).');
  if(nova.entrega.length<20)throw new ErroDePagamento('Explique como e em quanto tempo o relatório é entregue.');
 }
 const value=JSON.stringify(nova),updatedAt=new Date().toISOString();
 await getDb().insert(siteSettings).values({id:CHAVE,value,updatedAt}).onConflictDoUpdate({target:siteSettings.id,set:{value,updatedAt}});
}

const ENTREGA_DE_TESTE='O relatório é preparado pela equipe e enviado pelo WhatsApp. O prazo ainda não foi definido.';
/** Com token de teste, só o administrador vê o Pix. Clientes nunca passam por um pagamento de mentira. */
export async function pixPara(admin:boolean):Promise<{modo:Modo;entrega:string;pagarAntes:boolean}|null>{
 const modo=modoDoMercadoPago();if(!modo||modo==='teste'&&!admin)return null;
 const config=await configuracaoPix();
 if(modo==='producao'&&!(config.ativo&&avisosAssinados()&&config.entrega))return null;
 return {modo,entrega:config.entrega||ENTREGA_DE_TESTE,pagarAntes:modo==='teste'||config.pagarAntes};
}

async function mercadoPago(caminho:string,opcoes:{corpo?:unknown;chave?:string}={}):Promise<OrderMP>{
 const resposta=await fetch('https://api.mercadopago.com'+caminho,{
  method:opcoes.corpo?'POST':'GET',
  headers:{Authorization:'Bearer '+variavel('MERCADO_PAGO_ACCESS_TOKEN'),Accept:'application/json',...(opcoes.corpo?{'Content-Type':'application/json','X-Idempotency-Key':opcoes.chave||''}:{})},
  body:opcoes.corpo?JSON.stringify(opcoes.corpo):undefined,signal:AbortSignal.timeout(12000)
 });
 if(!resposta.ok){console.error('Mercado Pago respondeu HTTP '+resposta.status);throw new ErroDePagamento('O Mercado Pago não respondeu como esperado. Tente novamente em instantes.',502)}
 return resposta.json();
}

export function situacaoDaOrder(order:OrderMP):SituacaoPix{
 if(order.status==='processed')return 'pago';
 if(order.status==='refunded'||order.status==='charged_back')return 'devolvido';
 if(order.status==='canceled'||order.status==='failed')return order.status_detail==='expired'?'expirado':'cancelado';
 return 'pendente';
}
const centavos=(valor:unknown)=>Math.round(Number(valor)*100);
const etiqueta=(modo:string,situacao:SituacaoPix)=>modo==='teste'?'teste_'+situacao:situacao;

const ultimoPagamento=async(pedido:string)=>(await getDb().select().from(pixPayments).where(eq(pixPayments.orderId,pedido)).orderBy(desc(pixPayments.createdAt)).limit(1))[0] as Pagamento|undefined;

export async function criarPix(pedido:Pedido,admin:boolean):Promise<Pagamento>{
 const pix=await pixPara(admin);if(!pix)throw new ErroDePagamento('O pagamento por Pix não está disponível agora. Continue pelo WhatsApp.',403);
 if(pedido.amountCents<1)throw new ErroDePagamento('Este pedido não tem valor a pagar.');
 if(pedido.status==='cancelled')throw new ErroDePagamento('Este pedido foi cancelado.');
 if(!podePagar(pedido,pix))throw new ErroDePagamento('A equipe ainda está confirmando a disponibilidade. O Pix é liberado depois disso.',409);
 const atual=await ultimoPagamento(pedido.id);
 if(atual&&atual.mode===pix.modo){
  const conferido=atual.status==='pendente'?await conferirPagamento(atual):atual;
  if(conferido.status==='pago')throw new ErroDePagamento('Este pedido já foi pago.',409);
  if(conferido.status==='pendente'&&conferido.amountCents===pedido.amountCents&&Date.parse(conferido.expiresAt)>Date.now()+120000)return conferido;
 }
 const [{n}]=await getDb().select({n:count()}).from(pixPayments).where(eq(pixPayments.orderId,pedido.id));
 const valor=(pedido.amountCents/100).toFixed(2),agora=new Date();
 // No teste o comprador é o que o Mercado Pago indica: nenhum dado de pessoa real é enviado.
 const payer=pix.modo==='teste'?{email:'test_user_br@testuser.com',first_name:'APRO'}:{email:pedido.email};
 const order=await mercadoPago('/v1/orders',{chave:`${pedido.id}-${pix.modo}-${n+1}`,corpo:{
  type:'online',processing_mode:'automatic',external_reference:pedido.id,total_amount:valor,payer,
  transactions:{payments:[{amount:valor,payment_method:{id:'pix',type:'bank_transfer'},expiration_time:`PT${VALIDADE_MINUTOS}M`}]}
 }});
 const meio=order.transactions?.payments?.[0]?.payment_method;
 if(!order.id||!meio?.qr_code||order.external_reference!==pedido.id||centavos(order.total_amount)!==pedido.amountCents)throw new ErroDePagamento('Não foi possível gerar o Pix. Tente novamente em instantes.',502);
 await getDb().insert(pixPayments).values({id:order.id,orderId:pedido.id,mode:pix.modo,amountCents:pedido.amountCents,status:'pendente',qrCode:meio.qr_code,qrImage:meio.qr_code_base64||'',expiresAt:new Date(agora.getTime()+VALIDADE_MINUTOS*60000).toISOString(),checkedAt:agora.toISOString(),createdAt:agora.toISOString()}).onConflictDoNothing({target:pixPayments.id});
 await getDb().update(orders).set({paymentStatus:etiqueta(pix.modo,'pendente')}).where(eq(orders.id,pedido.id));
 return (await getDb().select().from(pixPayments).where(eq(pixPayments.id,order.id)))[0];
}

/** Pergunta ao Mercado Pago e grava a resposta. É o único caminho que marca um pedido como pago. */
export async function conferirPagamento(pagamento:Pagamento):Promise<Pagamento>{
 // Uma cobrança de teste não existe para o token de produção, e vice-versa.
 if(pagamento.mode!==modoDoMercadoPago())return pagamento;
 const order=await mercadoPago('/v1/orders/'+encodeURIComponent(pagamento.id));
 if(order.id!==pagamento.id||order.external_reference!==pagamento.orderId||centavos(order.total_amount)!==pagamento.amountCents){console.error('Cobrança do Mercado Pago não corresponde ao pedido.');return pagamento}
 const situacao=situacaoDaOrder(order),agora=new Date().toISOString(),db=getDb();
 // Uma resposta atrasada não desfaz um pagamento já confirmado; só a devolução muda esse estado.
 if(pagamento.status==='pago'&&situacao!=='devolvido')return pagamento;
 const paidAt=situacao==='pago'?agora:pagamento.paidAt;
 const guarda=situacao==='devolvido'||situacao==='pago'?eq(pixPayments.id,pagamento.id):and(eq(pixPayments.id,pagamento.id),ne(pixPayments.status,'pago'));
 await db.update(pixPayments).set({status:situacao,checkedAt:agora,paidAt}).where(guarda);
 const [atual]=await db.select().from(pixPayments).where(eq(pixPayments.id,pagamento.id));
 if(situacao!=='pendente'){
  // Um Pix antigo que expira não apaga a situação de outro mais novo, nem de um que já foi pago.
  const [pago]=await db.select({id:pixPayments.id}).from(pixPayments).where(and(eq(pixPayments.orderId,pagamento.orderId),eq(pixPayments.mode,pagamento.mode),eq(pixPayments.status,'pago'))).limit(1);
  const ultimo=await ultimoPagamento(pagamento.orderId);
  const final:SituacaoPix|null=pago?'pago':ultimo?.id===pagamento.id?situacao:null;
  if(final)await db.update(orders).set({paymentStatus:etiqueta(pagamento.mode,final)}).where(eq(orders.id,pagamento.orderId));
 }
 return atual||pagamento;
}

export const podePagar=(pedido:Pedido,pix:{pagarAntes:boolean})=>pix.pagarAntes||pedido.status==='in_progress'||pedido.status==='completed';

/** Situação para a tela do cliente. Consulta o Mercado Pago no máximo a cada 5 segundos por cobrança. */
export async function pagamentoDoPedido(pedido:Pedido):Promise<Pagamento|null>{
 const pagamento=await ultimoPagamento(pedido.id);if(!pagamento||pagamento.mode!==modoDoMercadoPago())return null;
 if(pagamento.status!=='pendente'||Date.now()-Date.parse(pagamento.checkedAt)<5000)return pagamento;
 return conferirPagamento(pagamento).catch(()=>pagamento);
}
export const resumoDoPagamento=(p:Pagamento)=>({situacao:p.status,modo:p.mode,valorCentavos:p.amountCents,copiaECola:p.status==='pendente'?p.qrCode:'',imagem:p.status==='pendente'?p.qrImage:'',venceEm:p.expiresAt,pagoEm:p.paidAt});

/** Aviso do Mercado Pago: a assinatura prova a origem, e mesmo assim o estado vem da consulta. */
export async function assinaturaConfere(request:Request,id:string):Promise<boolean>{
 const segredo=variavel('MERCADO_PAGO_WEBHOOK_SECRET');if(!segredo)return false;
 const partes=Object.fromEntries((request.headers.get('x-signature')||'').split(',').map(p=>p.trim().split('=') as [string,string]));
 const {ts,v1}=partes,pedido=request.headers.get('x-request-id')||'';
 if(!/^\d{8,16}$/.test(ts||'')||!/^[a-f0-9]{64}$/i.test(v1||''))return false;
 const modelo=(valor:string)=>`id:${valor};${pedido?`request-id:${pedido};`:''}ts:${ts};`;
 // A documentação pede o id em minúsculas; as Orders usam maiúsculas na própria chamada.
 return await hmacConfere(segredo,modelo(id.toLowerCase()),v1)||await hmacConfere(segredo,modelo(id),v1);
}
export async function pagamentoPorId(id:string){return (await getDb().select().from(pixPayments).where(eq(pixPayments.id,id)).limit(1))[0]}
