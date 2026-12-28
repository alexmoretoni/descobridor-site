#!/usr/bin/env bash
# Confere a publicação: páginas no ar, login indisponível e identidade forjada recusada.
set -uo pipefail
site="${1:?Uso: conferir.sh <endereço>}"
falhas=0
# Logo após uma troca de DNS, o servidor que roda este teste pode guardar o endereço antigo.
if [[ -n "${IP_DIRETO:-}" ]]; then
  nome="${site#https://}"
  curl() { command curl --resolve "$nome:443:$IP_DIRETO" "$@"; }
fi
resposta="$(mktemp)"
codigo() { curl -s -o "$resposta" -D "$resposta.cabecalhos" --max-time 20 -w '%{http_code}' "$@"; }
espera() {
  local obtido="$2"
  if [[ "$obtido" == "$3" ]]; then echo "ok: $1"; else echo "::error::$1: esperado $3, veio $obtido"; falhas=1
    grep -iE '^(server|cf-ray|x-versao|cf-cache-status|content-type):' "$resposta.cabecalhos" | tr -d '\r' | tr '\n' ' '; tr '\n' ' ' < "$resposta" | sed 's/<[^>]*>/ /g' | tr -s ' ' | tail -c 300; echo; fi
}

# O certificado de um domínio novo pode levar alguns minutos.
# A versão anterior ainda responde em alguns servidores logo depois da publicação.
seguidas=0
for _ in {1..45}; do
  if curl -sI --max-time 20 "$site/" | tr -d '\r' | grep -qi "^x-versao: ${GITHUB_SHA:-local}$"; then seguidas=$((seguidas + 1)); else seguidas=0; sleep 4; fi
  [[ "$seguidas" -ge 10 ]] && break
done
if [[ "$seguidas" -lt 10 ]]; then echo "::error::A versão publicada não respondeu em $site"; exit 1; fi
# Várias passadas, porque o limite de processamento do plano gratuito falha de forma intermitente.
for rodada in 1 2 3 4 5; do
  for pagina in / /precos /como-funciona /contato /blog /cai-em-golpe-do-pix /privacidade /descobrir-cpf-pelo-nome /entrar /nova-senha /api/public-settings /nova-versao.css /sitemap.xml /rss.xml; do
    espera "$pagina ($rodada)" "$(codigo "$site$pagina")" 200
  done
done

robots="$(curl -sI --max-time 20 "$site/" | tr -d '\r' | grep -ic '^x-robots-tag:.*noindex')"
if [[ "$site" == https://descobridor.online ]]; then espera 'liberado para buscadores' "$robots" 0; else espera 'fora dos buscadores' "$robots" 1; fi

forjado=(-H 'oai-authenticated-user-id: teste' -H 'oai-authenticated-user-email: teste@example.com')
espera '/cliente com identidade forjada' "$(codigo "${forjado[@]}" "$site/cliente")" 307
espera 'aviso de pagamento sem assinatura' "$(codigo -X POST "$site/api/mercado-pago?data.id=ORD1&type=order")" 401
espera 'visitas sem senha administrativa' "$(codigo "$site/api/visitas")" 403
espera 'pagamentos sem senha administrativa' "$(codigo "$site/api/pagamentos")" 403
espera 'pagamento sem conta' "$(codigo "$site/pagamento/CC-TESTE000")" 307
espera '/admin com identidade forjada' "$(codigo "${forjado[@]}" "$site/admin")" 307
painel="$(curl -s --max-time 20 "${forjado[@]}" "$site/api/dashboard")"
[[ "$painel" == *'Entre na sua conta'* ]]; espera 'painel com identidade forjada' "$?" 0
# O plano gratuito derruba pedidos pesados de forma intermitente; por isso a repetição.
for rodada in 1 2 3 4 5 6 7 8; do
  espera "login com conta inexistente ($rodada)" "$(codigo -X POST -H "Origin: $site" -H 'Content-Type: application/json' -d '{"action":"entrar","email":"ninguem@example.com","password":"v1.AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA"}' "$site/api/conta")" 401
done
# Nenhuma página publicada, nem o script que ela carrega, pode trazer a antiga prévia com dados inventados.
proibido='demonstrativa|fict(í|\\xED)cios protegidos|Categorias organizadas|smartlook'
lidas=0; scripts=''
for pagina in $(curl -s --max-time 20 "$site/sitemap.xml" | grep -o '<loc>[^<]*' | sed 's/<loc>//' | sort -u) "$site/interface.html"; do
  html="$(curl -sL --max-time 20 "$pagina")"; lidas=$((lidas + 1))
  if grep -qiE "$proibido" <<<"$html"; then echo "::error::Prévia antiga em $pagina"; falhas=1; fi
  scripts+=" $(grep -oE '/(site-runtime\.[a-f0-9]+|live-[a-z]+)\.js' <<<"$html" | sort -u | tr '\n' ' ')"
done
for script in $(tr ' ' '\n' <<<"$scripts" | sort -u); do
  if curl -s --max-time 20 "$site$script" | grep -qiE "$proibido"; then echo "::error::Prévia antiga em $script"; falhas=1; fi
  echo "Script conferido: $script"
done
echo "Páginas conferidas sem a prévia antiga: $lidas"
[[ "$lidas" -ge 40 ]] || falhas=1
exit "$falhas"
