#!/usr/bin/env bash
# Confere a publicação: páginas no ar, login indisponível e identidade forjada recusada.
set -uo pipefail
site="${1:?Uso: conferir.sh <endereço>}"
falhas=0
codigo() { curl -s -o /dev/null --max-time 20 -w '%{http_code}' "$@"; }
espera() {
  local obtido="$2"
  if [[ "$obtido" == "$3" ]]; then echo "ok: $1"; else echo "::error::$1: esperado $3, veio $obtido"; falhas=1; fi
}

for _ in {1..12}; do [[ "$(codigo "$site/")" == 200 ]] && break; sleep 5; done
# Várias passadas, porque o limite de processamento do plano gratuito falha de forma intermitente.
for rodada in 1 2 3 4 5; do
  for pagina in / /precos /como-funciona /contato /blog /cai-em-golpe-do-pix /privacidade /descobrir-cpf-pelo-nome /entrar /nova-senha /api/public-settings /nova-versao.css /sitemap.xml; do
    espera "$pagina ($rodada)" "$(codigo "$site$pagina")" 200
  done
done

forjado=(-H 'oai-authenticated-user-id: teste' -H 'oai-authenticated-user-email: teste@example.com')
espera '/cliente com identidade forjada' "$(codigo "${forjado[@]}" "$site/cliente")" 307
espera '/admin com identidade forjada' "$(codigo "${forjado[@]}" "$site/admin")" 307
painel="$(curl -s --max-time 20 "${forjado[@]}" "$site/api/dashboard")"
[[ "$painel" == *'Entre na sua conta'* ]]; espera 'painel com identidade forjada' "$?" 0
# Calcular a senha é o trabalho mais pesado do site; repetir mostra se o plano aguenta.
for rodada in 1 2 3 4 5; do
  espera "login com conta inexistente ($rodada)" "$(codigo -X POST -H "Origin: $site" -H 'Content-Type: application/json' -d '{"action":"entrar","email":"ninguem@example.com","password":"senha-que-nao-existe"}' "$site/api/conta")" 401
done
exit "$falhas"
