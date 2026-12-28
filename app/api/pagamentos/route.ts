import {desc} from 'drizzle-orm';
import {bodyOf,identity,json} from '../../access';
import {audit} from '../../admin-actions';
import {hasAdminSession} from '../../admin-security';
import {getDb} from '../../../db';
import {pixPayments} from '../../../db/schema';
import {ErroDePagamento,avisosAssinados,configuracaoPix,conferirPagamento,modoDoMercadoPago,pagamentoPorId,salvarConfiguracaoPix} from '../../pagamentos';

async function administrador(){const {user,admin}=await identity();return user&&admin&&await hasAdminSession(user.userId)?user:null}
const negado=()=>json({error:'Entre novamente com sua senha administrativa.',adminLoginRequired:true},403);

export async function GET(){
 if(!await administrador())return negado();
 const pagamentos=await getDb().select({id:pixPayments.id,pedido:pixPayments.orderId,modo:pixPayments.mode,valorCentavos:pixPayments.amountCents,situacao:pixPayments.status,criadoEm:pixPayments.createdAt,pagoEm:pixPayments.paidAt}).from(pixPayments).orderBy(desc(pixPayments.createdAt)).limit(50);
 return json({modo:modoDoMercadoPago(),avisosAssinados:avisosAssinados(),config:await configuracaoPix(),pagamentos});
}
export async function POST(request:Request){
 try{
  const dados=await bodyOf(request),user=await administrador();if(!user)return negado();
  if(dados.action==='salvar'){await salvarConfiguracaoPix(dados);await audit(user.userId,dados.ativo===true?'pix_enabled':'pix_disabled','pagamento-pix');return json({ok:true})}
  if(dados.action==='conferir'){const p=await pagamentoPorId(String(dados.id||''));if(!p)return json({error:'Cobrança não encontrada.'},404);await conferirPagamento(p);return json({ok:true})}
  return json({error:'Ação inválida.'},400);
 }catch(erro){return erro instanceof ErroDePagamento?json({error:erro.message},erro.status):json({error:'Não foi possível concluir. Tente novamente.'},400)}
}
