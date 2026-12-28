/* eslint-disable @next/next/no-html-link-for-pages, @next/next/no-img-element */
'use client';
import {useEffect,useState} from 'react';
import type {resumoDoPagamento} from '../../pagamentos';

type Resumo=ReturnType<typeof resumoDoPagamento>;
const dinheiro=(c:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const hora=(v:string)=>new Date(v).toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo',hour:'2-digit',minute:'2-digit'});
const estilo=`.pix-resumo{display:flex;justify-content:space-between;gap:16px;align-items:baseline;padding:14px 16px;border-radius:12px;background:#0b4f5c;color:#fff;margin-bottom:16px}.pix-resumo strong{font:800 26px Gabarito,sans-serif;white-space:nowrap}
.pix-teste{padding:12px 14px;border:2px solid #cf3a17;border-radius:12px;font-weight:600}.pix-qr{display:block;width:220px;height:220px;margin:0 auto 14px}.pix-codigo{box-sizing:border-box;width:100%;height:92px;padding:10px 12px;border:2px solid #cfdcdd;border-radius:10px;font:14px/1.4 monospace;color:#0b2b33;resize:none;overflow-wrap:anywhere}
.pix-situacao{padding:14px 16px;border-radius:12px;background:#e4f3ec;font-weight:600}.conta .conta-enviar+.conta-ajuda{text-align:center}`;

export default function PainelPix({pedido,valorCentavos,descricao,disponivel,liberado,teste,entrega,whatsapp,inicial}:{pedido:string;valorCentavos:number;descricao:string;disponivel:boolean;liberado:boolean;teste:boolean;entrega:string;whatsapp:string;inicial:Resumo|null}){
 const [pagamento,setPagamento]=useState(inicial),[erro,setErro]=useState(''),[ocupado,setOcupado]=useState(false),[copiado,setCopiado]=useState(false);
 const aguardando=pagamento?.situacao==='pendente';
 useEffect(()=>{
  if(!aguardando||!pagamento)return;
  const limite=Date.parse(pagamento.venceEm)+60000;
  const relogio=setInterval(async()=>{
   if(document.hidden||Date.now()>limite)return;
   const r=await fetch('/api/pix?pedido='+pedido,{cache:'no-store'}).catch(()=>null);if(!r?.ok)return;
   const d=await r.json() as {pagamento:Resumo|null};if(d.pagamento)setPagamento(d.pagamento);
  },6000);
  return ()=>clearInterval(relogio);
 },[aguardando,pagamento,pedido]);
 async function gerar(){
  setErro('');setOcupado(true);
  try{const r=await fetch('/api/pix',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pedido})}),d=await r.json() as {error?:string;pagamento:Resumo};if(!r.ok)throw Error(d.error);setPagamento(d.pagamento)}
  catch(e){setErro((e as Error).message)}finally{setOcupado(false)}
 }
 const conversa=whatsapp&&<p className="conta-ajuda"><a href={whatsapp}>Falar com a equipe no WhatsApp</a></p>;
 const vencido=pagamento&&['expirado','cancelado'].includes(pagamento.situacao);
 return <><style dangerouslySetInnerHTML={{__html:estilo}}/>
  <div className="pix-resumo"><span>Pedido {pedido}<br/>{descricao}</span><strong>{dinheiro(valorCentavos)}</strong></div>
  {(teste||pagamento?.modo==='teste')&&<p className="pix-teste">Pagamento de teste, visível só para o administrador. Não pague este código com dinheiro de verdade.</p>}
  {pagamento?.situacao==='pago'?<>
   <p className="pix-situacao" role="status">{pagamento.modo==='teste'?'Pagamento de teste confirmado.':'Pagamento confirmado.'}</p>
   {entrega&&<p>{entrega}</p>}
   {whatsapp&&<><p>Envie a referência completa pelo WhatsApp. O pedido guarda só uma parte dela.</p><a className="conta-enviar conta-botao" href={whatsapp}>Continuar no WhatsApp</a></>}
   <p className="conta-ajuda"><a href="/cliente">Ver meus pedidos</a></p>
  </>:pagamento?.situacao==='devolvido'?<><p className="pix-situacao" role="status">O valor deste pedido foi devolvido.</p>{conversa}</>
  :aguardando&&pagamento?<>
   {/^[A-Za-z0-9+/=]+$/.test(pagamento.imagem)&&<img className="pix-qr" alt="QR Code do Pix" src={'data:image/png;base64,'+pagamento.imagem}/>}
   <label>Pix copia e cola<textarea className="pix-codigo" readOnly value={pagamento.copiaECola} onFocus={e=>e.currentTarget.select()}/></label>
   <p><button type="button" className="conta-enviar" onClick={()=>navigator.clipboard.writeText(pagamento.copiaECola).then(()=>{setCopiado(true);setTimeout(()=>setCopiado(false),3000)},()=>setErro('Selecione o código e copie manualmente.'))}>{copiado?'Código copiado':'Copiar código Pix'}</button></p>
   <p role="status">Aguardando o pagamento. O código vale até {hora(pagamento.venceEm)} (horário de Brasília), e esta página se atualiza sozinha.</p>
   {entrega&&<p>{entrega}</p>}{conversa}
  </>:!disponivel?<><p>O pagamento por Pix não está disponível agora. A equipe continua o atendimento pelo WhatsApp.</p>{conversa}</>
  :!liberado?<><p>A equipe confirma primeiro quais informações estão disponíveis. Depois disso, o Pix é liberado nesta página.</p>{conversa}</>
  :<>
   {vencido&&<p className="pix-situacao" role="status">O código anterior venceu ou foi cancelado. Gere outro para pagar.</p>}
   <p><strong>Antes de pagar:</strong> {entrega}</p>
   <p>Cancelamento e reembolso seguem os <a href="/termos">termos</a>.</p>
   <button type="button" className="conta-enviar" disabled={ocupado} onClick={gerar}>{ocupado?'Gerando…':'Gerar Pix de '+dinheiro(valorCentavos)}</button>
   {conversa}
  </>}
  <p role="alert" className="conta-erro">{erro}</p>
 </>;
}
