/**
 * Transforma a senha em uma chave antes de sair do navegador.
 * O cálculo que dificulta adivinhar senhas é pesado e estoura o limite de processamento por
 * visita do servidor, que por isso recebe só o resultado e guarda um resumo dele com sal próprio.
 * Mudar o prefixo, o sal ou as repetições invalida todas as senhas existentes.
 */
const REPETICOES=310000;
export type UsoDaSenha='conta'|'admin';
export async function derivarSenha(senha:string,email:string,uso:UsoDaSenha='conta'):Promise<string>{
 const texto=new TextEncoder(),sal=`descobridor-${uso}:${email.trim().toLowerCase()}`;
 const chave=await crypto.subtle.importKey('raw',texto.encode(senha),'PBKDF2',false,['deriveBits']);
 const bits=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:texto.encode(sal),iterations:REPETICOES},chave,256);
 return 'v1.'+btoa(String.fromCharCode(...new Uint8Array(bits))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
export const senhaDerivada=(valor:string)=>/^v1\.[A-Za-z0-9_-]{43}$/.test(valor);
