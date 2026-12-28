// Gera o SQL com as páginas públicas e os dados de contato do site.
// INSERT OR IGNORE: nada que já exista no banco (inclusive edições do admin) é alterado.
import { readFileSync, writeFileSync } from "node:fs";

const [saida] = process.argv.slice(2);
if (!saida) throw new Error("Uso: node scripts/cloudflare/semente.mjs <arquivo.sql>");

const { settings, pages } = JSON.parse(
  readFileSync(new URL("../../content/publicacao/site-no-ar.json", import.meta.url), "utf8"),
);
const texto = (valor) => `'${String(valor).replaceAll("'", "''")}'`;
const linha = (id, valor, data) =>
  `INSERT OR IGNORE INTO site_settings (id, value, updated_at) VALUES (${texto(id)}, ${texto(JSON.stringify(valor))}, ${texto(data)});`;

const agora = new Date().toISOString();
writeFileSync(
  saida,
  [
    linha("general", settings, agora),
    ...pages.map((page) => linha(`page:${page.slug}`, page, page.updatedAt || agora)),
  ].join("\n") + "\n",
);
console.log(`${pages.length} páginas preparadas.`);
