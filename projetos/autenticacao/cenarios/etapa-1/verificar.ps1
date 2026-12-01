# Verifica o chamado desta etapa: imprime OK (saída 0) ou AINDA COM PROBLEMA (saída 1).
#
# Uso, com o cenário de pé (docker compose up -d nesta pasta):
#   ./verificar.ps1
# Se existir um correcao.yaml nesta pasta, ele entra junto com o compose.yaml.
# Leva cerca de 30 segundos: ele espera um tempo depois do login, como um usuário de verdade.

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

# Sintoma: depois do login, o token ainda vale 25 segundos mais tarde?
# O login é tentado até 5 vezes (1 s entre elas) se o serviço ainda não respondeu (000 ou 502).
# O roteiro não usa aspas duplas (o PowerShell 5.1 as perde ao repassá-las). O JSON é montado dentro do contêiner (\042 = aspas).
$roteiro = @'
n=0
while :; do
  n=$((n+1))
  c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl -s --max-time 5 -X POST -H 'Content-Type: application/json' --data-binary @- -o /tmp/login.json -w '%{http_code}' http://api:8080/auth/login)
  case $c in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
cat /tmp/login.json
'@
$roteiro = $roteiro -replace "`r", ''
$login = ((& docker compose @argsCompose exec -T ferramentas sh -c $roteiro 2>$null) -join "`n").Trim()
$token = ''
if ($login -match '"token"\s*:\s*"([^"]*)"') { $token = $Matches[1] }
if (-not $token) {
  Sair-ComProblema 'O login de ana em http://api:8080/auth/login não devolveu um token.'
}

Start-Sleep -Seconds 25

$codigo = ((& docker compose @argsCompose exec -T ferramentas curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H "Authorization: Bearer $token" http://api:8080/api/perfil 2>$null) -join "`n").Trim()
if ($codigo -eq '200') {
  Write-Output 'OK'
  exit 0
}
if (-not $codigo) { $codigo = '000' }
Sair-ComProblema "GET http://api:8080/api/perfil 25 s depois do login: código $codigo (esperado 200)."
