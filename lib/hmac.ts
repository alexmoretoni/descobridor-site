/** Confere um HMAC-SHA256 em hexadecimal, em tempo constante. */
export async function hmacConfere(segredo: string, texto: string, hex: string): Promise<boolean> {
  const codificar = new TextEncoder();
  const chave = await crypto.subtle.importKey("raw", codificar.encode(segredo), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
  const assinatura = Uint8Array.from(hex.match(/../g) ?? [], (par) => parseInt(par, 16));
  return crypto.subtle.verify("HMAC", chave, assinatura, codificar.encode(texto));
}
