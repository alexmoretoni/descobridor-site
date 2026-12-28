/* Interações da nova versão: abas da consulta, sinais de golpe e formulários que abrem WhatsApp ou e-mail. */
(()=>{
 const abas=document.getElementById('nv-tabs'),tipo=document.getElementById('querytype');
 if(tipo){
  const pedido=new URLSearchParams(location.search).get('tipo');
  if(pedido&&[...tipo.options].some(o=>o.value===pedido)&&tipo.value!==pedido){tipo.value=pedido;tipo.dispatchEvent(new Event('change'))}
 }
 if(abas&&tipo){
  const marcar=()=>abas.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.tipo===tipo.value)));
  abas.hidden=false;tipo.classList.add('nv-sr');tipo.tabIndex=-1;tipo.setAttribute('aria-hidden','true');
  abas.addEventListener('click',ev=>{const b=ev.target.closest('button');if(!b)return;tipo.value=b.dataset.tipo;tipo.dispatchEvent(new Event('change'));document.getElementById('query').focus()});
  tipo.addEventListener('change',marcar);marcar();
 }
 const sinais=document.getElementById('nv-sinais'),veredito=document.getElementById('nv-veredito');
 if(sinais&&veredito)sinais.addEventListener('change',()=>{
  const n=[...sinais.querySelectorAll('input:checked')].reduce((a,i)=>a+Number(i.dataset.peso),0);
  const [titulo,texto]=n===0?['Nenhum sinal marcado','Mesmo assim, confira o nome que aparece na tela do Pix antes de confirmar.']:n<3?['Vá com calma','Peça documentos, confirme os dados por outro canal e só depois pague.']:['Não pague agora','Interrompa a conversa e confirme por um contato que você já conhecia. Se já pagou, conteste no aplicativo do seu banco imediatamente.'];
  veredito.children[0].textContent=titulo;veredito.children[1].textContent=texto;
 });
 document.querySelectorAll('.nv-form').forEach(f=>f.addEventListener('submit',ev=>{
  ev.preventDefault();
  const linhas=[...f.querySelectorAll('[data-rotulo]')].map(c=>c.dataset.rotulo+': '+c.value.trim());
  const texto=f.dataset.assunto+'\n\n'+linhas.join('\n');
  if(ev.submitter?.value==='whatsapp'&&f.dataset.whatsapp)window.open('https://wa.me/'+f.dataset.whatsapp+'?text='+encodeURIComponent(texto),'_blank','noopener');
  else location.href='mailto:'+f.dataset.email+'?subject='+encodeURIComponent(f.dataset.assunto)+'&body='+encodeURIComponent(linhas.join('\n'));
 }));
})();
