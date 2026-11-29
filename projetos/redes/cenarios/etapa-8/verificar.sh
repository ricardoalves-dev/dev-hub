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

# Sintoma: de dentro da rede do cenário, o proxy responde 200 em /health e a api continua
# respondendo 200 direto na porta 8080 (quem a chama direto não pode quebrar)?
codigo_proxy="$(dc exec -T ferramentas curl -sS -o /dev/null -w '%{http_code}' --max-time 5 http://proxy/health 2>/dev/null)"
codigo_api="$(dc exec -T ferramentas curl -sS -o /dev/null -w '%{http_code}' --max-time 5 http://api:8080/health 2>/dev/null)"
if [ "$codigo_proxy" = "200" ] && [ "$codigo_api" = "200" ]; then
  echo "OK"
  exit 0
fi
ainda_com_problema "GET http://proxy/health: código ${codigo_proxy:-000}; GET http://api:8080/health: código ${codigo_api:-000} (esperado 200 nos dois)."
