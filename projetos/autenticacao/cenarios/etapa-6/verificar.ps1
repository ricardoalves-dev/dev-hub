# Verifica o chamado desta etapa: imprime OK (saída 0) ou AINDA COM PROBLEMA (saída 1).
#
# Uso, com o cenário de pé (docker compose up -d nesta pasta):
#   ./verificar.ps1
# Se existir um correcao.yaml nesta pasta, ele entra junto com o compose.yaml.

if ($env:LAB_COMPOSE_ARGS) {
  # Argumentos do compose definidos por quem chamou (usados literalmente).
  $argsCompose = @($env:LAB_COMPOSE_ARGS -split '\s+' | Where-Object { $_ })
} else {
  $argsCompose = @('-f', (Join-Path $PSScriptRoot 'compose.yaml'))
  $correcao = Join-Path $PSScriptRoot 'correcao.yaml'
  if (Test-Path $correcao) { $argsCompose += @('-f', $correcao) }
}

function Sair-ComProblema([string]$mensagem) {
  if ($mensagem) { Write-Output $mensagem }
  Write-Output 'AINDA COM PROBLEMA'
  exit 1
}

$rodando = @(& docker compose @argsCompose ps --status running --services 2>$null)
if ($rodando -notcontains 'ferramentas') {
  Sair-ComProblema 'O serviço ferramentas não está rodando. Suba o cenário com: docker compose up -d'
}

# Sintoma: o token do ex-funcionário (vencido há meses) precisa ser recusado (401) e, ao mesmo
# tempo, o login de ana e a chamada com o token dela precisam continuar dando 200. Tudo roda
# dentro do contêiner ferramentas. A primeira chamada é tentada até 5 vezes (1 s entre elas)
# se o serviço ainda não respondeu (000 ou 502).
# O roteiro não usa aspas duplas (o PowerShell 5.1 as perde ao repassá-las). O JSON é montado dentro do contêiner (\042 = aspas) para não depender de como o PowerShell repassa aspas.
$roteiro = @'
n=0
while :; do
  n=$((n+1))
  k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjYXJsb3MiLCJwYXBlbCI6InVzdWFyaW8iLCJpYXQiOjE3ODAyNzIwMDAsImV4cCI6MTc4ODIyMDc5OX0.VBuDLpHSS_5OFM0_7vZnDVLw9rSP9d3-wHXp-QdwSTc' http://api:8080/api/perfil)
  case $k in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
if [ $k != 401 ]; then echo GET http://api:8080/api/perfil com o token do ex-funcionário carlos: código $k, esperado 401.; exit 0; fi
c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl -s --max-time 5 -X POST -H 'Content-Type: application/json' --data-binary @- -o /tmp/login.json -w '%{http_code}' http://api:8080/auth/login)
if [ $c != 200 ]; then echo O login de ana em http://api:8080/auth/login respondeu $c, esperado 200.; exit 0; fi
token=$(sed -n 's/.*.token.[[:space:]]*:[[:space:]]*.\([A-Za-z0-9._-]*\).*/\1/p' /tmp/login.json)
if [ x$token = x ]; then echo O login de ana em http://api:8080/auth/login não devolveu um token.; exit 0; fi
k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Authorization: Bearer '$token http://api:8080/api/perfil)
if [ $k != 200 ]; then echo GET http://api:8080/api/perfil com o token de ana: código $k, esperado 200.; exit 0; fi
echo OK
'@
$roteiro = $roteiro -replace "`r", ''

$saida = ((& docker compose @argsCompose exec -T ferramentas sh -c $roteiro 2>$null) -join "`n").Trim()
if ($saida -eq 'OK') {
  Write-Output 'OK'
  exit 0
}
if (-not $saida) { $saida = 'O serviço ferramentas não devolveu nada.' }
Sair-ComProblema $saida
