import handler from "vinext/server/fetch-handler";
import { runWithConnectorBinding } from "../lib/connector-context";
import { semCabecalhosDeIdentidade, comCabecalhosDoSite, foraDoChatGPTSites, enderecoOficial } from "../lib/hospedagem";
import { comCacheDePaginas } from "../lib/cache-de-paginas";
import type { ConnectorBinding } from "../lib/connector-contract.mjs";

const worker = {
  async fetch(request: Request, env: Cloudflare.Env, ctx: ExecutionContext<{ CONNECTORS?: ConnectorBinding }>) {
    let binding = ctx.props?.CONNECTORS;
    // Local preview emulates the same request-scoped capability. This branch and
    // the auxiliary service binding are absent from production builds.
    if (import.meta.env.DEV && !binding && env.CONNECTORS) {
      const preview = env.CONNECTORS;
      const expiresAt = Date.now() + 60_000;
      binding = {
        async getContext() {
          if (Date.now() >= expiresAt) return { status: "request_context_expired" };
          return preview.getContext?.() ?? { status: "binding_unavailable" };
        },
        async invoke(connectorId, actionName, args) {
          if (Date.now() >= expiresAt) {
            return { status: "request_context_expired", message: "This request has expired. Please try again." };
          }
          return preview.invoke(connectorId, actionName, args);
        },
      };
    }
    const url = new URL(request.url);
    if (!foraDoChatGPTSites(url.host)) {
      return runWithConnectorBinding(binding, () => handler.fetch(request, env, ctx));
    }
    if (url.hostname.startsWith("www.")) {
      url.hostname = url.hostname.slice(4);
      url.protocol = "https:";
      return Response.redirect(url.href, 301);
    }
    const oficial = enderecoOficial(url, request.method);
    if (oficial) return Response.redirect(oficial, 302);
    // O login da OpenAI não existe nesta hospedagem.
    if (/^\/(signin-with-chatgpt|signout-with-chatgpt|callback)\/?$/.test(url.pathname)) {
      return Response.redirect(new URL("/entrar", url).href, 302);
    }
    const response = await comCacheDePaginas(request, ctx, () =>
      runWithConnectorBinding(binding, async () => handler.fetch(semCabecalhosDeIdentidade(request), env, ctx)),
    );
    return comCabecalhosDoSite(url.host, response);
  },
};

export default worker;
