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

# Sintoma: de dentro da rede do cenário, o nome da api responde 200 em /health e o corpo é o da api?
$saida = ((& docker compose @argsCompose exec -T ferramentas curl -s -w '\n%{http_code}' --max-time 5 http://api.interno.lab:8080/health 2>$null) -join "`n").Trim()
$codigo = ($saida -split "`n" | Select-Object -Last 1).Trim()
if ($codigo -eq '200' -and $saida -match '"status":"ok"') {
  Write-Output 'OK'
  exit 0
}
if (-not $codigo) { $codigo = '000' }
Sair-ComProblema "GET http://api.interno.lab:8080/health a partir do ferramentas: código $codigo (esperado 200 com o corpo da api)."
