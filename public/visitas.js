/* Contagem anônima de visitas. Envia só o endereço da página; nada do que é digitado nos formulários. */
(()=>{
 if(window.top!==window||!window.__PUBLIC_PAGE__||navigator.webdriver)return;
 const CHAVE='descobridor-visita',pagina=location.pathname.length>1?location.pathname.replace(/\/$/,''):'/';
 let id='',nova=false,parado=false,ultimo=Date.now();
 try{id=sessionStorage.getItem(CHAVE)||'';if(!id){nova=true;id=makeKey().replace(/-/g,'');sessionStorage.setItem(CHAVE,id)}}catch{return}
 const enviar=(tipo,keepalive)=>fetch('/api/visitas',{method:'POST',credentials:'same-origin',keepalive:!!keepalive,headers:{'Content-Type':'application/json'},body:JSON.stringify({id,pagina,tipo})}).then(r=>{if(r.status===205)parado=true}).catch(()=>{});
 enviar(nova?'visita':'pagina');
 for(const e of ['pointerdown','keydown','scroll'])addEventListener(e,()=>{ultimo=Date.now()},{passive:true});
 // Aba escondida ou sem uso por 10 minutos deixa de contar como online.
 setInterval(()=>{if(!parado&&!document.hidden&&Date.now()-ultimo<600000)enviar('sinal')},60000);
 addEventListener('pagehide',()=>{if(!parado)enviar('saida',true)});
 addEventListener('pageshow',e=>{if(e.persisted&&!parado)enviar('sinal')});
})();
