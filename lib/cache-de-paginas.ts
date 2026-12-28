import { env } from "cloudflare:workers";

const SEGUNDOS = 60;
/** Áreas que dependem de quem está acessando, ou que não são páginas. */
const PRIVADO = /^\/(?:api|admin|cliente|entrar|nova-senha|pagamento|analytics|custom-scripts|mcp|_next|_vinext)(?:\/|$)/;

function podeGuardar(request: Request, url: URL): boolean {
  return request.method === "GET" && !url.search && !request.headers.has("rsc") && !PRIVADO.test(url.pathname);
}

/**
 * Reaproveita por um minuto as páginas públicas já montadas, iguais para todos os visitantes.
 * Sem isso, visitas seguidas passam do processamento permitido no plano gratuito.
 */
export async function comCacheDePaginas(request: Request, ctx: Pick<ExecutionContext, "waitUntil">, montar: () => Promise<Response>): Promise<Response> {
  const url = new URL(request.url);
  if (!podeGuardar(request, url)) return montar();
  // A versão entra na chave porque cada publicação troca os nomes dos arquivos de estilo e script.
  const chave = `${url.href}?versao=${(env as unknown as Record<string, string | undefined>).VERSAO || "local"}`;
  const cache = (caches as unknown as { default: Cache }).default;
  const guardada = await cache.match(chave);
  if (guardada) {
    const resposta = new Response(guardada.body, guardada);
    resposta.headers.set("Cache-Control", "no-cache");
    return resposta;
  }
  const resposta = await montar();
  if (resposta.status === 200 && resposta.headers.get("Content-Type")?.startsWith("text/html") && !resposta.headers.has("Set-Cookie")) {
    const copia = new Response(resposta.clone().body, resposta);
    copia.headers.set("Cache-Control", `public, max-age=${SEGUNDOS}`);
    copia.headers.delete("Vary");
    ctx.waitUntil(cache.put(chave, copia));
  }
  return resposta;
}
