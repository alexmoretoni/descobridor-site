'use client';
import {useState} from 'react';
import {enviarConta} from '../entrar/enviar';
export default function NovaSenha(){
 const [erro,setErro]=useState(''),[ocupado,setOcupado]=useState(false);
 return <form onSubmit={async e=>{
  e.preventDefault();const f=new FormData(e.currentTarget);setErro('');
  if(f.get('newPassword')!==f.get('confirm')){setErro('As senhas não coincidem.');return}
  setOcupado(true);
  // O código fica depois do # e, por isso, não aparece nos registros do servidor.
  const [token,email='']=window.location.hash.slice(1).split('&');
  try{await enviarConta({action:'usarLink',token,email:decodeURIComponent(email),newPassword:f.get('newPassword')});window.location.assign('/cliente')}
  catch(err){setErro((err as Error).message);setOcupado(false)}
 }}>
  <label>Nova senha<input name="newPassword" type="password" autoComplete="new-password" required minLength={8} maxLength={128} placeholder="No mínimo 8 caracteres"/></label>
  <label>Repita a nova senha<input name="confirm" type="password" autoComplete="new-password" required minLength={8} maxLength={128}/></label>
  <p role="alert" className="conta-erro">{erro}</p>
  <button className="conta-enviar" disabled={ocupado}>{ocupado?'Aguarde…':'Salvar e entrar'}</button>
 </form>;
}
