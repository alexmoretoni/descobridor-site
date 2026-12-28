import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createRequire} from 'node:module';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
const require=createRequire(import.meta.url),{build}=require(require.resolve('esbuild',{paths:[require.resolve('vite')]}));
const temp=mkdtempSync(join(tmpdir(),'visitas-tests-')),db=new DatabaseSync(':memory:');
for(const f of readdirSync('drizzle').filter(f=>f.endsWith('.sql')).sort())db.exec(readFileSync('drizzle/'+f,'utf8'));
class Statement{constructor(sql){this.sql=sql;this.params=[]}bind(...p){this.params=p;return this}async all(){return {results:db.prepare(this.sql).all(...this.params),success:true}}async first(){return (await this.all()).results[0]||null}async run(){return {success:true,meta:{changes:db.prepare(this.sql).run(...this.params).changes}}}async raw(){const s=db.prepare(this.sql);s.setReturnArrays(true);return s.all(...this.params)}}
globalThis.__contasEnv={HOSPEDAGEM:'cloudflare',ADMIN_EMAIL:'dono@example.com',ADMIN_CODIGO:'codigo-secreto-de-teste-123',ADMIN_SESSION_SECRET:'test-only-'.repeat(5),DB:{prepare:sql=>new Statement(sql)}};
globalThis.__contasHeaders=new Headers();
const plugin={name:'runtime-mock',setup(b){b.onResolve({filter:/^(cloudflare:workers|next\/headers|next\/navigation)$/},a=>({path:a.path,namespace:'mock'}));b.onLoad({filter:/.*/,namespace:'mock'},a=>({contents:a.path==='cloudflare:workers'?'export const env=globalThis.__contasEnv':a.path==='next/headers'?'export async function headers(){return globalThis.__contasHeaders}':'export function redirect(p){throw Error(p)}',loader:'js'}))}};
async function bundle(entry,n){const outfile=join(temp,n+'.mjs');await build({entryPoints:[entry],outfile,platform:'node',format:'esm',bundle:true,plugins:[plugin],logLevel:'silent'});return import(pathToFileURL(outfile))}
const pedido=(path,body,origin='https://test.local')=>new Request('https://test.local'+path,{method:'POST',headers:{origin,'content-type':'application/json'},body:JSON.stringify(body)});
const usar=(...cookies)=>{globalThis.__contasHeaders=new Headers(cookies.length?{cookie:cookies.join('; ')}:{})};
const cookieDe=r=>r.headers.get('set-cookie').split(';')[0];
const id=n=>String(n).padStart(32,'a'),UA='Mozilla/5.0 (Windows NT 10.0) Chrome/140';
try{
 const visitas=await bundle('app/api/visitas/route.ts','visitas'),conta=await bundle('app/api/conta/route.ts','conta'),sessao=await bundle('app/api/admin-session/route.ts','admin');
 const {derivarSenha}=await bundle('lib/derivar-senha.ts','senha');
 const enviar=(corpo,{ua=UA,cookie=''}={})=>visitas.POST(new Request('https://test.local/api/visitas',{method:'POST',headers:{origin:'https://test.local','content-type':'application/json','user-agent':ua,cookie,'cf-connecting-ip':'203.0.113.7'},body:JSON.stringify(corpo)}));
 const contas=()=>Object.fromEntries(db.prepare('SELECT page,visits,views FROM visit_counts').all().map(l=>[l.page,[l.visits,l.views]])),online=()=>db.prepare('SELECT id,page FROM visitors_online ORDER BY id').all().length;
 assert.equal((await enviar({id:id(1),pagina:'/',tipo:'visita'})).status,204);
 await enviar({id:id(1),pagina:'/privacidade',tipo:'pagina'});await enviar({id:id(1),pagina:'/privacidade',tipo:'sinal'});await enviar({id:id(2),pagina:'/',tipo:'visita'});
 assert.deepEqual(contas(),{'*':[2,3],'/':[2,2],'/privacidade':[0,1]});assert.equal(online(),2);
 // A saída da página anterior, atrasada, não tira a pessoa da lista.
 await enviar({id:id(1),pagina:'/',tipo:'saida'});assert.equal(online(),2);await enviar({id:id(1),pagina:'/privacidade',tipo:'saida'});assert.equal(online(),1);
 // Robôs, endereços inventados e dados fora do formato não contam.
 for(const ua of ['Googlebot/2.1','Mozilla/5.0 (compatible; bingbot/2.0)','curl/8'])await enviar({id:id(3),pagina:'/',tipo:'visita'},{ua});
 await enviar({id:id(4),pagina:'/nao-existe',tipo:'visita'});
 for(const ruim of [{pagina:'/?cpf=52998224725'},{pagina:'/a/b'},{id:'x'},{tipo:'outro'}])assert.equal((await enviar({id:id(5),pagina:'/',tipo:'visita',...ruim})).status,400);
 assert.deepEqual(contas()['*'],[2,3]);
 assert(!JSON.stringify([db.prepare('SELECT * FROM visit_counts').all(),db.prepare('SELECT * FROM visitors_online').all()]).includes('203.0.113.7'),'endereço IP não é gravado');
 // Administrador: não conta, e só ele lê o resumo depois da senha administrativa.
 const criar=async b=>cookieDe(await conta.POST(pedido('/api/conta',{action:'criar',consent:true,phone:'47999999999',...b,password:await derivarSenha(b.password,b.email)})));
 const ana=await criar({name:'Ana Teste',email:'ana@example.com',password:'senha-da-ana'}),dono=await criar({name:'Dono Teste',email:'dono@example.com',password:'senha-dono-1',codigo:'codigo-secreto-de-teste-123'});
 usar(dono);assert.equal((await enviar({id:id(6),pagina:'/',tipo:'visita'},{cookie:dono})).status,205);assert.deepEqual(contas()['*'],[2,3]);
 usar(ana);await enviar({id:id(7),pagina:'/',tipo:'visita'},{cookie:ana});assert.deepEqual(contas()['*'],[3,4]);
 const ler=()=>visitas.GET(new Request('https://test.local/api/visitas?dias=30'));
 assert.equal((await ler()).status,403);usar(dono);assert.equal((await ler()).status,403);
 const r=await sessao.POST(pedido('/api/admin-session',{action:'setup',username:'dono@example.com',password:'senha-admin-123'}));usar(dono,cookieDe(r));
 db.exec("UPDATE visitors_online SET seen_at=1 WHERE id='"+id(2)+"'");const d=await (await ler()).json();
 assert.equal(d.online,1,'sinal antigo não conta');assert.deepEqual(d.porDia,[{dia:d.hoje,visitas:3,paginas:4}]);assert.deepEqual(d.porPagina[0],{pagina:'/',visualizacoes:3});assert.equal(online(),1,'código antigo apagado');
 // Perto do teto diário, a contagem para e preserva as gravações de pedidos.
 db.exec("UPDATE visit_counts SET views=14999 WHERE page='*'");usar();await enviar({id:id(8),pagina:'/',tipo:'visita'});await enviar({id:id(9),pagina:'/',tipo:'visita'});assert.equal(contas()['*'][1],15000);
 console.log('PASS visitas');
}finally{rmSync(temp,{recursive:true,force:true})}
