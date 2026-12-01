#!/bin/sh
# Verifica o chamado desta etapa: imprime OK (saída 0) ou AINDA COM PROBLEMA (saída 1).
#
# Uso, com o cenário de pé (docker compose up -d nesta pasta):
#   sh verificar.sh
# Se existir um correcao.yaml nesta pasta, ele entra junto com o compose.yaml.
# Leva cerca de 30 segundos: ele espera um tempo depois do login, como um usuário de verdade.

if [ -n "${LAB_COMPOSE_ARGS:-}" ]; then
  # Argumentos do compose definidos por quem chamou (usados literalmente).
  dc() { docker compose $LAB_COMPOSE_ARGS "$@"; }
else
  cd "$(dirname "$0")" || exit 1
  if [ -f correcao.yaml ]; then
    dc() { docker compose -f compose.yaml -f correcao.yaml "$@"; }
  else
    dc() { docker compose -f compose.yaml "$@"; }
  fi
fi

ainda_com_problema() {
  [ -n "${1:-}" ] && echo "$1"
  echo "AINDA COM PROBLEMA"
  exit 1
}

if ! dc ps --status running --services 2>/dev/null | grep -qx ferramentas; then
  ainda_com_problema "O serviço ferramentas não está rodando. Suba o cenário com: docker compose up -d"
fi

# Sintoma: depois do login, o token ainda vale 25 segundos mais tarde?
# O login é tentado até 5 vezes (1 s entre elas) se o serviço ainda não respondeu (000 ou 502).
roteiro="$(cat <<'ROTEIRO'
n=0
while :; do
  n=$((n+1))
  c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl -s --max-time 5 -X POST -H 'Content-Type: application/json' --data-binary @- -o /tmp/login.json -w '%{http_code}' http://api:8080/auth/login)
  case $c in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
cat /tmp/login.json
ROTEIRO
)"
# (MSYS_NO_PATHCONV evita que o Git Bash do Windows converta caminhos como /tmp/login.json.)
login="$(MSYS_NO_PATHCONV=1 dc exec -T ferramentas sh -c "$roteiro" 2>/dev/null)"
token="$(printf '%s' "$login" | sed -n 's/.*"token"[[:space:]]*:[[:space:]]*"\([^"]*\)".*/\1/p')"
if [ -z "$token" ]; then
  ainda_com_problema "O login de ana em http://api:8080/auth/login não devolveu um token."
fi

sleep 25

codigo="$(dc exec -T ferramentas curl -s -o /dev/null -w '%{http_code}' --max-time 5 \
  -H "Authorization: Bearer $token" http://api:8080/api/perfil 2>/dev/null)"
if [ "$codigo" = "200" ]; then
  echo "OK"
  exit 0
fi
ainda_com_problema "GET http://api:8080/api/perfil 25 s depois do login: código ${codigo:-000} (esperado 200)."
