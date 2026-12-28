import {json} from '../../access';
import {assinaturaConfere,conferirPagamento,pagamentoPorId} from '../../pagamentos';

/** Endereço dos avisos (webhook) do Mercado Pago. O corpo não é usado: só o id assinado, conferido na API deles. */
export async function POST(request:Request){
 const id=new URL(request.url).searchParams.get('data.id')||'';
 if(!/^[A-Za-z0-9_-]{1,64}$/.test(id)||!await assinaturaConfere(request,id))return json({error:'Assinatura inválida.'},401);
 try{
  const pagamento=await pagamentoPorId(id)||await pagamentoPorId(id.toUpperCase());
  // Avisos de outros pedidos da mesma conta, ou o teste do painel deles, são aceitos e ignorados.
  if(pagamento)await conferirPagamento(pagamento);
  return json({ok:true});
 }catch{return json({error:'Tente novamente.'},503)}
}
