// Envia ao site os segredos que ele usa. A chave das sessões administrativas é criada uma vez e nunca aparece.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const wrangler = (args, input) =>
  execFileSync("pnpm", ["exec", "wrangler", ...args, "--name", "descobridor-site"], { input, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] });

const lista = wrangler(["secret", "list", "--format", "json"]);
const existentes = new Set(JSON.parse(lista.slice(lista.indexOf("["))).map((item) => item.name));
const segredos = {};
if (!existentes.has("ADMIN_SESSION_SECRET")) segredos.ADMIN_SESSION_SECRET = randomBytes(48).toString("base64url");
for (const nome of ["ADMIN_EMAIL", "ADMIN_CODIGO"]) {
  const valor = (process.env[nome] ?? "").trim();
  if (valor) segredos[nome] = valor;
  else if (!existentes.has(nome)) console.log(`::notice::${nome} não foi criado nos segredos do GitHub; o acesso de administrador continua fechado.`);
}
if (segredos.ADMIN_CODIGO && segredos.ADMIN_CODIGO.length < 20) throw new Error("ADMIN_CODIGO precisa ter pelo menos 20 caracteres.");
if (Object.keys(segredos).length) wrangler(["secret", "bulk"], JSON.stringify(segredos));
console.log(`Segredos enviados: ${Object.keys(segredos).join(", ") || "nenhum"}.`);
