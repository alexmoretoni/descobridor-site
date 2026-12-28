import {createHmac} from 'node:crypto';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),{build}=require(require.resolve('esbuild',{paths:[require.resolve('vite')]}));
const temp=mkdtempSync(join(tmpdir(),'pagamentos-tests-')),db=new DatabaseSync(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Statement{constructor(sql){this.sql=sql;this.params=[]}bind(...p){this.params=p;return this}async all(){return {results:db.prepare(this.sql).all(...this.params),success:true}}async first(){return (await this.all()).results[0]||null}async run(){return {success:true,meta:{changes:db.prepare(this.sql).run(...this.params).changes}}}async raw(){const s=db.prepare(this.sql);s.setReturnArrays(true);return s.all(...this.params)}}
globalThis.__contasEnv={HOSPEDAGEM:'cloudflare',ADMIN_EMAIL:'dono@example.com',ADMIN_CODIGO:'codigo-secreto-de-teste-123',ADMIN_SESSION_SECRET:'test-only-'.repeat(5),MERCADO_PAGO_ACCESS_TOKEN:'APP_USR-falso',MERCADO_PAGO_MODO:'teste',DB:{prepare:sql=>new Statement(sql)}};
globalThis.__contasHeaders=new Headers();
const plugin={name:'runtime-mock',setup(b){b.onResolve({filter:/^(cloudflare:workers|next\/headers|next\/navigation)$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='cloudflare:workers'?'export const env=globalThis.__contasEnv':a.path==='next/headers'?'export async function headers(){return globalThis.__contasHeaders}':'export function redirect(p){throw Error(p)}',loader:'js'}))}};
async function bundle(entry,n){const outfile=join(temp,n+'.mjs');await build({entryPoints:[entry],outfile,platform:'node',format:'esm',bundle:true,plugins:[plugin],logLevel:'silent'});return import(pathToFileURL(outfile))}
const pedido=(path,body,origin='https://test.local')=>new Request('https://test.local'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const usar=(...cookies)=>{globalThis.__contasHeaders=new Headers(cookies.length?{cookie:cookies.join('; ')}:{})};
const cookieDe=r=>r.headers.get('set-cookie').split(';')[0];
const env=globalThis.__contasEnv;
// Mercado Pago de mentira: guarda as cobranças e devolve o estado que o teste escolher.
const cobrancas=new Map();let enviados=[];
globalThis.fetch=async(url,o={})=>{
 const u=String(url);assert(u.startsWith('https://api.mercadopago.com/v1/orders'),'chamada inesperada: '+u);assert.equal(o.headers.Authorization,'Bearer '+env.MERCADO_PAGO_ACCESS_TOKEN);
 if(o.method==='POST'){const b=JSON.parse(o.body);enviados.push({b,chave:o.headers['X-Idempotency-Key']});const id='ORD'+String(cobrancas.size+1).padStart(5,'0');const c={id,status:'action_required',status_detail:'waiting_transfer',external_reference:b.external_reference,total_amount:b.total_amount,transactions:{payments:[{amount:b.total_amount,payment_method:{qr_code:'000201PIX'+id,qr_code_base64:'AAAA'}}]}};cobrancas.set(id,c);return Response.json(c,{status:201})}
 const c=cobrancas.get(u.split('/').pop());return c?Response.json(c):Response.json({},{status:404});
};
const assinar=(id,segredo,ts='1798500000000',req='req-1')=>'ts='+ts+',v1='+createHmac('sha256',segredo).update(`id:${id.toLowerCase()};request-id:${req};ts:${ts};`).digest('hex');
try{
 const conta=await bundle('app/api/conta/route.ts','conta'),sessao=await bundle('app/api/admin-session/route.ts','admin'),pedidos=await bundle('app/api/orders/route.ts','pedidos'),pix=await bundle('app/api/pix/route.ts','pix'),avisos=await bundle('app/api/mercado-pago/route.ts','avisos'),painel=await bundle('app/api/pagamentos/route.ts','painel'),oferta=await bundle('app/api/quote/route.ts','oferta');
 const {derivarSenha}=await bundle('lib/derivar-senha.ts','senha');
 const criar=async b=>cookieDe(await conta.POST(pedido('/api/conta',{action:'criar',consent:true,phone:'47999999999',...b,password:await derivarSenha(b.password,b.email)})));
 const ana=await criar({name:'Ana Teste',email:'ana@example.com',password:'senha-da-ana'}),dono=await criar({name:'Dono Teste',email:'dono@example.com',password:'senha-dono-1',codigo:env.ADMIN_CODIGO});
 let n=0;const pedir=async()=>{const r=await pedidos.POST(pedido('/api/orders',{deliveryFlow:'whatsapp',consent:true,idempotencyKey:`11111111-1111-4111-8111-${String(++n).padStart(12,'0')}`,queryType:'CPF',queryMasked:'***.***.***-25'}));assert.equal(r.status,200);return r.json()};
 const gerar=id=>pix.POST(pedido('/api/pix',{pedido:id})),ver=async id=>(await pix.GET(new Request('https://test.local/api/pix?pedido='+id))).json();
 const envelhecer=()=>db.exec("UPDATE pix_payments SET checked_at='2026-01-01T00:00:00.000Z'"),situacao=id=>db.prepare('SELECT payment_status s FROM orders WHERE id=?').get(id).s;
 const ofertaPix=async()=>(await (await oferta.GET(new Request('https://test.local/api/quote?type=CPF'))).json()).pix;

 // Token de teste: cliente não vê nem consegue gerar Pix.
 usar(ana);assert.equal(await ofertaPix(),null);const daAna=await pedir();assert.equal(daAna.pagamentoUrl,null);assert.equal((await gerar(daAna.orderId)).status,403);assert.equal(enviados.length,0);
 usar();assert.equal((await gerar(daAna.orderId)).status,401);

 // Administrador testa o caminho inteiro.
 usar(dono);assert.equal((await ofertaPix()).teste,true);assert.equal((await gerar(daAna.orderId)).status,404,'pedido de outra pessoa');
 const p1=await pedir();assert.equal(p1.pagamentoUrl,'/pagamento/'+p1.orderId);
 let r=await gerar(p1.orderId),d=await r.json();assert.equal(r.status,200);assert.equal(d.pagamento.situacao,'pendente');assert(d.pagamento.copiaECola.startsWith('000201'));
 assert.equal(enviados[0].b.total_amount,'19.90');assert.equal(enviados[0].b.payer.email,'test_user_br@testuser.com');assert(!JSON.stringify(enviados).includes('dono@example.com'),'dado pessoal não sai no teste');
 await gerar(p1.orderId);assert.equal(enviados.length,1,'reaproveita o Pix válido');assert.equal(situacao(p1.orderId),'teste_pendente');
 const c1=cobrancas.get('ORD00001');
 // Resposta com outro valor ou outro pedido não confirma nada.
 Object.assign(c1,{status:'processed',status_detail:'accredited',total_amount:'0.01'});envelhecer();assert.equal((await ver(p1.orderId)).pagamento.situacao,'pendente');
 Object.assign(c1,{total_amount:'19.90',external_reference:'CC-OUTRO000'});envelhecer();assert.equal((await ver(p1.orderId)).pagamento.situacao,'pendente');
 c1.external_reference=p1.orderId;envelhecer();d=await ver(p1.orderId);assert.equal(d.pagamento.situacao,'pago');assert.equal(d.pagamento.copiaECola,'');assert.equal(situacao(p1.orderId),'teste_pago');
 assert.equal((await gerar(p1.orderId)).status,409,'não cobra duas vezes');

 // Avisos: sem segredo, com assinatura errada ou de outro id, são recusados.
 const p2=await pedir();await gerar(p2.orderId);const c2=cobrancas.get('ORD00002');Object.assign(c2,{status:'processed',status_detail:'accredited'});
 const avisar=(id,assinatura)=>avisos.POST(new Request('https://test.local/api/mercado-pago?data.id='+id+'&type=order',{method:'POST',headers:{'x-signature':assinatura,'x-request-id':'req-1','content-type':'application/json'},body:'{"data":{"status":"processed"}}'}));
 assert.equal((await avisar('ORD00002',assinar('ORD00002','x'))).status,401);env.MERCADO_PAGO_WEBHOOK_SECRET='segredo-do-aviso';
 for(const ruim of ['','ts=1,v1=zz',assinar('ORD00002','outro'),assinar('ORD00001','segredo-do-aviso')])assert.equal((await avisar('ORD00002',ruim)).status,401);
 assert.equal(situacao(p2.orderId),'teste_pendente');assert.equal((await avisar('ORD00002',assinar('ORD00002','segredo-do-aviso'))).status,200);assert.equal(situacao(p2.orderId),'teste_pago');
 assert.equal((await avisar('ORD99999',assinar('ORD99999','segredo-do-aviso'))).status,200,'aviso alheio é ignorado');
 // Aviso atrasado não desfaz o pagamento; devolução muda.
 Object.assign(c2,{status:'action_required'});await avisar('ORD00002',assinar('ORD00002','segredo-do-aviso'));assert.equal(situacao(p2.orderId),'teste_pago');
 Object.assign(c2,{status:'refunded',status_detail:'refunded'});await avisar('ORD00002',assinar('ORD00002','segredo-do-aviso'));assert.equal(situacao(p2.orderId),'teste_devolvido');

 // Pix vencido permite gerar outro, com chave diferente.
 const p3=await pedir();await gerar(p3.orderId);Object.assign(cobrancas.get('ORD00003'),{status:'canceled',status_detail:'expired'});envelhecer();assert.equal((await ver(p3.orderId)).pagamento.situacao,'expirado');assert.equal((await gerar(p3.orderId)).status,200);assert.equal(new Set(enviados.map(e=>e.chave)).size,enviados.length);

 // Configuração exige a senha administrativa e não abre com token de teste.
 const config=b=>painel.POST(pedido('/api/pagamentos',{action:'salvar',ativo:true,pagarAntes:false,entrega:'A equipe envia o relatório pelo WhatsApp em até 1 dia útil.',...b}));
 assert.equal((await config({})).status,403);assert.equal((await painel.GET()).status,403);
 r=await sessao.POST(pedido('/api/admin-session',{action:'setup',username:'dono@example.com',password:'senha-admin-123'}));assert(r.status<300,'sessão administrativa: '+await r.clone().text());const chaveAdmin=cookieDe(r);usar(dono,chaveAdmin);
 assert.equal((await config({})).status,400);assert.equal((await painel.GET()).status,200);

 // Token de produção: fechado até o administrador ativar; depois respeita a confirmação da equipe.
 env.MERCADO_PAGO_MODO='producao';usar(ana);assert.equal((await gerar(daAna.orderId)).status,403);usar(dono,chaveAdmin);assert.equal(await ofertaPix(),null);
 assert.equal((await config({entrega:''})).status,400);assert.equal((await config({})).status,200);
 usar(ana);assert.equal((await pedir()).pagamentoUrl,null);assert.equal((await gerar(daAna.orderId)).status,409);
 db.prepare("UPDATE orders SET status='in_progress' WHERE id=?").run(daAna.orderId);assert.equal((await gerar(daAna.orderId)).status,200);
 assert.deepEqual(enviados.at(-1).b.payer,{email:'ana@example.com'});assert.equal(situacao(daAna.orderId),'pendente');
 // Tipo de credencial desconhecido fecha tudo.
 env.MERCADO_PAGO_MODO='invalido';assert.equal(await ofertaPix(),null);
 console.log('PASS pagamentos');
}finally{rmSync(temp,{recursive:true,force:true})}
