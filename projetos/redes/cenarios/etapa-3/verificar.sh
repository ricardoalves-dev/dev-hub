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

# Sintoma: de dentro da rede do cenário, o nome da api responde 200 em /health e o corpo é o da api?
corpo="$(dc exec -T ferramentas curl -s -w '\n%{http_code}' --max-time 5 http://api.interno.lab:8080/health 2>/dev/null)"
codigo="$(printf '%s\n' "$corpo" | tail -n 1)"
if [ "$codigo" = "200" ] && printf '%s' "$corpo" | grep -q '"status":"ok"'; then
  echo "OK"
  exit 0
fi
ainda_com_problema "GET http://api.interno.lab:8080/health a partir do ferramentas: código ${codigo:-000} (esperado 200 com o corpo da api)."
