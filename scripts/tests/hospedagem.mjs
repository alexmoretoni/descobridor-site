import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
const auth=readFileSync('app/chatgpt-auth.ts','utf8'),worker=readFileSync('worker/index.ts','utf8'),host=readFileSync('lib/hospedagem.ts','utf8');
// Os cabeçalhos oai-* só valem dentro do ChatGPT Sites.
const guarda=auth.indexOf('foraDoChatGPTSites(requestHeaders.get("host"))) return null');
assert(guarda>0&&guarda<auth.indexOf('requestHeaders.get(USER_ID_HEADER)'),'identidade lida antes da proteção');
assert(worker.includes('handler.fetch(semCabecalhosDeIdentidade(request)'));
assert(host.includes('startsWith("oai-")')&&host.includes('hospedagem === "cloudflare"'));
assert(readFileSync('scripts/cloudflare/configurar.mjs','utf8').includes('HOSPEDAGEM: "cloudflare"'));
const {settings,pages}=JSON.parse(readFileSync('content/publicacao/site-no-ar.json','utf8'));
assert(readFileSync('app/settings.ts','utf8').includes(settings.brandRevision),'brandRevision diferente apagaria os contatos');
assert.equal(settings.ga4Id+settings.gtmId+settings.metaPixelId,'');
for(const page of pages){assert.equal(page.status,'published');for(const [,src] of JSON.stringify(page).matchAll(/"(\/images\/[^"\\]+)"/g))assert(existsSync('public'+src),page.slug+' '+src);}
assert(!JSON.stringify(pages.find(p=>p.slug==='privacidade')).includes('Mercado Pago'));
console.log('PASS hospedagem');
