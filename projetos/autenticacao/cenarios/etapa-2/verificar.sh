#!/bin/sh
# Verifica o chamado desta etapa: imprime OK (saída 0) ou AINDA COM PROBLEMA (saída 1).
#
# Uso, com o cenário de pé (docker compose up -d nesta pasta):
#   sh verificar.sh
# Se existir um correcao.yaml nesta pasta, ele entra junto com o compose.yaml.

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

# (MSYS_NO_PATHCONV evita que o Git Bash do Windows converta caminhos como /lab/ca.crt.)
# Sintoma: depois do login (guardando os cookies como um navegador), a chamada seguinte que
# reenvia esses cookies recebe 200? O arquivo de cookies fica dentro do contêiner.
MSYS_NO_PATHCONV=1 dc exec -T ferramentas rm -f /tmp/cookies.txt
login="$(printf '%s' '{"usuario":"ana","senha":"ana-senha-do-lab"}' | MSYS_NO_PATHCONV=1 dc exec -T ferramentas \
  curl --cacert /lab/ca.crt -s --max-time 5 -c /tmp/cookies.txt -X POST -H 'Content-Type: application/json' \
  --data-binary @- -o /dev/null -w '%{http_code}' https://app.interno.lab/auth/login 2>/dev/null)"
if [ "$login" != "200" ]; then
  ainda_com_problema "O login de ana em https://app.interno.lab/auth/login (com --cacert /lab/ca.crt) respondeu ${login:-000} (esperado 200)."
fi

codigo="$(MSYS_NO_PATHCONV=1 dc exec -T ferramentas curl --cacert /lab/ca.crt -s -o /dev/null -w '%{http_code}' --max-time 5 \
  -b /tmp/cookies.txt https://app.interno.lab/api/perfil 2>/dev/null)"
if [ "$codigo" = "200" ]; then
  echo "OK"
  exit 0
fi
ainda_com_problema "GET https://app.interno.lab/api/perfil com os cookies do login: código ${codigo:-000} (esperado 200)."
