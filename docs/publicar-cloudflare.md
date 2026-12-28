# Publicar na Cloudflare

Esta publicação é separada do site que está no ChatGPT Sites. Contas, pedidos e pagamentos de lá não são copiados nem alterados.

## Preparar uma vez

1. Crie uma conta em <https://dash.cloudflare.com/sign-up> e abra **Workers & Pages** uma vez, para a Cloudflare criar o endereço `*.workers.dev`.
2. Em <https://dash.cloudflare.com/profile/api-tokens>, crie um token com o modelo **Edit Cloudflare Workers** e acrescente a permissão **Account > D1 > Edit**.
3. No GitHub, em **Settings > Secrets and variables > Actions**, crie `CLOUDFLARE_API_TOKEN` (o token) e `CLOUDFLARE_ACCOUNT_ID` (o identificador da conta, visível em Workers & Pages).

Não cole o token em conversas nem em arquivos do repositório.

## O que a publicação faz

O workflow **Publicar na Cloudflare** testa, monta, cria o banco D1 `descobridor-site` se ele não existir, aplica as migrações de `drizzle/`, acrescenta as páginas de `content/publicacao/site-no-ar.json` que ainda não estiverem no banco e publica. O que já foi salvo no banco nunca é sobrescrito. Sem os segredos, ele termina sem publicar.

## Diferenças em relação ao ChatGPT Sites

- **Login:** a identificação vinha de cabeçalhos do ChatGPT Sites. Aqui eles são descartados (`lib/hospedagem.ts`), e `/cliente` e `/admin` levam a `/acesso`, que avisa que o login está em preparação.
- **Pagamento:** ainda não existe. O pedido é salvo e segue pelo WhatsApp.
- **Conteúdo:** as páginas públicas foram copiadas do site no ar em 28/12/2026. Da página de privacidade saíram os trechos sobre Mercado Pago, votos e avaliações, que não existem nesta versão; reponha o de pagamento quando ele voltar.
- **Análise:** os identificadores do Google ficaram em branco para não misturar as visitas dos dois sites.
- **Buscadores:** o endereço `*.workers.dev` responde com `noindex`. Um domínio próprio é indexado normalmente.
- **Plano:** o gratuito limita o processamento por visita. Se surgirem erros 1102, passe para o Workers Paid.
