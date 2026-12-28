/* eslint-disable @next/next/no-html-link-for-pages */
import type {Metadata} from 'next';
import {notFound} from 'next/navigation';
import {eq} from 'drizzle-orm';
import {identity} from '../../access';
import {requireChatGPTUser} from '../../chatgpt-auth';
import Moldura from '../../entrar/moldura';
import {pagamentoDoPedido,pixPara,podePagar,resumoDoPagamento} from '../../pagamentos';
import {settings} from '../../settings';
import {getDb} from '../../../db';
import {orders} from '../../../db/schema';
import PainelPix from './painel-pix';

export const metadata:Metadata={title:'Pagamento do pedido | Descobridor',robots:{index:false,follow:false}};
export const dynamic='force-dynamic';

export default async function Pagamento({params}:{params:Promise<{pedido:string}>}){
 const id=(await params).pedido;if(!/^CC-[A-Z0-9]{8}$/.test(id))notFound();
 await requireChatGPTUser('/pagamento/'+id);
 const {user,admin}=await identity();
 const [pedido]=await getDb().select().from(orders).where(eq(orders.id,id)).limit(1);
 if(!user||!pedido||pedido.userId!==user.userId)notFound();
 const [pix,pagamento,config]=await Promise.all([pixPara(admin),pagamentoDoPedido(pedido),settings()]);
 const numero=String(config.whatsapp||'').replace(/\D/g,'');
 const whatsapp=/^\d{10,15}$/.test(numero)?`https://wa.me/${numero}?text=${encodeURIComponent(`Olá! Meu pedido é o ${pedido.id} (${pedido.queryType}, referência ${pedido.queryMasked}).`)}`:'';
 return <Moldura titulo="Pagamento do pedido">
  <PainelPix pedido={pedido.id} valorCentavos={pedido.amountCents} descricao={'Relatório por '+pedido.queryType+' · '+pedido.queryMasked}
   disponivel={!!pix} liberado={!!pix&&podePagar(pedido,pix)} teste={pix?.modo==='teste'} entrega={pix?.entrega||''} whatsapp={whatsapp} inicial={pagamento&&resumoDoPagamento(pagamento)}/>
 </Moldura>;
}
