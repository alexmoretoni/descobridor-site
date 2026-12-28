import { env } from "cloudflare:workers";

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

/** O endereço provisório não pode competir com o domínio oficial nas buscas. */
export function paraNaoIndexar(host: string, response: Response): Response {
  if (!enderecoProvisorio(host)) return response;
  const copy = new Response(response.body, response);
  copy.headers.set("X-Robots-Tag", "noindex, nofollow");
  return copy;
}
