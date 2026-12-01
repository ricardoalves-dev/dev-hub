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

# Sintoma: depois do login (guardando os cookies como um navegador), a chamada seguinte que
# reenvia esses cookies recebe 200? Tudo roda dentro do contêiner, com o arquivo de cookies em /tmp.
# O login é tentado até 5 vezes (1 s entre elas) se o serviço ainda não respondeu (000 ou 502).
# O roteiro não usa aspas duplas (o PowerShell 5.1 as perde ao repassá-las). O JSON é montado dentro do contêiner (\042 = aspas).
$roteiro = @'
rm -f /tmp/cookies.txt
n=0
while :; do
  n=$((n+1))
  c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl --cacert /lab/ca.crt -s --max-time 5 -c /tmp/cookies.txt -X POST -H 'Content-Type: application/json' --data-binary @- -o /dev/null -w '%{http_code}' https://app.interno.lab/auth/login)
  case $c in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
echo $c
'@
$roteiro = $roteiro -replace "`r", ''
$login = ((& docker compose @argsCompose exec -T ferramentas sh -c $roteiro 2>$null) -join "`n").Trim()
if ($login -ne '200') {
  if (-not $login) { $login = '000' }
  Sair-ComProblema "O login de ana em https://app.interno.lab/auth/login (com --cacert /lab/ca.crt) respondeu $login (esperado 200)."
}

$codigo = ((& docker compose @argsCompose exec -T ferramentas curl --cacert /lab/ca.crt -s -o /dev/null -w '%{http_code}' --max-time 5 -b /tmp/cookies.txt https://app.interno.lab/api/perfil 2>$null) -join "`n").Trim()
if ($codigo -eq '200') {
  Write-Output 'OK'
  exit 0
}
if (-not $codigo) { $codigo = '000' }
Sair-ComProblema "GET https://app.interno.lab/api/perfil com os cookies do login: código $codigo (esperado 200)."
