/* A consulta vem primeiro: quem ainda não tem conta cria uma (ou entra) depois de enviar o formulário. */
(()=>{
 const gate=document.getElementById('customer-registration'),form=document.getElementById('customer-registration-form');if(!gate||!form)return;
 const erro=document.getElementById('registration-error'),enviar=form.querySelector('button[type=submit]'),senha=form.elements.namedItem('password');
 let conta=null,modo='criar';
 const guardar=dados=>{conta=dados;contactDraft={name:dados.name||'',phone:dados.phone||'',email:dados.email||''}};
 const sessao=fetch('/api/customer-registration',{credentials:'same-origin',cache:'no-store'}).then(r=>r.json()).then(r=>{if(r.registered)guardar(r)}).catch(()=>{});
 function mudar(novo){
  modo=novo;erro.textContent='';const criando=modo==='criar';
  form.querySelectorAll('[data-so-criar]').forEach(el=>{el.hidden=!criando;el.querySelector('input').disabled=!criando});
  gate.querySelectorAll('[data-modo]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.modo===modo)));
  document.getElementById('registration-title').textContent=criando?'Crie sua conta para continuar':'Entre para continuar';
  document.getElementById('registration-password-label').textContent=criando?'Crie uma senha':'Senha';
  document.getElementById('registration-help').hidden=criando;
  senha.autocomplete=criando?'new-password':'current-password';senha.placeholder=criando?'No mínimo 8 caracteres':'';
  if(criando)senha.minLength=8;else senha.removeAttribute('minlength');
  enviar.textContent=criando?'Criar conta e continuar':'Entrar e continuar';
 }
 gate.querySelectorAll('[data-modo]').forEach(b=>b.addEventListener('click',()=>mudar(b.dataset.modo)));
 gate.querySelector('.registration-close').addEventListener('click',()=>gate.close());
 // Fechar sem conta devolve ao formulário o que a pessoa tinha digitado.
 gate.addEventListener('close',()=>{
  if(conta)return;
  const q=document.getElementById('query');document.getElementById('querytype').value=type;q.value=queryReference;q.dispatchEvent(new Event('input',{bubbles:true}));
  if(location.hash==='#identificacao')location.hash='inicio';
 });
 window.addEventListener('hashchange',()=>{if(gate.open&&location.hash!=='#identificacao')gate.close()});
 const seguir=renderIdentification;
 renderIdentification=async function(){
  if(!queryReady||conta)return seguir();
  await sessao;if(location.hash!=='#identificacao'||gate.open)return;
  if(conta)return seguir();
  document.getElementById('registration-query').textContent=queryMasked;
  document.getElementById('home').classList.remove('hidden');document.getElementById('other').classList.add('hidden');
  mudar(modo);gate.showModal();
 };
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(enviar.disabled)return;
  const dados=Object.fromEntries(new FormData(form)),rotulo=enviar.textContent;enviar.disabled=true;enviar.textContent='Aguarde…';erro.textContent='';
  try{
   const {derivarSenha}=await import('/derivar-senha.js');dados.password=await derivarSenha(dados.password,dados.email);
   const resposta=await fetch('/api/conta',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({...dados,action:modo,consent:dados.consent==='on'})}),resultado=await resposta.json();
   if(!resposta.ok)throw Error(resultado.error||'Não foi possível concluir. Tente novamente.');
   guardar(resultado);form.reset();
   if(gate.open){gate.close();seguir()}
  }catch(e){erro.textContent=e.message}
  enviar.disabled=false;enviar.textContent=rotulo;
 });
})();
