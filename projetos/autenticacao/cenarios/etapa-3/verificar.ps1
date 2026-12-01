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

# Sintoma: um único login pelo proxy; o mesmo token precisa valer em 6 chamadas pelo proxy e
# também direto em cada réplica. Tudo roda dentro do contêiner ferramentas. O login é tentado
# até 5 vezes (1 s entre elas) se o serviço ainda não respondeu (000 ou 502).
# O roteiro não usa aspas duplas (o PowerShell 5.1 as perde ao repassá-las). O JSON é montado dentro do contêiner (\042 = aspas) para não depender de como o PowerShell repassa aspas.
$roteiro = @'
n=0
while :; do
  n=$((n+1))
  c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl -s --max-time 5 -X POST -H 'Content-Type: application/json' --data-binary @- -o /tmp/login.json -w '%{http_code}' http://proxy/auth/login)
  case $c in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
if [ $c != 200 ]; then echo O login de ana em http://proxy/auth/login respondeu $c, esperado 200.; exit 0; fi
token=$(sed -n 's/.*.token.[[:space:]]*:[[:space:]]*.\([A-Za-z0-9._-]*\).*/\1/p' /tmp/login.json)
if [ x$token = x ]; then echo O login de ana em http://proxy/auth/login não devolveu um token.; exit 0; fi
for alvo in proxy proxy proxy proxy proxy proxy api-1:8080 api-2:8080; do
  k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Authorization: Bearer '$token http://$alvo/api/perfil)
  if [ $k != 200 ]; then echo GET http://$alvo/api/perfil com o token do login: código $k, esperado 200.; exit 0; fi
done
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
