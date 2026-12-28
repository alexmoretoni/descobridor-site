import {listPages,pageUrl} from '../pages';

const xml=(valor:string)=>valor.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'})[c]!);
export async function GET(){
 const artigos=(await listPages()).filter(p=>p.template==='article'&&p.status==='published'&&p.indexable)
  .sort((a,b)=>String(b.publishedAt||'').localeCompare(String(a.publishedAt||''))).slice(0,30);
 const itens=artigos.map(p=>{
  const endereco=xml(pageUrl(p.slug)),data=p.publishedAt?`<pubDate>${new Date(p.publishedAt).toUTCString()}</pubDate>`:'';
  return `<item><title>${xml(p.heroTitle.replace(/\n/g,' '))}</title><link>${endereco}</link><guid isPermaLink="true">${endereco}</guid><description>${xml(p.description)}</description>${data}</item>`;
 }).join('');
 return new Response(`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Guias do Descobridor</title><link>${xml(pageUrl('blog'))}</link><description>Artigos e guias do Descobridor.</description><language>pt-br</language><atom:link rel="self" href="${xml(pageUrl('rss.xml'))}" type="application/rss+xml"/>${itens}</channel></rss>`,{headers:{'Content-Type':'application/rss+xml; charset=utf-8','X-Content-Type-Options':'nosniff'}});
}
