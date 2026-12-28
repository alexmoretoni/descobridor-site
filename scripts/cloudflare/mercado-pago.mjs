// Descobre se a credencial do Mercado Pago é de teste ou de produção. Só faz leituras: nenhuma cobrança é criada.
// Os registros da publicação são públicos, por isso nada que identifique a conta é impresso.
const api = "https://api.mercadopago.com";

async function ler(caminho, token) {
  const resposta = await fetch(api + caminho, { headers: { Authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(15000) });
  return { status: resposta.status, dados: await resposta.json().catch(() => null) };
}

/** @returns {Promise<"teste" | "producao" | "invalido">} */
export async function tipoDaCredencial(token) {
  if (!/^(TEST|APP_USR)-/.test(token)) {
    console.log("::warning::MERCADO_PAGO_ACCESS_TOKEN não parece um Access Token (deve começar com APP_USR- ou TEST-).");
    return "invalido";
  }
  const conta = await ler("/users/me", token);
  if (conta.status !== 200) {
    console.log(`::warning::O Mercado Pago recusou a credencial (HTTP ${conta.status}).`);
    return "invalido";
  }
  const contaDeTeste = (conta.dados?.tags ?? []).includes("test_user");
  const tipo = token.startsWith("TEST-") || contaDeTeste ? "teste" : "producao";
  const meios = await ler("/v1/payment_methods", token);
  const pix = Array.isArray(meios.dados) ? meios.dados.find((meio) => meio.id === "pix") : null;
  console.log(`Mercado Pago: credencial de ${tipo} (prefixo ${token.split("-")[0]}, conta de teste: ${contaDeTeste ? "sim" : "não"}, país ${conta.dados?.site_id}, Pix: ${pix?.status ?? `HTTP ${meios.status}`}).`);
  return tipo;
}
