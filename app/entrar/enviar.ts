import {derivarSenha} from '../../lib/derivar-senha';

/** Chama a API de contas e transforma a resposta de erro em exceção com a mensagem dela. As senhas exigem o e-mail da conta em `dados.email`. */
export async function enviarConta(entrada:Record<string,unknown>){
 const dados={...entrada};
 for(const campo of ['password','newPassword'])if(typeof dados[campo]==='string')dados[campo]=await derivarSenha(dados[campo] as string,String(dados.email||''));
 const resposta=await fetch('/api/conta',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)});
 const corpo=await resposta.json() as {error?:string;name?:string};
 if(!resposta.ok)throw Error(corpo.error||'Não foi possível concluir. Tente novamente.');
 return corpo;
}
