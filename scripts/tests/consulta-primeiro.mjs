// A consulta vem antes do cadastro, e o site no ar não inventa resultado nem grava a navegação.
import {readFileSync,readdirSync} from 'node:fs';import assert from 'node:assert/strict';
const runtime=readdirSync('public').filter(f=>/^site-runtime\.[a-f0-9]{12}\.js$/.test(f));assert.equal(runtime.length,1);
// O minificador escreve os acentos como \\xE9; aqui eles voltam ao normal.
const js=readFileSync('public/'+runtime[0],'utf8').replace(/\\(?:x([0-9A-Fa-f]{2})|u([0-9A-Fa-f]{4}))/g,(_,a,b)=>String.fromCharCode(parseInt(a||b,16))),pagina=readFileSync('app/public-render.ts','utf8'),layout=readFileSync('app/layout.tsx','utf8');
assert.equal(js.match(/fict[ií]ci|demonstrativ|Dado bloqueado|smartlook/i)?.[0],undefined);
assert.doesNotMatch(layout+pagina,/smartlook/i);
assert.match(pagina,/<dialog id="customer-registration"/);assert.doesNotMatch(pagina,/registration-locked/);
for(const t of ['Confira seu pedido','A consulta ainda não foi feita'])assert.ok(js.includes(t),t);
console.log('PASS: consulta antes do cadastro, sem dados fictícios e sem gravação de navegação.');
