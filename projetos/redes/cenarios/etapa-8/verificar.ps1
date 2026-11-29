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

# Sintoma: de dentro da rede do cenário, o proxy responde 200 em /health e a api continua
# respondendo 200 direto na porta 8080 (quem a chama direto não pode quebrar)?
$codigoProxy = "$(& docker compose @argsCompose exec -T ferramentas curl -sS -o /dev/null -w '%{http_code}' --max-time 5 http://proxy/health 2>$null)".Trim()
$codigoApi = "$(& docker compose @argsCompose exec -T ferramentas curl -sS -o /dev/null -w '%{http_code}' --max-time 5 http://api:8080/health 2>$null)".Trim()
if ($codigoProxy -eq '200' -and $codigoApi -eq '200') {
  Write-Output 'OK'
  exit 0
}
if (-not $codigoProxy) { $codigoProxy = '000' }
if (-not $codigoApi) { $codigoApi = '000' }
Sair-ComProblema "GET http://proxy/health: código $codigoProxy; GET http://api:8080/health: código $codigoApi (esperado 200 nos dois)."
