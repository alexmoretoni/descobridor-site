import {bodyOf,identity,json} from '../../access';
import {hasAdminSession} from '../../admin-security';
import {cookieDaConta} from '../../contas';
import {dentroDoLimite,ehRobo,registrarVisita,resumoDeVisitas,sair} from '../../visitas';

const vazio=()=>new Response(null,{status:204,headers:{'Cache-Control':'no-store'}});
/** Sinal do navegador do visitante. Falhas ficam em silêncio: a contagem nunca atrapalha a página. */
export async function POST(request:Request){
 try{
  const {id,pagina,tipo}=await bodyOf(request);
  if(typeof id!=='string'||!/^[a-f0-9]{32}$/.test(id)||typeof pagina!=='string'||!/^\/[a-z0-9-]{0,100}$/.test(pagina)||!['visita','pagina','sinal','saida'].includes(tipo))return json({error:'Registro inválido.'},400);
  if(ehRobo(request)||!await dentroDoLimite(request))return vazio();
  if(tipo==='saida'){await sair(id,pagina);return vazio()}
  // As visitas do próprio administrador não entram na conta. Sem cookie de conta, nem consulta o banco.
  if(request.headers.get('cookie')?.includes(cookieDaConta+'=')&&(await identity()).admin)return new Response(null,{status:205});
  await registrarVisita({id,pagina,tipo});return vazio();
 }catch{return vazio()}
}
export async function GET(request:Request){
 const {user,admin}=await identity();
 if(!user||!admin||!await hasAdminSession(user.userId))return json({error:'Entre novamente com sua senha administrativa.',adminLoginRequired:true},403);
 const dias=Number(new URL(request.url).searchParams.get('dias'));
 return json(await resumoDeVisitas([7,30,90,365].includes(dias)?dias:30));
}
