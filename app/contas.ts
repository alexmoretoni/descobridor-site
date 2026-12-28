import {headers} from 'next/headers';
import {env} from 'cloudflare:workers';
import {and,eq,gt,lt,ne,sql} from 'drizzle-orm';
import {getDb} from '../db';
import {accounts,accountSessions,adminSecurity,passwordResets,profiles} from '../db/schema';
import {senhaDerivada} from '../lib/derivar-senha';
import {base64,constantEqual,hashPassword} from './admin-security';

export const cookieDaConta='__Host-descobridor-conta';
const DIAS_DE_SESSAO=30,TENTATIVAS=5,BLOQUEIO=15*60*1000,VALIDADE_DO_LINK=60*60*1000;
const SENHA_FALSA={salt:'AAAAAAAAAAAAAAAAAAAAAA',hash:'A'.repeat(43)};
type Conta=typeof accounts.$inferSelect;

/** Erro com mensagem que pode ser mostrada ao visitante. */
export class ErroDeConta extends Error{constructor(mensagem:string,readonly status=400){super(mensagem)}}

const configuracao=(nome:string)=>String((env as unknown as Record<string,string|undefined>)[nome]||'').trim();
const emailDoAdmin=()=>configuracao('ADMIN_EMAIL').toLowerCase();
export const normalizarEmail=(valor:unknown)=>String(valor||'').trim().toLowerCase();
export const ehAdmin=(conta:Conta)=>conta.admin===1&&!!emailDoAdmin()&&conta.email===emailDoAdmin();
export const idDoUsuario=(conta:Conta)=>'conta-'+conta.id;

const aleatorio=()=>base64(crypto.getRandomValues(new Uint8Array(32)));
async function resumo(token:string){return base64(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token))))}
async function novaSenha(senha:string){const salt=base64(crypto.getRandomValues(new Uint8Array(16)));return {salt,passwordHash:await hashPassword(senha,salt)}}
/** O tamanho da senha é conferido no navegador; aqui só chega a chave derivada dela. */
function validarSenha(valor:unknown){const senha=String(valor||'');if(!senhaDerivada(senha))throw new ErroDeConta('Atualize a página e tente de novo.');return senha}

/** Espaços e formas diferentes do mesmo caractere entram fácil ao copiar e colar. */
const limparCodigo=(valor:string)=>valor.normalize('NFKC').replace(/[\s\u200B-\u200D\uFEFF]/g,'');

/** Freio por endereço de rede, quando a hospedagem oferece o recurso. */
export async function limitarTentativas(request:Request){
 const limite=(env as unknown as {LIMITE_CONTA?:{limit(o:{key:string}):Promise<{success:boolean}>}}).LIMITE_CONTA;
 if(!limite)return;
 const {success}=await limite.limit({key:request.headers.get('cf-connecting-ip')||'sem-endereco'});
 if(!success)throw new ErroDeConta('Muitas tentativas seguidas. Aguarde um minuto e tente de novo.',429);
}

export async function contaAtual():Promise<Conta|null>{
 const token=((await headers()).get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieDaConta+'='))?.slice(cookieDaConta.length+1)||'';
 if(!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
 const [linha]=await getDb().select({conta:accounts}).from(accountSessions).innerJoin(accounts,eq(accounts.id,accountSessions.accountId))
  .where(and(eq(accountSessions.tokenHash,await resumo(token)),gt(accountSessions.expiresAt,new Date().toISOString()))).limit(1);
 return linha?.conta||null;
}

