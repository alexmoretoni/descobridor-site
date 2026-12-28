'use client';
import {useEffect,useState} from 'react';
import type {ConfiguracaoPix} from './pagamentos';

type Dados={modo:'teste'|'producao'|null;avisosAssinados:boolean;config:ConfiguracaoPix;pagamentos:{id:string;pedido:string;modo:string;valorCentavos:number;situacao:string;criadoEm:string;pagoEm:string|null}[]};
const dinheiro=(c:number)=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(c/100);
const data=(v:string|null)=>v?new Date(v).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'}):'—';
const nomes:Record<string,string>={pendente:'Aguardando',pago:'Pago',expirado:'Vencido',cancelado:'Cancelado',devolvido:'Devolvido'};
export const nomeDoPagamento=(v:string)=>!v?'—':v.startsWith('teste_')?(nomes[v.slice(6)]||v)+' (teste)':nomes[v]||v;

async function buscar(){const r=await fetch('/api/pagamentos',{cache:'no-store'}),d=await r.json() as Dados&{error?:string};if(!r.ok)throw Error(d.error||'Não foi possível carregar.');return d}

export default function PagamentosAdmin(){
 const [dados,setDados]=useState<Dados|null>(null),[config,setConfig]=useState<ConfiguracaoPix>({ativo:false,pagarAntes:false,entrega:''}),[erro,setErro]=useState(''),[aviso,setAviso]=useState('');
 const aplicar=(d:Dados)=>{setDados(d);setConfig(d.config)};
 useEffect(()=>{let ativo=true;buscar().then(d=>ativo&&aplicar(d),e=>ativo&&setErro(e.message));return ()=>{ativo=false}},[]);
 async function enviar(corpo:Record<string,unknown>,feito:string){
  setErro('');setAviso('');
  const r=await fetch('/api/pagamentos',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(corpo)}),d=await r.json() as {error?:string};
  if(!r.ok){setErro(d.error||'Não foi possível salvar.');return}setAviso(feito);await buscar().then(aplicar,e=>setErro(e.message));
 }
 if(!dados)return <section className="box">{erro||'Carregando pagamentos…'}</section>;
 return <>
  <form className="box" onSubmit={e=>{e.preventDefault();void enviar({action:'salvar',...config},'Configuração salva.')}}>
   <h2>Pix com Mercado Pago</h2>
   <div className="statrow"><span>Token salvo</span><b>{dados.modo==='teste'?'De teste':dados.modo==='producao'?'De produção':'Ausente ou recusado'}</b></div>
   <div className="statrow"><span>Assinatura dos avisos</span><b>{dados.avisosAssinados?'Configurada':'Falta configurar'}</b></div>
   <div className="statrow"><span>Quem vê o Pix</span><b>{dados.modo==='teste'?'Só você, no modo de teste':dados.modo==='producao'&&dados.config.ativo&&dados.avisosAssinados?'Todos os clientes':'Ninguém'}</b></div>
   <p className="hint">Com o token de teste, faça um pedido no site usando esta conta para ver o Pix. Os clientes continuam indo para o WhatsApp.</p>
   <label>Como e em quanto tempo o relatório é entregue<textarea maxLength={400} rows={3} style={{width:'100%'}} placeholder="Ex.: A equipe envia o relatório em PDF pelo WhatsApp em até … após o pagamento." value={config.entrega} onChange={e=>setConfig({...config,entrega:e.target.value})}/></label>
   <p className="hint">O cliente lê este texto antes de pagar.</p>
   <label style={{display:'block',margin:'10px 0'}}><input type="checkbox" checked={config.pagarAntes} onChange={e=>setConfig({...config,pagarAntes:e.target.checked})}/> Permitir o pagamento logo após o pedido</label>
   <p className="hint">Desmarcado, o Pix só é liberado quando você muda o pedido para &quot;Em atendimento&quot;, depois de confirmar que o relatório pode ser entregue.</p>
   <label style={{display:'block',margin:'10px 0'}}><input type="checkbox" checked={config.ativo} disabled={dados.modo!=='producao'&&!config.ativo} onChange={e=>setConfig({...config,ativo:e.target.checked})}/> Receber Pix de verdade dos clientes</label>
   {dados.modo!=='producao'&&<p className="hint">Disponível quando o token de produção estiver salvo e publicado.</p>}
   {erro&&<div className="message error" role="alert">{erro}</div>}{aviso&&<div className="message" role="status">{aviso}</div>}
   <button className="primary">Salvar</button>
  </form>
  <section className="box"><h2>Últimas cobranças</h2>{dados.pagamentos.length?<div className="tablewrap"><table><thead><tr>{['Pedido','Valor','Situação','Criada em','Paga em',''].map(n=><th key={n}>{n}</th>)}</tr></thead><tbody>{dados.pagamentos.map(p=><tr key={p.id}><td><strong>{p.pedido}</strong></td><td>{dinheiro(p.valorCentavos)}</td><td>{nomeDoPagamento((p.modo==='teste'?'teste_':'')+p.situacao)}</td><td>{data(p.criadoEm)}</td><td>{data(p.pagoEm)}</td><td><button type="button" className="secondary" onClick={()=>void enviar({action:'conferir',id:p.id},'Situação conferida no Mercado Pago.')}>Conferir</button></td></tr>)}</tbody></table></div>:<p className="hint">Nenhuma cobrança criada ainda.</p>}</section>
 </>;
}
