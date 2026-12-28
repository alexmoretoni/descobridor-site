/* Resumo do pedido e checkout. Nada aqui representa registro encontrado: a consulta só é feita no atendimento. */
(()=>{
 const F=window.LiveFormat,q=document.getElementById('query'),form=document.getElementById('searchform');if(!q||!form)return;
 const e=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const formatMoney=cents=>new Intl.NumberFormat('pt-BR',{style:'currency',currency:'BRL'}).format(cents/100);
 const money=()=>quote?formatMoney(quote.amountCents):'Calculando…';
 const initialProductId=new URLSearchParams(location.search).get('oferta')||'';
 let quote=null,selectedProductId=initialProductId,quoteRequest=0;
 let validationTimer;
 function check(){const t=document.getElementById('querytype').value,v=q.value;return t==='CPF'?F.validCPF(v):t==='Telefone'?F.validPhone(v):t==='Nome'?v.trim().length>=5&&v.trim().includes(' '):t==='Veículo'?/^[A-Z]{3}(?:\d{4}|\d[A-Z]\d{2})$/.test(v.replace(/[^a-z0-9]/gi,'').toUpperCase()):t==='CEP'?F.digits(v).length===8:/^[A-Z0-9]{12}\d{2}$/.test(v.replace(/[^a-z0-9]/gi,'').toUpperCase());}
 function validation(){clearTimeout(validationTimer);const badge=document.getElementById('queryvalid'),value=q.value,valid=check();form.classList.remove('ready','live-invalid');badge.hidden=!value;badge.classList.toggle('is-checking',!!value);badge.textContent='Verificando formato…';badge.title='Validação local de formato; não confirma titularidade nem situação cadastral.';q.removeAttribute('aria-invalid');
  if(!value)return;
  validationTimer=setTimeout(()=>{if(value!==q.value)return;badge.classList.remove('is-checking');badge.textContent=valid?'✓ Formato verificado':'Confira o formato';form.classList.toggle('ready',valid);form.classList.toggle('live-invalid',!valid);q.setAttribute('aria-invalid',String(!valid));},450);
 }
 updateQueryAppearance=validation;
 q.addEventListener('input',event=>{event.stopImmediatePropagation();q.setCustomValidity('');const t=document.getElementById('querytype').value,raw=q.value,pos=q.selectionStart??raw.length,before=F.digits(raw.slice(0,pos)).length;if(t==='CPF'||t==='Telefone'){q.value=t==='CPF'?F.cpf(raw):F.phone(raw);let cursor=0,count=0;while(cursor<q.value.length&&count<before){if(/\d/.test(q.value[cursor]))count++;cursor++;}q.setSelectionRange(cursor,cursor);}validation();},true);
 document.getElementById('querytype').addEventListener('change',()=>{q.maxLength=100;q.inputMode=['Nome','Veículo','CNPJ'].includes(document.getElementById('querytype').value)?'text':'tel';validation();});
 form.addEventListener('submit',event=>{if(document.getElementById('querytype').value==='Telefone'&&!F.validPhone(q.value)){event.preventDefault();event.stopImmediatePropagation();q.setCustomValidity('Informe um telefone válido com DDD.');q.reportValidity();}},true);
 function closeCheckout(){document.getElementById('live-checkout')?.close();}
 function cleanup(){document.body.classList.remove('live-report-open');closeCheckout();}
 window.addEventListener('hashchange',()=>{if(!['#checkout','#identificacao'].includes(location.hash))cleanup();});
 renderIdentification=function(){
  if(!queryReady){location.hash='inicio';return;}
  document.getElementById('birthdialog')?.remove();
  identifiedContact={name:'',phone:contactDraft.phone,email:'',consent:false,deliveryFlow:'whatsapp'};quote=null;selectedProductId=initialProductId;quoteRequest++;
  // Troca o endereço em vez de empilhar: "voltar" leva ao formulário, sem reabrir o pedido.
  location.replace('#checkout');
 };
 // O que o atendimento verifica em cada tipo de consulta.
 const itensPorTipo={
  CPF:['Nome completo','Situação cadastral','Data de nascimento','Endereços','Telefones','E-mails','Familiares','Empresas e empregos'],
  Telefone:['Titularidade autorizada','Contatos autorizados','Fontes públicas','Situação cadastral'],
  CNPJ:['Razão social','Situação cadastral','Endereço cadastral','Quadro societário'],
  CEP:['Localidade','Logradouro','Informações disponíveis'],
  'Veículo':['Identificação do veículo','Situação cadastral','Informações do veículo','Histórico disponível']
 };
 itensPorTipo.Nome=itensPorTipo.CPF;
 renderCheckout=function(){
  if(!identifiedContact){renderIdentification();return;}
  document.body.classList.add('live-report-open');document.getElementById('home').classList.add('hidden');const other=document.getElementById('other');other.className='page live-report';
  const rotulo=type==='Nome'?'Nome completo':type==='Veículo'?'Placa':type,proprios=window.cmsPage?.checkoutItems,itens=Array.isArray(proprios)&&proprios.length?proprios:itensPorTipo[type]||itensPorTipo.CPF;
  other.innerHTML=`<div class="live-container pedido"><a class="live-back" href="#inicio">← Nova consulta</a><header class="live-title"><h1>Confira seu pedido</h1></header><div class="pedido-colunas"><section class="live-card pedido-resumo" aria-labelledby="pedido-itens"><p class="pedido-referencia"><small>${e(rotulo)}</small><strong>${e(queryReference)}</strong></p><h2 id="pedido-itens">O que o relatório pode incluir</h2><ul>${itens.map(item=>'<li>'+e(item)+'</li>').join('')}</ul><p class="pedido-aviso" data-aviso>A consulta ainda não foi feita. Nossa equipe confirma quais informações estão disponíveis antes da contratação.</p></section><aside class="live-card pedido-oferta"><h2>Solicite seu relatório</h2><div id="live-offer-options"></div><p id="live-quote-error" class="live-quote-error" role="alert"></p><div class="live-offer-price"><span data-live-product-name>Valor do relatório</span><strong data-live-price>${money()}</strong></div><button class="live-primary" type="button" data-live-checkout>Gerar pedido agora</button><small data-forma>Nenhuma cobrança automática. Atendimento pelo WhatsApp.</small></aside></div></div>`;
  other.querySelector('[data-live-checkout]').addEventListener('click',openCheckout);window.scrollTo({top:0,behavior:'instant'});refreshQuote();
 };
 async function refreshQuote(productId=selectedProductId){
  const request=++quoteRequest;quote=null;
  document.querySelectorAll('[data-live-price]').forEach(n=>n.textContent='Calculando…');
  document.querySelectorAll('.live-primary[data-live-checkout]').forEach(b=>b.disabled=true);
  try{
   const params=new URLSearchParams({type,pageSlug:window.cmsPage?.slug||''});if(productId)params.set('productId',productId);
   const response=await fetch('/api/quote?'+params),data=await response.json();if(request!==quoteRequest)return false;
   if(!response.ok)throw Error(data.error||'Não foi possível carregar o preço.');quote=data;selectedProductId=data.productId||'';
   document.querySelectorAll('[data-live-price]').forEach(n=>n.textContent=money());document.querySelectorAll('[data-live-product-name]').forEach(n=>n.textContent=data.name);
   document.querySelectorAll('.live-primary[data-live-checkout]').forEach(b=>b.disabled=false);
   if(data.pix?.pagarAntes){const aviso=document.querySelector('[data-aviso]'),forma=document.querySelector('[data-forma]');if(aviso)aviso.textContent='A consulta ainda não foi feita. '+data.pix.entrega;if(forma)forma.textContent=(data.pix.teste?'Teste de administrador: ':'')+'Pagamento por Pix na próxima tela.';}
   const error=document.getElementById('live-quote-error');if(error)error.textContent='';
   const options=document.getElementById('live-offer-options');if(options){options.innerHTML=offerSelect('live-product');options.querySelector('select')?.addEventListener('change',event=>{reportOrderKey=null;refreshQuote(event.target.value);});}
   return true;
  }catch(err){if(request!==quoteRequest)return false;const box=document.getElementById('live-quote-error');if(box){box.textContent=err.message+' ';const retry=document.createElement('button');retry.type='button';retry.textContent='Tentar novamente';retry.onclick=()=>refreshQuote();box.append(retry);}return false;}
 }
 function offerSelect(id){return !quote.pinned&&quote.offers.length?'<label for="'+id+'">Escolha sua oferta<select id="'+id+'"><option value="">Relatório avulso · '+formatMoney(quote.baseAmountCents)+'</option>'+quote.offers.map(p=>'<option value="'+e(p.id)+'" '+(p.id===quote.productId?'selected':'')+'>'+e(p.name)+' · '+formatMoney(p.priceCents)+'</option>').join('')+'</select></label>':'<p class="live-selected-offer">'+e(quote.name)+'</p>';}
 async function openCheckout(){
  if(!await refreshQuote())return;
  if(!identifiedContact)return;document.getElementById('live-checkout')?.remove();const dialog=document.createElement('dialog');dialog.id='live-checkout';dialog.className='live-checkout';dialog.setAttribute('aria-labelledby','live-checkout-title');
  dialog.innerHTML=`<div class="live-sheet-handle" aria-hidden="true"></div><button class="live-close" type="button" aria-label="Fechar checkout">×</button><h2 id="live-checkout-title">Como vamos entregar seu pedido?</h2><p>Informe seu telefone com WhatsApp para continuar o atendimento.</p><form id="live-order-form"><div class="live-delivery-row"><label for="live-phone">Seu WhatsApp com DDD<input id="live-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" maxlength="22" placeholder="(11) 99999-9999" required></label><label for="live-reference">${e(type)} consultado<input id="live-reference" type="text" value="${e(queryReference)}" readonly aria-readonly="true"></label></div><p class="live-phone-status" id="live-phone-status" role="status">Digite seu número com DDD.</p><div class="live-total"><span data-live-product-name>${e(quote.name)}</span><strong data-live-price>${money()}</strong></div><p class="live-sheet-note">Ao gerar o pedido, você autoriza o registro deste telefone e o contato sobre a solicitação de dados próprios ou autorizados. <a href="/privacidade">Privacidade</a>.</p><button id="requestreport" class="live-primary" type="submit" disabled>Gerar pedido agora <span aria-hidden="true">→</span></button><p id="ordererror" class="error" role="alert"></p><div id="ordersuccess" class="hidden" role="status"></div></form><p class="live-sheet-note">${quote.pix?.pagarAntes?'Seu pedido é salvo antes de abrir o pagamento por Pix.':'Seu pedido é salvo antes de abrir o WhatsApp.'} A validação confere o formato do telefone, sem confirmar uma conta WhatsApp ativa.</p>`;

  document.body.append(dialog);dialog.querySelector('.live-close').onclick=()=>dialog.close();dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>document.body.classList.remove('live-checkout-open'),{once:true});document.body.classList.add('live-checkout-open');
  const f=dialog.querySelector('form'),phone=f.elements.phone,button=f.querySelector('button[type=submit]'),status=dialog.querySelector('#live-phone-status');
  phone.value=F.phone(identifiedContact.phone||'');
  function updatePhone(){phone.setCustomValidity('');const valid=F.validPhone(phone.value);button.disabled=!valid||!quote;status.textContent=valid?'✓ Formato verificado. Pronto para gerar seu pedido.':'Digite seu número com DDD.';status.classList.toggle('is-valid',valid);}
  phone.addEventListener('input',()=>{phone.value=F.phone(phone.value);identifiedContact.phone=F.phoneDigits(phone.value);updatePhone();});
  f.addEventListener('submit',event=>{event.preventDefault();if(!quote||!f.reportValidity()||!F.validPhone(phone.value))return;identifiedContact={name:'',email:'',phone:F.phoneDigits(phone.value),consent:true,deliveryFlow:'whatsapp',productId:quote.productId||undefined,quoteKey:quote.quoteKey};saveOrder();});
  const productPicker=document.createElement('div');productPicker.className='live-sheet-product';productPicker.innerHTML=offerSelect('live-sheet-offer');f.querySelector('.live-total').before(productPicker);
  productPicker.querySelector('select')?.addEventListener('change',async event=>{const select=event.target;select.disabled=true;button.disabled=true;reportOrderKey=null;const ok=await refreshQuote(select.value);select.disabled=false;if(ok)updatePhone();else{dialog.querySelector('#ordererror').textContent='Não foi possível atualizar a oferta. Feche e abra o checkout para tentar novamente.';}});
  updatePhone();dialog.showModal();dialog.querySelector('.live-close').focus({preventScroll:true});

 }
 function refreshFormPrice(){const display=document.querySelector('.cmsprice strong');if(!display)return;const params=new URLSearchParams({type:document.getElementById('querytype').value,pageSlug:window.cmsPage?.slug||''});if(initialProductId)params.set('productId',initialProductId);const selectedType=params.get('type');fetch('/api/quote?'+params).then(async response=>{const data=await response.json();if(selectedType!==document.getElementById('querytype').value)return;display.textContent=response.ok?formatMoney(data.amountCents):'Oferta indisponível';}).catch(()=>{display.textContent='Confira no checkout';});}
 const requestedType=new URLSearchParams(location.search).get('tipo'),selector=document.getElementById('querytype');if(initialProductId&&['CPF','CNPJ','Nome','Telefone','CEP','Veículo'].includes(requestedType)){if(![...selector.options].some(o=>o.value===requestedType))selector.add(new Option(requestedType,requestedType));selector.value=requestedType;selector.dispatchEvent(new Event('change'));}
 selector.addEventListener('change',refreshFormPrice);refreshFormPrice();validation();
})();
