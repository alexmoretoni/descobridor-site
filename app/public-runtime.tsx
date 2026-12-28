'use client';
import {useEffect} from 'react';
// The retained public UI owns its DOM after React has hydrated the SSR shell.
export default function PublicRuntime({src}:{src:string}){
 useEffect(()=>{
  if(document.getElementById('public-runtime-script'))return;
  const script=document.createElement('script');script.id='public-runtime-script';script.src=src;script.async=true;
  // Preparar o formulário limpa o campo; o que já tinha sido digitado volta em seguida.
  const campo=()=>document.querySelector<HTMLInputElement>('#query');let digitado=campo()?.value||'';
  const anotar=()=>{digitado=campo()?.value||digitado};campo()?.addEventListener('input',anotar);
  script.onload=()=>{const q=campo();q?.removeEventListener('input',anotar);if(q&&digitado&&!q.value){q.value=digitado;q.dispatchEvent(new Event('input',{bubbles:true}));}document.querySelectorAll<HTMLButtonElement>('[data-runtime-pending]').forEach(button=>{button.disabled=false;button.removeAttribute('data-runtime-pending');});};
  script.onerror=()=>{const hint=document.querySelector('#searchform small');if(hint)hint.textContent='Não foi possível carregar o formulário. Recarregue a página para tentar novamente.';};
  document.body.appendChild(script);
 },[src]);
 return <span hidden data-public-runtime={src}/>;
}
