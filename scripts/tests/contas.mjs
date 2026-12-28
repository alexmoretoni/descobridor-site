import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),{build}=require(require.resolve('esbuild',{paths:[require.resolve('vite')]}));
const temp=mkdtempSync(join(tmpdir(),'contas-tests-')),db=new DatabaseSync(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Statement{constructor(sql){this.sql=sql;this.params=[]}bind(...p){this.params=p;return this}async all(){return {results:db.prepare(this.sql).all(...this.params),success:true}}async first(){return (await this.all()).results[0]||null}async run(){return {success:true,meta:{changes:db.prepare(this.sql).run(...this.params).changes}}}async raw(){const s=db.prepare(this.sql);s.setReturnArrays(true);return s.all(...this.params)}}
const codigo='codigo-secreto-de-teste-123';
globalThis.__contasEnv={HOSPEDAGEM:'cloudflare',ADMIN_EMAIL:'Dono@example.com',ADMIN_CODIGO:codigo,ADMIN_SESSION_SECRET:'test-only-'.repeat(5),DB:{prepare:sql=>new Statement(sql)}};
globalThis.__contasHeaders=new Headers();
const plugin={name:'runtime-mock',setup(b){b.onResolve({filter:/^(cloudflare:workers|next\/headers|next\/navigation)$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='cloudflare:workers'?'export const env=globalThis.__contasEnv':a.path==='next/headers'?'export async function headers(){return globalThis.__contasHeaders}':'export function redirect(p){throw Error(p)}',loader:'js'}))}};
async function bundle(entry,n){const outfile=join(temp,n+'.mjs');await build({entryPoints:[entry],outfile,platform:'node',format:'esm',bundle:true,plugins:[plugin],logLevel:'silent'});return import(pathToFileURL(outfile))}
const pedido=(path,body,origin='https://test.local')=>new Request('https://test.local'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const usar=(...cookies)=>{globalThis.__contasHeaders=new Headers(cookies.length?{cookie:cookies.join('; ')}:{})};
const cookieDe=r=>r.headers.get('set-cookie').split(';')[0];
try{
 const conta=await bundle('app/api/conta/route.ts','conta'),painel=await bundle('app/api/dashboard/route.ts','painel'),sessaoAdmin=await bundle('app/api/admin-session/route.ts','admin'),pedidos=await bundle('app/api/orders/route.ts','pedidos');
 const {derivarSenha}=await bundle('lib/derivar-senha.ts','senha');
 assert.equal(await derivarSenha('a','X@y.z '),await derivarSenha('a','x@y.z'));assert.notEqual(await derivarSenha('a','x@y.z'),await derivarSenha('a','x@y.z','admin'));
 // Deriva como o navegador faz; o servidor recusa a senha em texto puro.
 const api=async(body,origin)=>{const b={...body};for(const c of ['password','newPassword'])if(b[c]!==undefined)b[c]=await derivarSenha(b[c],b.email||'');return conta.POST(pedido('/api/conta',b,origin))};
 assert.equal((await conta.POST(pedido('/api/conta',{action:'entrar',email:'ana@example.com',password:'texto-puro'}))).status,400);
 const verPainel=(scope='')=>painel.GET(new Request('https://test.local/api/dashboard'+scope));
 const ana={action:'criar',name:'Ana Teste',phone:'(47) 99999-9999',email:' Ana@Example.com ',password:'senha-da-ana',consent:true};

 assert.equal((await api(ana,'https://outro.site')).status,400,'origem estranha');
 for(const ruim of [{consent:false},{phone:'123'},{email:'sem-arroba'}])assert.equal((await api({...ana,...ruim})).status,400);
 let r=await api(ana);assert.equal(r.status,200);
 const cookie=r.headers.get('set-cookie');for(const parte of ['HttpOnly','Secure','SameSite=Lax','Path=/','__Host-'])assert(cookie.includes(parte));
 assert(!JSON.stringify(db.prepare('SELECT * FROM accounts').all()).includes('senha-da-ana'));
 assert(!JSON.stringify(db.prepare('SELECT * FROM account_sessions').all()).includes(cookieDe(r).split('=')[1]),'sessão guardada só como resumo');
 assert.equal((await api({...ana,password:'outra-senha-1'})).status,409,'e-mail repetido');
 const sessaoAna=cookieDe(r);

 // Pedido feito com a conta aparece só para ela.
 usar(sessaoAna);
 r=await pedidos.POST(pedido('/api/orders',{deliveryFlow:'whatsapp',consent:true,idempotencyKey:'11111111-1111-4111-8111-111111111111',queryType:'CPF',queryMasked:'***.***.***-25'}));assert.equal(r.status,200);
 assert.equal((await (await verPainel()).json()).orders.length,1);
 r=await api({...ana,name:'Beto Teste',email:'beto@example.com',password:'senha-do-beto'});usar(cookieDe(r));
 assert.equal((await (await verPainel()).json()).orders.length,0,'pedido de outra conta não aparece');
 assert.equal((await verPainel('?scope=admin')).status,403);

 // Cabeçalho forjado e sessão inventada não identificam ninguém.
 globalThis.__contasHeaders=new Headers({'oai-authenticated-user-id':'x','oai-authenticated-user-email':'dono@example.com',cookie:'__Host-descobridor-conta='+'A'.repeat(43)});
 assert.equal((await verPainel()).status,401);

 // Entrar, bloqueio após 5 erros e saída.
 usar();
 assert.equal((await api({action:'entrar',email:'ninguem@example.com',password:'x'})).status,401);
 for(let i=0;i<5;i++)assert.equal((await api({action:'entrar',email:'beto@example.com',password:'errada'})).status,401);
 assert.equal((await api({action:'entrar',email:'beto@example.com',password:'senha-do-beto'})).status,429);
 r=await api({action:'entrar',email:'ana@example.com',password:'senha-da-ana'});assert.equal(r.status,200);
 const segunda=cookieDe(r);usar(segunda);assert.equal((await verPainel()).status,200);
 await api({action:'sair'});assert.equal((await verPainel()).status,401,'sessão encerrada no servidor');

 // Trocar a senha derruba as sessões antigas.
 usar(sessaoAna);
 assert.equal((await api({action:'trocarSenha',email:'ana@example.com',password:'errada',newPassword:'nova-senha-ana'})).status,401);
 r=await api({action:'trocarSenha',email:'ana@example.com',password:'senha-da-ana',newPassword:'nova-senha-ana'});assert.equal(r.status,200);
 assert.equal((await verPainel()).status,401);usar(cookieDe(r));assert.equal((await verPainel()).status,200);

 // Ninguém vira administrador só por digitar o e-mail do dono.
 usar();
 const dono={...ana,name:'Dono Teste',email:'dono@example.com',password:'senha-do-dono'};
 assert.equal((await api(dono)).status,403);assert.equal((await api({...dono,codigo:'errado'})).status,403);
 assert.match((await (await api({...dono,codigo:'errado'})).json()).error,/código não confere.*6 caracteres/);
 globalThis.__contasEnv.ADMIN_CODIGO='';assert.equal((await api({...dono,codigo:''})).status,403,'sem código configurado fica fechado');globalThis.__contasEnv.ADMIN_CODIGO=codigo;
 r=await api({...dono,codigo:' '+codigo.slice(0,6)+'\u200B'+codigo.slice(6)+'\n'});assert.equal(r.status,200);const sessaoDono=cookieDe(r);usar(sessaoDono);
 assert.equal((await verPainel('?scope=admin')).status,403,'falta a senha administrativa');
 r=await sessaoAdmin.POST(pedido('/api/admin-session',{action:'setup',username:'dono@example.com',password:'senha-admin-123'}));assert.equal(r.status,200);
 usar(sessaoDono,cookieDe(r));assert.equal((await verPainel('?scope=admin')).status,200);

 // Link de senha: só o administrador cria, funciona uma vez.
 r=await painel.POST(pedido('/api/dashboard',{action:'linkDeSenha',email:'beto@example.com'}));assert.equal(r.status,200);
 const token=(await r.json()).link.split('#')[1].split('&')[0];
 assert.equal((await painel.POST(pedido('/api/dashboard',{action:'linkDeSenha',email:'dono@example.com'}))).status,404);
 usar();
 assert.equal((await painel.POST(pedido('/api/dashboard',{action:'linkDeSenha',email:'beto@example.com'}))).status,401);
 assert.equal((await api({action:'usarLink',token,email:'beto@example.com',newPassword:'senha-nova-beto'})).status,200);
 assert.equal((await api({action:'usarLink',token,email:'beto@example.com',newPassword:'senha-nova-beto'})).status,410);
 assert.equal((await api({action:'entrar',email:'beto@example.com',password:'senha-nova-beto'})).status,200,'o link também desfaz o bloqueio');

 // Quem já tinha conta de cliente com o e-mail do dono também consegue ativar a administração.
 usar();db.prepare("UPDATE accounts SET admin=0 WHERE email='dono@example.com'").run();
 r=await api({...dono,password:'senha-trocada-1',codigo});assert.equal(r.status,200);assert.equal(db.prepare("SELECT admin FROM accounts WHERE email='dono@example.com'").get().admin,1);
 usar(sessaoDono);assert.equal((await verPainel()).status,401,'sessões anteriores caem');usar();

 globalThis.__contasEnv.LIMITE_CONTA={limit:async()=>({success:false})};
 assert.equal((await api({action:'entrar',email:'ana@example.com',password:'nova-senha-ana'})).status,429);
 console.log('PASS contas');
}finally{rmSync(temp,{recursive:true,force:true})}
