// Mostra a situação do domínio na conta e, quando DOMINIO está preenchido, liga o domínio ao site.
// Não usa as rotas do wrangler: fora de um terminal, ele substitui registros DNS existentes sem perguntar.
import { appendFileSync } from "node:fs";
import { Resolver, resolveNs, resolveMx, resolve4, resolveCname } from "node:dns/promises";

const dominio = process.argv[2];
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: conta, DOMINIO, SUBSTITUIR_DNS } = process.env;
if (DOMINIO && DOMINIO !== dominio) throw new Error(`DOMINIO precisa ser ${dominio} ou ficar vazio.`);

async function api(caminho, opcoes = {}) {
  const resposta = await fetch(`https://api.cloudflare.com/client/v4/${caminho}`, {
    ...opcoes,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const corpo = await resposta.json();
  if (!corpo.success) throw new Error(corpo.errors?.map((e) => `${e.code} ${e.message}`).join("; ") || `HTTP ${resposta.status}`);
  return corpo.result;
}
const consultar = async (nome, busca) => {
  try {
    console.log(`${nome}: ${JSON.stringify(await busca())}`);
  } catch (erro) {
    console.log(`${nome}: ${erro.code ?? erro.message}`);
  }
};

await consultar("NS", () => resolveNs(dominio));
await consultar("A", () => resolve4(dominio));
// Responde a própria Cloudflare, sem a memória de servidores que ainda guardam o endereço antigo.
let direto = [];
await consultar("A direto na Cloudflare", async () => {
  const servidor = new Resolver();
  servidor.setServers(await resolve4("ara.ns.cloudflare.com"));
  direto = await servidor.resolve4(dominio);
  return direto;
});
if (direto[0] && process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, `IP_DIRETO=${direto[0]}\n`);
await consultar("CNAME www", () => resolveCname(`www.${dominio}`));
await consultar("MX", () => resolveMx(dominio));
await consultar("Zona na conta", async () =>
  (await api(`zones?name=${dominio}`)).map(({ status, name_servers }) => ({ status, name_servers })),
);
for (const endereco of [`https://${dominio}/`, `https://www.${dominio}/`]) {
  await consultar(endereco, async () => {
    const r = await fetch(endereco, { redirect: "manual" });
    return { status: r.status, versao: r.headers.get("x-versao"), location: r.headers.get("location"), titulo: (await r.text()).match(/<title>([^<]*)/)?.[1] };
  });
}
await consultar("Domínios do site", async () =>
  (await api(`accounts/${conta}/workers/domains?service=descobridor-site`)).map(({ hostname }) => hostname),
);
await consultar("Registros da zona", async () => {
  const [zona] = await api(`zones?name=${dominio}`);
  const registros = await api(`zones/${zona.id}/dns_records?per_page=100`);
  return registros.map(({ type, name, proxied, content }) => [type, name, proxied, ["A", "AAAA", "CNAME"].includes(type) ? content : "…"].join(" "));
});

if (!DOMINIO) {
  console.log("DOMINIO está vazio: nada foi alterado.");
  process.exit(0);
}

const base = `accounts/${conta}/workers/scripts/descobridor-site/domains`;
const origins = [dominio, `www.${dominio}`].map((hostname) => ({ hostname, zone_name: dominio }));
const { conflicting = [], updated = [] } = await api(`${base}/changeset?replace_state=true`, { method: "POST", body: JSON.stringify(origins) });
const emUso = updated.filter((item) => item.modified);
if ((conflicting.length || emUso.length) && SUBSTITUIR_DNS !== "sim") {
  console.log(`::error::Já existem registros para ${[...conflicting, ...emUso].map((item) => item.hostname).join(", ")}. Nada foi alterado; use SUBSTITUIR_DNS com autorização.`);
  process.exit(1);
}
const substituir = SUBSTITUIR_DNS === "sim";
await api(`${base}/records`, {
  method: "PUT",
  body: JSON.stringify({ override_scope: true, override_existing_origin: substituir, override_existing_dns_record: substituir, origins }),
});
console.log(`Domínio ligado: ${origins.map((item) => item.hostname).join(", ")}.`);
