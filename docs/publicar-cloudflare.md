# Publicar na Cloudflare

Esta publicação é separada do site que está no ChatGPT Sites. Contas, pedidos e pagamentos de lá não são copiados nem alterados.

## Preparar uma vez

1. Crie uma conta em <https://dash.cloudflare.com/sign-up> e abra **Workers & Pages** uma vez, para a Cloudflare criar o endereço `*.workers.dev`.
2. Em <https://dash.cloudflare.com/profile/api-tokens>, crie um token com o modelo **Edit Cloudflare Workers** e acrescente a permissão **Account > D1 > Edit**.
3. No GitHub, em **Settings > Secrets and variables > Actions**, crie `CLOUDFLARE_API_TOKEN` (o token) e `CLOUDFLARE_ACCOUNT_ID` (o identificador da conta, visível em Workers & Pages).

4. Para o acesso de administrador, crie também `ADMIN_EMAIL` (seu e-mail) e `ADMIN_CODIGO` (um código secreto de pelo menos 20 caracteres, criado por você).

Não cole o token em conversas nem em arquivos do repositório.

## O que a publicação faz

O workflow **Publicar na Cloudflare** testa, monta, cria o banco D1 `descobridor-site` se ele não existir, aplica as migrações de `drizzle/`, acrescenta as páginas de `content/publicacao/site-no-ar.json` que ainda não estiverem no banco e publica. O que já foi salvo no banco nunca é sobrescrito. Sem os segredos, ele termina sem publicar.

## Diferenças em relação ao ChatGPT Sites

- **Login:** clientes entram com e-mail e senha em `/entrar`. A identificação por cabeçalhos do ChatGPT Sites é descartada (`lib/hospedagem.ts`).
- **Administração:** abra `/entrar?modo=admin` e informe o e-mail de `ADMIN_EMAIL` e o código de `ADMIN_CODIGO`. Depois, `/admin` pede uma segunda senha, criada no primeiro acesso. A mesma página recupera o acesso se as senhas forem perdidas; trocar `ADMIN_CODIGO` e publicar de novo invalida o código antigo.
- **Senha esquecida:** o e-mail do cadastro não é confirmado e o site ainda não envia mensagens. O cliente pede ajuda pelo WhatsApp, e a administração cria um link de uso único em **Clientes**, depois de confirmar o telefone cadastrado.
- **Pagamento:** ainda não existe. O pedido é salvo e segue pelo WhatsApp.
- **Conteúdo:** as páginas públicas foram copiadas do site no ar em 28/12/2026. Da página de privacidade saíram os trechos sobre Mercado Pago, votos e avaliações, que não existem nesta versão; reponha o de pagamento quando ele voltar.
- **Análise:** os identificadores do Google ficaram em branco para não misturar as visitas dos dois sites.
- **Buscadores:** o endereço `*.workers.dev` responde com `noindex`. Um domínio próprio é indexado normalmente.
- **Plano:** o gratuito limita o processamento por visita. Se surgirem erros 1102, passe para o Workers Paid.

## Trocar para descobridor.online

1. Adicione `descobridor.online` à mesma conta da Cloudflare, confira os registros copiados (os de e-mail, MX e TXT, precisam estar lá) e troque os nameservers no registrador. Espere o domínio aparecer como **Active**.
2. Em `.github/workflows/publicar-cloudflare.yml`, preencha `DOMINIO: 'descobridor.online'`. Se já houver registros de site na raiz ou no `www`, a publicação para e avisa. `SUBSTITUIR_DNS: 'sim'` autoriza trocar só esses dois.
3. Depois da troca, o `www` e o endereço provisório levam ao domínio, e só ele aparece nos buscadores.
4. Preencha de novo, em **Configurações > Integrações Google** do painel, os identificadores de análise que ficaram em branco.

A troca tira o site antigo desse endereço. As contas e os pedidos dele não passam para este site.
