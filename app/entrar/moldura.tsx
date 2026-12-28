/* Carregamento completo de propósito: as páginas públicas iniciam os próprios scripts ao abrir. */
/* eslint-disable @next/next/no-html-link-for-pages */
import type {ReactNode} from 'react';

const estilo=`.conta{min-height:100vh;display:grid;align-content:center;background:#ffc832;color:#0b2b33;font:17px/1.55 Figtree,sans-serif;padding:32px 16px}
.conta>div{width:100%;max-width:460px;margin:auto}.conta .conta-marca{display:inline-flex;align-items:center;gap:10px;margin-bottom:20px;font:800 24px Gabarito,sans-serif;color:#0b2b33;text-decoration:none}
.conta section{background:#fff;border-radius:18px;padding:26px 24px}.conta h1{font:800 32px/1.1 Gabarito,sans-serif;letter-spacing:-.01em;margin:0 0 18px;text-wrap:balance}
.conta p{margin:0 0 14px}.conta form{display:grid;gap:14px}.conta label{font-size:16px;font-weight:600}
.conta input:not([type=checkbox]){display:block;box-sizing:border-box;width:100%;min-height:50px;margin-top:6px;padding:10px 14px;border:2px solid #cfdcdd;border-radius:10px;background:#fff;color:#0b2b33;font:500 17px Figtree,sans-serif}
.conta a{color:#0b4f5c}.conta-aceite{display:flex;gap:12px;align-items:flex-start;font-weight:400!important;font-size:15px!important}.conta-aceite input{flex:none;width:22px;height:22px;margin:0;accent-color:#cf3a17}
.conta-abas{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:20px}.conta-abas button{min-height:46px;border:2px solid #cfdcdd;border-radius:10px;background:#fff;color:#0b2b33;font:600 16px Figtree,sans-serif;cursor:pointer}.conta-abas button[aria-pressed=true]{background:#0b4f5c;border-color:#0b4f5c;color:#fff}
.conta-enviar{min-height:50px;width:100%;border:0;border-radius:12px;background:#cf3a17;color:#fff;font:700 17px Figtree,sans-serif;cursor:pointer}.conta a.conta-botao{display:flex;align-items:center;justify-content:center;color:#fff;text-decoration:none}.conta-enviar:disabled{opacity:.6;cursor:wait}
.conta-erro{margin:0!important;color:#b2300f;font-weight:600}.conta-erro:empty{display:none}.conta-ajuda{margin:18px 0 0!important}
.conta :is(a,button,input):focus-visible{outline:3px solid #cf3a17;outline-offset:3px}`;

export default function Moldura({titulo,children}:{titulo:string;children:ReactNode}){
 return <main className="conta"><link rel="stylesheet" href="/nova-versao.css"/><style dangerouslySetInnerHTML={{__html:estilo}}/>
  <div><a className="conta-marca" href="/"><svg width="34" height="34" viewBox="0 0 40 40" aria-hidden="true"><path d="M4 3h15a17 17 0 0 1 0 34H4z" fill="#cf3a17"/><path d="M28.5 9.5 21 23.5 14.5 17z" fill="#fff"/><path d="M9.5 30.5 14.5 17l6.500 6.500z" fill="#ffc832"/></svg>Descobridor</a>
   <section><h1>{titulo}</h1>{children}</section></div></main>;
}
