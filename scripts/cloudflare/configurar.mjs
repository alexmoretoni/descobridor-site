// Ajusta a configuração gerada pelo build para a conta Cloudflare de destino.
import { readFileSync, writeFileSync } from "node:fs";

const [databaseId] = process.argv.slice(2);
if (!/^[a-f0-9-]{36}$/.test(databaseId ?? "")) throw new Error("Identificador do banco D1 inválido.");

const arquivo = new URL("../../dist/server/wrangler.json", import.meta.url);
const config = JSON.parse(readFileSync(arquivo, "utf8"));
const banco = config.d1_databases?.find((item) => item.binding === "DB");
if (!banco) throw new Error("O build não contém o banco DB.");

config.name = "descobridor-site";
config.workers_dev = true;
config.vars = { ...config.vars, HOSPEDAGEM: "cloudflare" };
banco.database_name = "descobridor-site";
banco.database_id = databaseId;
banco.migrations_dir = "../../drizzle";
writeFileSync(arquivo, JSON.stringify(config, null, 2));
console.log("Configuração pronta para publicar.");
