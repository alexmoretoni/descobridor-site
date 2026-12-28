// Carregamento completo de propósito: as páginas públicas iniciam os próprios scripts ao abrir.
/* eslint-disable @next/next/no-html-link-for-pages */
import type { Metadata } from "next";
import { settings } from "../settings";

export const metadata: Metadata = { title: "Acesso à conta em preparação | Descobridor", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const estilo = `.ac{min-height:100vh;display:grid;align-content:center;background:#ffc832;color:#0b2b33;font:18px/1.55 Figtree,sans-serif;padding:32px 20px}
.ac div{width:100%;max-width:640px;margin:auto}.ac h1{font:800 clamp(34px,6vw,54px)/1.06 Gabarito,sans-serif;letter-spacing:-.02em;margin:0 0 18px;text-wrap:balance}
.ac p{margin:0 0 14px;max-width:56ch}.ac nav{display:flex;flex-wrap:wrap;gap:12px;margin-top:28px}
.ac a{display:inline-flex;align-items:center;min-height:50px;padding:8px 22px;border:2px solid #0b2b33;border-radius:12px;color:#0b2b33;font-weight:700;text-decoration:none}
.ac a.p{background:#cf3a17;border-color:#cf3a17;color:#fff}.ac a:focus-visible{outline:3px solid #0b2b33;outline-offset:3px}`;

export default async function Acesso() {
  const config = await settings();
  const numero = String(config.whatsapp || "").replace(/\D/g, "");
  const texto = "Olá! Quero saber o andamento do meu pedido. Meu protocolo é: ";
  return (
    <main className="ac">
      <link rel="stylesheet" href="/nova-versao.css" />
      <style dangerouslySetInnerHTML={{ __html: estilo }} />
      <div>
        <h1>O acesso à conta ainda não está disponível</h1>
        <p>Estamos preparando o login e o pagamento on-line. Nenhuma cobrança é feita por este site.</p>
        <p>Já fez um pedido? Envie o protocolo, que começa com CC-, e a equipe informa o andamento.</p>
        <nav aria-label="Opções">
          {/^\d{10,15}$/.test(numero) && <a className="p" href={`https://wa.me/${numero}?text=${encodeURIComponent(texto)}`}>Consultar pelo WhatsApp</a>}
          <a href="/contato">Outros contatos</a>
          <a href="/">Voltar ao início</a>
        </nav>
      </div>
    </main>
  );
}
