'use client';
import {useState} from 'react';
import {enviarConta} from './entrar/enviar';

export function SairDaConta(){
 const [erro,setErro]=useState('');
 return <button type="button" className="secondary" onClick={async()=>{
  try{await enviarConta({action:'sair'});
   // No ChatGPT Sites a identidade é da plataforma e só termina na saída dela.
   window.location.assign(window.location.hostname.endsWith('.chatgpt.site')?'/signout-with-chatgpt?return_to=/':'/');
  }catch(e){setErro((e as Error).message)}
 }}>{erro||'Sair da conta'}</button>;
}

export function TrocarSenha({email}:{email:string}){
 const [aviso,setAviso]=useState(''),[erro,setErro]=useState(''),[ocupado,setOcupado]=useState(false);
 return <form className="box" onSubmit={async e=>{
  e.preventDefault();const form=e.currentTarget,f=new FormData(form);setErro('');setAviso('');
  if(f.get('newPassword')!==f.get('confirm')){setErro('As novas senhas não coincidem.');return}
  setOcupado(true);
  try{await enviarConta({action:'trocarSenha',email,password:f.get('password'),newPassword:f.get('newPassword')});form.reset();setAviso('Senha alterada. Os outros aparelhos conectados precisam entrar de novo.')}
  catch(err){setErro((err as Error).message)}finally{setOcupado(false)}
 }}><h2>Trocar senha</h2>
  <div className="formgrid">
   <label>Senha atual<input name="password" type="password" autoComplete="current-password" required maxLength={128}/></label>
   <label>Nova senha<input name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128}/></label>
   <label>Repita a nova senha<input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={128}/></label>
  </div>
  {erro&&<div className="message error" role="alert">{erro}</div>}{aviso&&<div className="message" role="status">{aviso}</div>}
  <button className="primary" disabled={ocupado}>Trocar senha</button>
 </form>;
}

export function LinkDeSenha(){
 const [resultado,setResultado]=useState<{nome:string;telefone:string;link:string}|null>(null),[erro,setErro]=useState('');
 return <form className="box" onSubmit={async e=>{
  e.preventDefault();setErro('');setResultado(null);
  try{
   const r=await fetch('/api/dashboard',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'linkDeSenha',email:new FormData(e.currentTarget).get('email')})});
   const d=await r.json() as {error?:string;nome:string;telefone:string;link:string};if(!r.ok)throw Error(d.error);setResultado(d);
  }catch(err){setErro((err as Error).message)}
 }}><h2>Cliente esqueceu a senha</h2>
  <p className="hint">Antes de enviar o link, confirme que o pedido veio do telefone cadastrado na conta. O link vale por 1 hora e funciona uma vez.</p>
  <label>E-mail da conta<input name="email" type="email" required maxLength={254}/></label>{' '}
  <button className="primary">Criar link</button>
  {erro&&<div className="message error" role="alert">{erro}</div>}
  {resultado&&<div className="message" role="status"><p>{resultado.nome} · telefone cadastrado: {resultado.telefone}</p><p style={{overflowWrap:'anywhere'}}>{resultado.link}</p></div>}
 </form>;
}