/** Abre a sessão e devolve o cookie. */
async function abrirSessao(contaId:string){
 const token=aleatorio(),agora=Date.now(),db=getDb();
 await db.delete(accountSessions).where(lt(accountSessions.expiresAt,new Date(agora).toISOString()));
 await db.insert(accountSessions).values({tokenHash:await resumo(token),accountId:contaId,createdAt:new Date(agora).toISOString(),expiresAt:new Date(agora+DIAS_DE_SESSAO*864e5).toISOString()});
 return `${cookieDaConta}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DIAS_DE_SESSAO*86400}`;
}
export const cookieVazio=`${cookieDaConta}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

export async function criarConta(dados:Record<string,unknown>){
 const name=String(dados.name||'').trim(),phone=String(dados.phone||'').replace(/\D/g,''),email=normalizarEmail(dados.email);
 if(name.length<3||name.length>100||!/^(?:55)?[1-9]{2}(?:9\d{8}|[2-5]\d{7})$/.test(phone)||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254)throw new ErroDeConta('Confira nome, telefone com DDD e e-mail.');
 if(dados.consent!==true)throw new ErroDeConta('Marque a autorização para registrar seus dados.');
 const senha=validarSenha(dados.password),db=getDb(),agora=new Date().toISOString();
 // O e-mail não é confirmado no cadastro. Por isso, o do administrador só vale com o código secreto.
 const admin=email===emailDoAdmin();
 if(admin){
  const codigo=limparCodigo(configuracao('ADMIN_CODIGO')),digitado=limparCodigo(String(dados.codigo||''));
  if(!digitado)throw new ErroDeConta('Este e-mail é da administração. Use a página de acesso administrativo.',403);
  if(codigo.length<20)throw new ErroDeConta('O código de administrador ainda não foi configurado no site.',403);
  if(!constantEqual(await resumo(digitado),await resumo(codigo)))throw new ErroDeConta(`O código não confere com o ADMIN_CODIGO publicado. Você digitou ${digitado.length} caracteres.`,403);
 }
 const [existente]=await db.select().from(accounts).where(eq(accounts.email,email)).limit(1);
 if(existente&&!admin)throw new ErroDeConta('Já existe uma conta com este e-mail. Entre com a sua senha.',409);
 const credencial=await novaSenha(senha);
 if(existente){
  // O código recupera o acesso do administrador: derruba as sessões e pede uma nova senha administrativa.
  await db.update(accounts).set({...credencial,name,phone,admin:1,failedAttempts:0,lockedUntil:null,updatedAt:agora}).where(eq(accounts.id,existente.id));
  await db.delete(accountSessions).where(eq(accountSessions.accountId,existente.id));
  await db.delete(adminSecurity).where(eq(adminSecurity.userId,idDoUsuario(existente)));
  return {conta:{name,email,phone},cookie:await abrirSessao(existente.id)};
 }
 const id=crypto.randomUUID();
 const [criada]=await db.insert(accounts).values({id,email,name,phone,...credencial,admin:admin?1:0,consentAt:agora,createdAt:agora,updatedAt:agora}).onConflictDoNothing({target:accounts.email}).returning({id:accounts.id});
 if(!criada)throw new ErroDeConta('Já existe uma conta com este e-mail. Entre com a sua senha.',409);
 await db.insert(profiles).values({userId:'conta-'+id,name,phone,contactEmail:email,updatedAt:agora}).onConflictDoNothing({target:profiles.userId});
 return {conta:{name,email,phone},cookie:await abrirSessao(id)};
}

async function conferirSenha(conta:Conta|undefined,senha:string){
 if(conta?.lockedUntil&&conta.lockedUntil>new Date().toISOString())throw new ErroDeConta('Muitas tentativas. Aguarde 15 minutos para tentar de novo.',429);
 // A conta inexistente custa o mesmo tempo, para a demora não revelar quais e-mails têm cadastro.
 const calculado=await hashPassword(validarSenha(senha),conta?.salt||SENHA_FALSA.salt);
 if(conta&&constantEqual(calculado,conta.passwordHash))return conta;
 if(conta){
  const bloqueio=new Date(Date.now()+BLOQUEIO).toISOString();
  await getDb().update(accounts).set({
   failedAttempts:sql`case when ${accounts.failedAttempts}+1>=${TENTATIVAS} then 0 else ${accounts.failedAttempts}+1 end`,
   lockedUntil:sql`case when ${accounts.failedAttempts}+1>=${TENTATIVAS} then ${bloqueio} else null end`,
  }).where(eq(accounts.id,conta.id));
 }
 throw new ErroDeConta('E-mail ou senha incorretos.',401);
}

export async function entrar(dados:Record<string,unknown>){
 const db=getDb(),[encontrada]=await db.select().from(accounts).where(eq(accounts.email,normalizarEmail(dados.email))).limit(1);
 const conta=await conferirSenha(encontrada,String(dados.password||''));
 await db.update(accounts).set({failedAttempts:0,lockedUntil:null}).where(eq(accounts.id,conta.id));
 return {conta:{name:conta.name,email:conta.email,phone:conta.phone},cookie:await abrirSessao(conta.id)};
}

export async function sair(){
 const token=((await headers()).get('cookie')||'').split(';').map(v=>v.trim()).find(v=>v.startsWith(cookieDaConta+'='))?.slice(cookieDaConta.length+1);
 if(token)await getDb().delete(accountSessions).where(eq(accountSessions.tokenHash,await resumo(token)));
}

async function gravarSenha(contaId:string,senha:string){
 const db=getDb();
 await db.update(accounts).set({...await novaSenha(senha),failedAttempts:0,lockedUntil:null,updatedAt:new Date().toISOString()}).where(eq(accounts.id,contaId));
 await db.delete(accountSessions).where(eq(accountSessions.accountId,contaId));
 await db.delete(passwordResets).where(eq(passwordResets.accountId,contaId));
 return abrirSessao(contaId);
}

export async function trocarSenha(dados:Record<string,unknown>){
 const conta=await contaAtual();
 if(!conta)throw new ErroDeConta('Entre na sua conta.',401);
 const nova=validarSenha(dados.newPassword);
 await conferirSenha(conta,String(dados.password||''));
 return gravarSenha(conta.id,nova);
}

/** Link de uso único que o administrador envia depois de confirmar quem está pedindo. */
export async function criarLinkDeSenha(email:unknown,origem:string){
 const db=getDb(),[conta]=await db.select().from(accounts).where(and(eq(accounts.email,normalizarEmail(email)),ne(accounts.email,emailDoAdmin()))).limit(1);
 if(!conta)throw new ErroDeConta('Não há conta de cliente com este e-mail.',404);
 const token=aleatorio(),agora=Date.now();
 await db.delete(passwordResets).where(eq(passwordResets.accountId,conta.id));
 await db.insert(passwordResets).values({tokenHash:await resumo(token),accountId:conta.id,createdAt:new Date(agora).toISOString(),expiresAt:new Date(agora+VALIDADE_DO_LINK).toISOString()});
 return {id:conta.id,nome:conta.name,telefone:conta.phone,link:`${origem}/nova-senha#${token}&${encodeURIComponent(conta.email)}`};
}

export async function usarLinkDeSenha(dados:Record<string,unknown>){
 const senha=validarSenha(dados.newPassword),token=String(dados.token||'');
 // Apagar e ler no mesmo comando impede que o link seja usado duas vezes.
 const [link]=await getDb().delete(passwordResets).where(and(eq(passwordResets.tokenHash,await resumo(token)),gt(passwordResets.expiresAt,new Date().toISOString()))).returning({contaId:passwordResets.accountId});
 if(!link)throw new ErroDeConta('Este link venceu ou já foi usado. Peça outro pelo WhatsApp.',410);
 return gravarSenha(link.contaId,senha);
}
