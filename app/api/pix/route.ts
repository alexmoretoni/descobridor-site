import {eq} from 'drizzle-orm';
import {bodyOf,identity,json} from '../../access';
import {getDb} from '../../../db';
import {orders} from '../../../db/schema';
import {ErroDePagamento,criarPix,pagamentoDoPedido,resumoDoPagamento} from '../../pagamentos';

async function pedidoDaPessoa(id:unknown){
 const {user,admin}=await identity();if(!user)throw new ErroDePagamento('Entre na sua conta.',401);
 const [pedido]=await getDb().select().from(orders).where(eq(orders.id,String(id||''))).limit(1);
 if(!pedido||pedido.userId!==user.userId)throw new ErroDePagamento('Pedido não encontrado.',404);
 return {pedido,admin};
}
const falha=(erro:unknown)=>erro instanceof ErroDePagamento?json({error:erro.message},erro.status):json({error:'Não foi possível concluir. Tente novamente.'},400);

export async function GET(request:Request){
 try{const {pedido}=await pedidoDaPessoa(new URL(request.url).searchParams.get('pedido')),p=await pagamentoDoPedido(pedido);return json({pagamento:p&&resumoDoPagamento(p)})}catch(erro){return falha(erro)}
}
export async function POST(request:Request){
 try{const {pedido,admin}=await pedidoDaPessoa((await bodyOf(request)).pedido);return json({pagamento:resumoDoPagamento(await criarPix(pedido,admin))})}catch(erro){return falha(erro)}
}
