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

# (MSYS_NO_PATHCONV evita que o Git Bash do Windows converta /lab/ca.crt em um caminho do Windows.)
# Sintoma: de dentro da rede do cenário, https://api.interno.lab/health responde 200 confiando só na CA do laboratório?
codigo="$(MSYS_NO_PATHCONV=1 dc exec -T ferramentas curl --cacert /lab/ca.crt -sS -o /dev/null -w '%{http_code}' --max-time 5 https://api.interno.lab/health 2>/dev/null)"
if [ "$codigo" = "200" ]; then
  echo "OK"
  exit 0
fi
ainda_com_problema "GET https://api.interno.lab/health a partir do ferramentas (com --cacert /lab/ca.crt): código ${codigo:-000} (esperado 200)."
