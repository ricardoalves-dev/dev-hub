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

# Sintoma: o token forjado de admin precisa ser recusado (401) em /api/admin e, ao mesmo tempo, o
# login de ana e a chamada com o token dela precisam continuar dando 200. Tudo roda dentro do
# contêiner ferramentas. A primeira chamada é tentada até 5 vezes (1 s entre elas) se o serviço
# ainda não respondeu (000 ou 502).
roteiro="$(cat <<'ROTEIRO'
# token forjado do relatório do pentest: cabeçalho fixo, payload montado agora (admin, 10 min)
forjado=eyJhbGciOiJub25lIn0.$(printf '{\042sub\042:\042admin\042,\042papel\042:\042admin\042,\042exp\042:%s}' $(($(date +%s)+600)) | base64 | tr -d '=\012' | tr '+/' '-_').
n=0
while :; do
  n=$((n+1))
  k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Authorization: Bearer '$forjado http://api:8080/api/admin)
  case $k in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
if [ $k != 401 ]; then echo GET http://api:8080/api/admin com o token forjado de admin: código $k, esperado 401.; exit 0; fi
c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl -s --max-time 5 -X POST -H 'Content-Type: application/json' --data-binary @- -o /tmp/login.json -w '%{http_code}' http://api:8080/auth/login)
if [ $c != 200 ]; then echo O login de ana em http://api:8080/auth/login respondeu $c, esperado 200.; exit 0; fi
token=$(sed -n 's/.*.token.[[:space:]]*:[[:space:]]*.\([A-Za-z0-9._-]*\).*/\1/p' /tmp/login.json)
if [ x$token = x ]; then echo O login de ana em http://api:8080/auth/login não devolveu um token.; exit 0; fi
k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Authorization: Bearer '$token http://api:8080/api/perfil)
if [ $k != 200 ]; then echo GET http://api:8080/api/perfil com o token de ana: código $k, esperado 200.; exit 0; fi
echo OK
ROTEIRO
)"

# (MSYS_NO_PATHCONV evita que o Git Bash do Windows converta caminhos como /tmp/login.json.)
saida="$(MSYS_NO_PATHCONV=1 dc exec -T ferramentas sh -c "$roteiro" 2>/dev/null)"
if [ "$saida" = "OK" ]; then
  echo "OK"
  exit 0
fi
ainda_com_problema "${saida:-O serviço ferramentas não devolveu nada.}"
