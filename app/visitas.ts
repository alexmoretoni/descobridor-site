import {env} from 'cloudflare:workers';
import {desc,gte,lt,ne,and,eq,sql} from 'drizzle-orm';
import {getDb} from '../db';
import {visitCounts,visitorsOnline} from '../db/schema';
import {listPages} from './pages';

/** Conta como online quem deu sinal nos últimos 2 minutos; o navegador avisa a cada 60 segundos. */
const ONLINE_MS=120000;
/** Linha do dia inteiro, ao lado das linhas de cada página. */
const TOTAL='*';
const ROBO=/bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|monitor|curl|wget|python|axios|node-fetch|facebookexternalhit|whatsapp|telegram/i;

export const ehRobo=(request:Request)=>{const ua=request.headers.get('user-agent')||'';return !/mozilla/i.test(ua)||ROBO.test(ua)};
/** O endereço de rede só passa pelo contador temporário da Cloudflare; nada dele é gravado. */
export async function dentroDoLimite(request:Request){
 const limite=(env as unknown as {LIMITE_VISITA?:{limit(o:{key:string}):Promise<{success:boolean}>}}).LIMITE_VISITA;
 return !limite||(await limite.limit({key:request.headers.get('cf-connecting-ip')||'local'})).success;
}
export const diaEmBrasilia=(quando=new Date())=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Sao_Paulo'}).format(quando);

/** O plano gratuito tem um teto diário de gravações, dividido com cadastros e pedidos. A contagem para bem antes dele. */
const TETO_DE_PAGINAS=15000;
let diaCheio='';

export async function registrarVisita({id,pagina,tipo}:{id:string;pagina:string;tipo:'visita'|'pagina'|'sinal'}){
 const day=diaEmBrasilia();if(diaCheio===day)return;
 const db=getDb(),agora=Date.now();
 const online=db.insert(visitorsOnline).values({id,page:pagina,seenAt:agora}).onConflictDoUpdate({target:visitorsOnline.id,set:{page:pagina,seenAt:agora}});
 if(tipo==='sinal'){await online;return}
 const nova=tipo==='visita'?1:0;
 // Só páginas publicadas, para que ninguém encha o banco com endereços inventados.
 if(pagina!=='/'&&!(await listPages()).some(p=>p.status==='published'&&'/'+p.slug===pagina))return;
 const somar=(page:string)=>db.insert(visitCounts).values({day,page,visits:nova,views:1}).onConflictDoUpdate({target:[visitCounts.day,visitCounts.page],set:{views:sql`${visitCounts.views}+1`,visits:sql`${visitCounts.visits}+${nova}`}});
 await online;
 const [total]=await somar(TOTAL).returning({paginas:visitCounts.views});await somar(pagina);
 if(total.paginas>=TETO_DE_PAGINAS)diaCheio=day;
 // Quem fechou o navegador sem avisar também sai da lista.
 if(nova)await db.delete(visitorsOnline).where(lt(visitorsOnline.seenAt,agora-ONLINE_MS*5));
}
/** O aviso de saída pode chegar depois da página seguinte; por isso confere a página. */
export async function sair(id:string,pagina:string){await getDb().delete(visitorsOnline).where(and(eq(visitorsOnline.id,id),eq(visitorsOnline.page,pagina)))}

export async function resumoDeVisitas(dias:number){
 const db=getDb(),agora=Date.now(),desde=diaEmBrasilia(new Date(agora-(dias-1)*86400000));
 await db.delete(visitorsOnline).where(lt(visitorsOnline.seenAt,agora-ONLINE_MS*5));
 const [online,porDia,porPagina]=await Promise.all([
  db.select({pagina:visitorsOnline.page,n:sql<number>`count(*)`}).from(visitorsOnline).where(gte(visitorsOnline.seenAt,agora-ONLINE_MS)).groupBy(visitorsOnline.page).orderBy(desc(sql`count(*)`)),
  db.select({dia:visitCounts.day,visitas:visitCounts.visits,paginas:visitCounts.views}).from(visitCounts).where(and(eq(visitCounts.page,TOTAL),gte(visitCounts.day,desde))).orderBy(desc(visitCounts.day)),
  db.select({pagina:visitCounts.page,visualizacoes:sql<number>`sum(${visitCounts.views})`}).from(visitCounts).where(and(ne(visitCounts.page,TOTAL),gte(visitCounts.day,desde))).groupBy(visitCounts.page).orderBy(desc(sql`sum(${visitCounts.views})`)).limit(20)
 ]);
 return {hoje:diaEmBrasilia(),online:online.reduce((t,l)=>t+l.n,0),onlinePorPagina:online,porDia,porPagina};
}
