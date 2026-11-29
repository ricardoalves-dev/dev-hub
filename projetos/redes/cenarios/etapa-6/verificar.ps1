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

# Sintoma: a consulta prévia (OPTIONS) que o navegador faz, com Origin http://localhost:8081, autoriza essa origem?
$cabecalhos = ((& docker compose @argsCompose exec -T ferramentas curl -s -D - -o /dev/null --max-time 5 -X OPTIONS -H 'Origin: http://localhost:8081' -H 'Access-Control-Request-Method: GET' -H 'Access-Control-Request-Headers: x-requisicao' http://api:8080/tarefas 2>$null) -join "`n").Trim()
if ($cabecalhos -match '(?im)^access-control-allow-origin: http://localhost:8081\s*$') {
  Write-Output 'OK'
  exit 0
}
Sair-ComProblema 'OPTIONS http://api:8080/tarefas com Origin http://localhost:8081: o cabeçalho Access-Control-Allow-Origin dessa origem não veio.'
