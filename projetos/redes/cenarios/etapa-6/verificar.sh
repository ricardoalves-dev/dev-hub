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

# Sintoma: a consulta prévia (OPTIONS) que o navegador faz, com Origin http://localhost:8081, autoriza essa origem?
cabecalhos="$(dc exec -T ferramentas curl -s -D - -o /dev/null --max-time 5 -X OPTIONS \
  -H 'Origin: http://localhost:8081' \
  -H 'Access-Control-Request-Method: GET' \
  -H 'Access-Control-Request-Headers: x-requisicao' \
  http://api:8080/tarefas 2>/dev/null | tr -d '\r')"
if echo "$cabecalhos" | grep -iqx 'access-control-allow-origin: http://localhost:8081'; then
  echo "OK"
  exit 0
fi
ainda_com_problema "OPTIONS http://api:8080/tarefas com Origin http://localhost:8081: o cabeçalho Access-Control-Allow-Origin dessa origem não veio."
