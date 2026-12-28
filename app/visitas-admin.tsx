'use client';
import {useEffect,useState} from 'react';

type Dados={hoje:string;online:number;onlinePorPagina:{pagina:string;n:number}[];porDia:{dia:string;visitas:number;paginas:number}[];porPagina:{pagina:string;visualizacoes:number}[]};
const numero=(n:number)=>n.toLocaleString('pt-BR');
const dia=(v:string)=>v.split('-').reverse().join('/');
const nome=(p:string)=>p==='/'?'Página inicial':p;

export default function VisitasAdmin(){
 const [dias,setDias]=useState(30),[dados,setDados]=useState<Dados|null>(null),[erro,setErro]=useState(''),[hora,setHora]=useState('');
 useEffect(()=>{
  let ativo=true;
  const buscar=async()=>{
   if(document.hidden)return;
   try{
    const r=await fetch('/api/visitas?dias='+dias,{cache:'no-store'}),d=await r.json() as Dados&{error?:string};
    if(!ativo)return;if(!r.ok){setErro(d.error||'Não foi possível carregar.');return}
    setDados(d);setErro('');setHora(new Date().toLocaleTimeString('pt-BR',{timeZone:'America/Sao_Paulo'}));
   }catch{if(ativo)setErro('Não foi possível atualizar. Tentando de novo em instantes.')}
  };
  void buscar();const relogio=setInterval(buscar,30000);document.addEventListener('visibilitychange',buscar);
  return ()=>{ativo=false;clearInterval(relogio);document.removeEventListener('visibilitychange',buscar)};
 },[dias]);
 if(!dados)return <section className="box">{erro||'Carregando visitas…'}</section>;
 const hoje=dados.porDia.find(d=>d.dia===dados.hoje),total=dados.porDia.reduce((t,d)=>t+d.visitas,0),maior=Math.max(1,...dados.porDia.map(d=>d.visitas)),maiorPagina=Math.max(1,...dados.porPagina.map(d=>d.visualizacoes));
 return <>
  {erro&&<div className="message error" role="alert">{erro}</div>}
  <div className="metrics">{([['Online agora',dados.online],['Visitas hoje',hoje?.visitas||0],['Páginas vistas hoje',hoje?.paginas||0],[`Visitas em ${dias} dias`,total]] as [string,number][]).map(([rotulo,valor])=><div className="metric" key={rotulo}><span>{rotulo}</span><b>{numero(valor)}</b></div>)}</div>
  <p className="hint">Online é quem deu sinal nos últimos 2 minutos. Atualiza sozinho a cada 30 segundos; última vez às {hora}.</p>
  <div className="twocol">
   <section className="box"><h2>Páginas abertas agora</h2>{dados.onlinePorPagina.length?dados.onlinePorPagina.map(p=><div className="statrow" key={p.pagina}><span>{nome(p.pagina)}</span><b>{numero(p.n)}</b></div>):<p className="hint">Ninguém no site neste momento.</p>}</section>
   <section className="box"><h2>Páginas mais vistas</h2>{dados.porPagina.length?dados.porPagina.map(p=><div className="visita-linha" key={p.pagina}><span>{nome(p.pagina)}</span><div><i style={{width:p.visualizacoes/maiorPagina*100+'%'}}/></div><b>{numero(p.visualizacoes)}</b></div>):<p className="hint">Ainda não há páginas vistas no período.</p>}</section>
  </div>
  <section className="box"><div className="toolbar"><h2>Histórico de visitas</h2><label>Período <select value={dias} onChange={e=>setDias(Number(e.target.value))}><option value={7}>7 dias</option><option value={30}>30 dias</option><option value={90}>90 dias</option><option value={365}>1 ano</option></select></label></div>
   {dados.porDia.length?<div className="tablewrap"><table><thead><tr><th>Dia</th><th>Visitas</th><th aria-hidden="true" style={{width:'50%'}}/><th>Páginas vistas</th></tr></thead><tbody>{dados.porDia.map(d=><tr key={d.dia}><td>{dia(d.dia)}</td><td><strong>{numero(d.visitas)}</strong></td><td aria-hidden="true"><div className="visita-barra"><i style={{width:d.visitas/maior*100+'%'}}/></div></td><td>{numero(d.paginas)}</td></tr>)}</tbody></table></div>:<p className="hint">O histórico começa com a primeira visita depois desta publicação.</p>}
   <p className="hint">Dias no horário de Brasília. Suas próprias visitas, com a conta de administrador conectada, e as de robôs conhecidos ficam de fora. A mesma pessoa conta de novo quando volta em outra aba ou depois de fechar o navegador.</p>
  </section>
  <style>{`.visita-linha{display:grid;grid-template-columns:minmax(0,1fr) 30% auto;gap:12px;align-items:center;padding:9px 0}.visita-linha span{overflow-wrap:anywhere}.visita-linha>div,.visita-barra{height:8px;border-radius:4px;background:#eef3f4}.visita-linha i,.visita-barra i{display:block;height:100%;min-width:2px;border-radius:4px;background:#0b4f5c}`}</style>
 </>;
}
