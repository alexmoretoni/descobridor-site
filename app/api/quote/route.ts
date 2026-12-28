import {identity,json} from '../../access';
import {pixPara} from '../../pagamentos';
import {resolveQuote} from '../../commerce';
export async function GET(request:Request){const p=new URL(request.url).searchParams;try{const [oferta,pix]=await Promise.all([resolveQuote({queryType:p.get('type')||'CPF',pageSlug:p.get('pageSlug'),productId:p.get('productId')}),identity().then(({admin})=>pixPara(admin)).catch(()=>null)]);return json({...oferta,pix:pix&&{teste:pix.modo==='teste',entrega:pix.entrega,pagarAntes:pix.pagarAntes}});}catch(e){return json({error:e instanceof Error?e.message:'Oferta indisponível.'},400);}}
