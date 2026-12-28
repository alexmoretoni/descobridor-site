// Envia ao site os segredos que ele usa. A chave das sessões administrativas é criada uma vez e nunca aparece.
import { execFileSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { tipoDaCredencial } from "./mercado-pago.mjs";

const wrangler = (args, input) =>
  execFileSync("pnpm", ["exec", "wrangler", ...args, "--name", "descobridor-site"], { input, encoding: "utf8", stdio: ["pipe", "pipe", "inherit"] });

const lista = wrangler(["secret", "list", "--format", "json"]);
const existentes = new Set(JSON.parse(lista.slice(lista.indexOf("["))).map((item) => item.name));
const segredos = {};
if (!existentes.has("ADMIN_SESSION_SECRET")) segredos.ADMIN_SESSION_SECRET = randomBytes(48).toString("base64url");
for (const nome of ["ADMIN_EMAIL", "ADMIN_CODIGO", "MERCADO_PAGO_ACCESS_TOKEN", "MERCADO_PAGO_WEBHOOK_SECRET"]) {
  const valor = (process.env[nome] ?? "").trim();
  if (valor) segredos[nome] = valor;
  else if (!existentes.has(nome)) console.log(`::notice::${nome} não foi criado nos segredos do GitHub; o recurso que depende dele continua fechado.`);
}
if (segredos.ADMIN_CODIGO && segredos.ADMIN_CODIGO.length < 20) throw new Error("ADMIN_CODIGO precisa ter pelo menos 20 caracteres.");
if (/[\s"'“”‘’=]|^ADMIN/i.test(segredos.ADMIN_CODIGO ?? "")) console.log("::warning::ADMIN_CODIGO tem espaço, aspas, sinal de igual ou o próprio nome dentro do valor. Confira se foi salvo só o código.");
// O site só cria cobranças quando este valor diz com certeza de que tipo é a credencial.
if (segredos.MERCADO_PAGO_ACCESS_TOKEN) segredos.MERCADO_PAGO_MODO = await tipoDaCredencial(segredos.MERCADO_PAGO_ACCESS_TOKEN).catch(() => "invalido");
if (Object.keys(segredos).length) wrangler(["secret", "bulk"], JSON.stringify(segredos));
const formatoDoEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
if (segredos.ADMIN_EMAIL && !formatoDoEmail.test(segredos.ADMIN_EMAIL)) console.log("::warning::ADMIN_EMAIL não tem o formato esperado.");
console.log(`Segredos enviados: ${Object.keys(segredos).join(", ") || "nenhum"}.`);

const resultado = execFileSync("pnpm", ["exec", "wrangler", "d1", "execute", "DB", "--remote", "--yes", "--json", "--config", "dist/server/wrangler.json", "--command", "SELECT count(*) AS n FROM accounts WHERE admin = 1"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
console.log(`Acesso de administrador ativado: ${/"n":\s*0\b/.test(resultado) ? "ainda não" : "sim"}.`);
