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

// Correções nos textos já publicados. Só o trecho exato muda; edições do admin ficam como estão.
const passo = (title, description) => JSON.stringify({ title, description });
const referencia = passo("Informe a referência", "Escolha o tipo de consulta e use dados próprios ou autorizados.");
const trocas = [
  [
    `${passo("Acesse sua conta", "Crie uma conta ou entre para iniciar uma solicitação.")},${referencia}`,
    `${referencia},${passo("Entre ou crie sua conta", "Isso só é pedido depois da consulta. O que você digitou fica guardado.")}`,
  ],
  ['"ctaTitle":"Acesse sua conta para começar"', '"ctaTitle":"Comece pela sua consulta"'],
  ["Acesse sua conta e digite a placa do veículo.", "Digite a placa do veículo. A conta só é pedida depois."],
  // O trecho antigo termina a lista de parágrafos; depois da troca ele não é mais encontrado.
  [
    'para você retomar o checkout."]',
    'para você retomar o checkout.","Quando você paga por Pix, o Mercado Pago recebe seu e-mail, o valor e o número do pedido para processar o pagamento."]',
  ],
  [
    'em Preferências de análise no rodapé."]',
    'em Preferências de análise no rodapé.","Contamos as visitas de forma anônima. Um código aleatório, guardado só na aba aberta, indica quantas pessoas estão no site e quais páginas foram vistas. Não gravamos o endereço IP nem o que é digitado nos formulários. O código não é ligado ao seu cadastro e é apagado depois que a visita termina."]',
  ],
];
const correcoes = trocas.map(
  ([de, para]) =>
    `UPDATE site_settings SET value = replace(value, ${texto(de)}, ${texto(para)}) WHERE id LIKE 'page:%' AND instr(value, ${texto(de)}) > 0;`,
);

const agora = new Date().toISOString();
writeFileSync(
  saida,
  [
    linha("general", settings, agora),
    ...pages.map((page) => linha(`page:${page.slug}`, page, page.updatedAt || agora)),
    ...correcoes,
  ].join("\n") + "\n",
);
console.log(`${pages.length} páginas preparadas.`);
