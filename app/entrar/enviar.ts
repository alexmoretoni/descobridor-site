/** Chama a API de contas e transforma a resposta de erro em exceção com a mensagem dela. */
export async function enviarConta(dados:Record<string,unknown>){
 const resposta=await fetch('/api/conta',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(dados)});
 const corpo=await resposta.json() as {error?:string;name?:string};
 if(!resposta.ok)throw Error(corpo.error||'Não foi possível concluir. Tente novamente.');
 return corpo;
}
