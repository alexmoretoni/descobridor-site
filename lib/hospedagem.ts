import { env } from "cloudflare:workers";
import { siteUrl } from "../app/seo";

/**
 * O login atual depende de cabeçalhos `oai-*` que só o ChatGPT Sites acrescenta e protege.
 * Em qualquer outra hospedagem eles são descartados. A publicação na Cloudflare grava
 * HOSPEDAGEM=cloudflare; *.workers.dev também conta, caso a variável falte.
 */
export function foraDoChatGPTSites(host: string | null): boolean {
  const hospedagem = (env as unknown as Record<string, string | undefined>).HOSPEDAGEM;
  return hospedagem === "cloudflare" || enderecoProvisorio(host);
}

function enderecoProvisorio(host: string | null): boolean {
  return /\.workers\.dev(?::\d+)?$/i.test(host ?? "");
}

export function semCabecalhosDeIdentidade(request: Request): Request {
  const headers = new Headers(request.headers);
  for (const name of [...headers.keys()]) if (name.toLowerCase().startsWith("oai-")) headers.delete(name);
  return new Request(request, { headers });
}

/** Só o domínio oficial aparece nas buscas; qualquer outro endereço seria conteúdo repetido. */
export function comCabecalhosDoSite(host: string, response: Response): Response {
  const copy = new Response(response.body, response);
  if (host !== new URL(siteUrl).host) copy.headers.set("X-Robots-Tag", "noindex, nofollow");
  // Permite conferir se a versão recém-publicada já está em uso.
  copy.headers.set("X-Versao", (env as unknown as Record<string, string | undefined>).VERSAO || "local");
  return copy;
}

/** Depois da troca de domínio, quem abre o endereço provisório vai para o oficial. */
export function enderecoOficial(url: URL, method: string): string | null {
  const dominio = (env as unknown as Record<string, string | undefined>).DOMINIO;
  if (!dominio || !enderecoProvisorio(url.host) || !["GET", "HEAD"].includes(method)) return null;
  return `https://${dominio}${url.pathname}${url.search}`;
}
