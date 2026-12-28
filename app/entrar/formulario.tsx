/* eslint-disable @next/next/no-html-link-for-pages */
'use client';
import {useState} from 'react';
import {enviarConta} from './enviar';

type Modo='entrar'|'criar'|'admin';
export default function Formulario({inicial,volta,ajuda}:{inicial:Modo;volta:string;ajuda:string}){
 const [modo,setModo]=useState<Modo>(inicial),[erro,setErro]=useState(''),[ocupado,setOcupado]=useState(false);
 const criando=modo!=='entrar';
 return <>
  {modo==='admin'
   ?<p>Defina ou recupere o acesso da administração. O código é o que foi salvo nos segredos do GitHub.</p>
   :<div className="conta-abas"><button type="button" aria-pressed={!criando} onClick={()=>{setModo('entrar');setErro('')}}>Já tenho conta</button><button type="button" aria-pressed={criando} onClick={()=>{setModo('criar');setErro('')}}>Criar conta</button></div>}
  <form onSubmit={async e=>{
   e.preventDefault();setErro('');setOcupado(true);
   try{const dados=Object.fromEntries(new FormData(e.currentTarget));await enviarConta({...dados,action:criando?'criar':'entrar',consent:modo==='admin'||dados.consent==='on'});window.location.assign(volta)}
   catch(err){setErro((err as Error).message);setOcupado(false)}
  }}>
   {criando&&<><label>Nome completo<input name="name" autoComplete="name" required minLength={3} maxLength={100}/></label>
   <label>Telefone com DDD<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="(47) 99999-9999"/></label></>}
   <label>E-mail<input name="email" type="email" autoComplete="username" required maxLength={254}/></label>
   <label>{criando?'Crie uma senha':'Senha'}<input name="password" type="password" autoComplete={criando?'new-password':'current-password'} required minLength={criando?8:undefined} maxLength={128} placeholder={criando?'No mínimo 8 caracteres':undefined}/></label>
   {modo==='admin'&&<label>Código de administrador<input name="codigo" type="text" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} data-1p-ignore data-lpignore="true" required/></label>}
   {modo==='criar'&&<label className="conta-aceite"><input name="consent" type="checkbox" required/> <span>Concordo com o registro dos meus dados para atendimento. <a href="/privacidade">Privacidade</a>.</span></label>}
   <p role="alert" className="conta-erro">{erro}</p>
   <button className="conta-enviar" disabled={ocupado}>{ocupado?'Aguarde…':modo==='admin'?'Salvar e continuar':criando?'Criar minha conta':'Entrar'}</button>
  </form>
  {modo==='entrar'&&ajuda&&<p className="conta-ajuda"><a href={ajuda}>Esqueci minha senha</a></p>}
 </>;
}

export function SairDaqui({volta}:{volta:string}){
 return <button className="conta-enviar" onClick={async()=>{await enviarConta({action:'sair'}).catch(()=>{});window.location.assign('/entrar?volta='+encodeURIComponent(volta))}}>Entrar com outra conta</button>;
}
