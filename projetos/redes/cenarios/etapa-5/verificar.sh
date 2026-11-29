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

# Sintoma: de dentro da rede do cenário, o proxy responde 200 em /health sem laço de redirecionamento?
codigo="$(dc exec -T ferramentas curl -k -sS -o /dev/null -w '%{http_code}' -L --max-redirs 1 --max-time 5 https://proxy/health 2>/dev/null)"
if [ "$codigo" = "200" ]; then
  echo "OK"
  exit 0
fi
ainda_com_problema "GET https://proxy/health a partir do ferramentas: código ${codigo:-000} (esperado 200, seguindo no máximo 1 redirecionamento)."
