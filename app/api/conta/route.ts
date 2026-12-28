import {bodyOf,json} from '../../access';
import {ErroDeConta,cookieVazio,criarConta,entrar,limitarTentativas,sair,trocarSenha,usarLinkDeSenha} from '../../contas';

const comCookie=(dados:unknown,cookie:string)=>Response.json(dados,{headers:{'Cache-Control':'no-store','Set-Cookie':cookie}});

export async function POST(request:Request){
 try{
  const dados=await bodyOf(request);
  if(dados.action==='sair'){await sair();return comCookie({ok:true},cookieVazio)}
  await limitarTentativas(request);
  if(dados.action==='criar'){const {conta,cookie}=await criarConta(dados);return comCookie({registered:true,...conta},cookie)}
  if(dados.action==='entrar'){const {conta,cookie}=await entrar(dados);return comCookie({registered:true,...conta},cookie)}
  if(dados.action==='trocarSenha')return comCookie({ok:true},await trocarSenha(dados));
  if(dados.action==='usarLink')return comCookie({ok:true},await usarLinkDeSenha(dados));
  return json({error:'Ação inválida.'},400);
 }catch(erro){
  if(erro instanceof ErroDeConta)return json({error:erro.message},erro.status);
  return json({error:'Não foi possível concluir. Tente novamente.'},400);
 }
}
