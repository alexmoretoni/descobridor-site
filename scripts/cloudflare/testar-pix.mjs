// Cria um Pix de teste no Mercado Pago e acompanha a aprovação. Com credencial de produção, não faz nada.
import { randomUUID } from "node:crypto";
import { tipoDaCredencial } from "./mercado-pago.mjs";

const token = (process.env.MERCADO_PAGO_ACCESS_TOKEN ?? "").trim();
if (!token || (await tipoDaCredencial(token)) !== "teste") {
  console.log("Pix não testado: não há credencial de teste.");
  process.exit(0);
}
async function chamar(caminho, corpo) {
  const resposta = await fetch(`https://api.mercadopago.com${caminho}`, {
    method: corpo ? "POST" : "GET",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(corpo ? { "X-Idempotency-Key": randomUUID() } : {}) },
    body: corpo ? JSON.stringify(corpo) : undefined,
    signal: AbortSignal.timeout(15000),
  });
  const dados = await resposta.json().catch(() => ({}));
  // Os códigos de erro ajudam a corrigir o pedido e não trazem dados da conta.
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}: ${(dados.errors ?? []).map((erro) => `${erro.code} ${erro.message} ${(erro.details ?? []).join(" ")}`).join("; ") || dados.message || dados.code}`);
  return dados;
}
const estado = (order) => `${order.status}/${order.status_detail}`;
try {
  // O mesmo formato usado em app/pagamentos.ts.
  const criada = await chamar("/v1/orders", {
    type: "online", processing_mode: "automatic", external_reference: "CC-TESTE000", total_amount: "19.90",
    payer: { email: "test_user_br@testuser.com", first_name: "APRO" },
    transactions: { payments: [{ amount: "19.90", payment_method: { id: "pix", type: "bank_transfer" }, expiration_time: "PT60M" }] },
  });
  const meio = criada.transactions?.payments?.[0]?.payment_method ?? {};
  console.log(`Pix de teste criado: ${estado(criada)}, valor ${criada.total_amount}, referência ${criada.external_reference === "CC-TESTE000" ? "ok" : "diferente"}, código ${meio.qr_code ? "sim" : "não"}, imagem ${meio.qr_code_base64 ? `${meio.qr_code_base64.length} caracteres (${meio.qr_code_base64.slice(0, 10)})` : "não"}, formato do id ${criada.id?.replace(/[0-9]/g, "9").replace(/[A-Z]/g, "A")}`);
  let atual = criada;
  for (let i = 0; i < 8 && atual.status !== "processed"; i++) {
    await new Promise((fim) => setTimeout(fim, 4000));
    atual = await chamar(`/v1/orders/${criada.id}`);
  }
  console.log(`Pix de teste depois da consulta: ${estado(atual)}`);
} catch (erro) {
  console.log(`::warning::O teste do Pix falhou. ${erro.message}`);
}
