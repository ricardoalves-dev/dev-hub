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

# Sintoma: a partir de um token de login de ana, dentro do contêiner ferramentas, um script em
# node quebra por força bruta (lista /lab/senhas-comuns.txt) o segredo usado para assinar o
# token e, com ele, forja um token de admin; GET /api/admin com esse token forjado precisa dar
# 401. O login de ana e GET /api/perfil com o token dela precisam continuar dando 200. A primeira
# chamada (o login) é tentada até 5 vezes (1 s entre elas) se o serviço ainda não respondeu
# (000 ou 502).
# O roteiro não usa aspas duplas (o PowerShell 5.1 as perde ao repassá-las). O JSON do login é
# montado dentro do contêiner (\042 = aspas) e o script de node vai como texto em base64 (sem
# aspas, só letras, números, + / =), decodificado dentro do contêiner.
$roteiro = @'
b64=Ly8gUXVlYnJhLCBwb3IgZm9yw6dhIGJydXRhIGNvbSBhIGxpc3RhIGRlIHNlbmhhcyBjb211bnMsIG8gc2VncmVkbyBIUzI1NiB1c2FkbyBwYXJhIGFzc2luYXIgdW0KLy8gdG9rZW4gZGUgbG9naW4sIGUgdGVudGEgZm9yamFyIGNvbSBlbGUgdW0gdG9rZW4gZGUgYWRtaW4uIE51bmNhIGltcHJpbWUgbyBzZWdyZWRvIGVuY29udHJhZG8uCmltcG9ydCB7IGNyZWF0ZUhtYWMgfSBmcm9tICJub2RlOmNyeXB0byI7CmltcG9ydCB7IHJlYWRGaWxlU3luYyB9IGZyb20gIm5vZGU6ZnMiOwoKY29uc3QgdG9rZW4gPSBwcm9jZXNzLmVudi5UT0tFTiB8fCAiIjsKY29uc3QgZXhwID0gcHJvY2Vzcy5lbnYuRVhQIHx8ICIwIjsKY29uc3QgcGFydGVzID0gdG9rZW4uc3BsaXQoIi4iKTsKaWYgKHBhcnRlcy5sZW5ndGggIT09IDMpIHsKICBjb25zb2xlLmxvZygiVE9LRU5fSU5WQUxJRE8iKTsKICBwcm9jZXNzLmV4aXQoMCk7Cn0KY29uc3QgW2NhYmVjYWxobywgY2FyZ2EsIGFzc2luYXR1cmFdID0gcGFydGVzOwpjb25zdCBlbnRyYWRhQXNzaW5hZGEgPSBgJHtjYWJlY2FsaG99LiR7Y2FyZ2F9YDsKY29uc3QgYXNzaW5hdHVyYUJ1ZiA9IEJ1ZmZlci5mcm9tKGFzc2luYXR1cmEsICJiYXNlNjR1cmwiKTsKCmNvbnN0IHBhbGF2cmFzID0gcmVhZEZpbGVTeW5jKCIvbGFiL3Nlbmhhcy1jb211bnMudHh0IiwgInV0ZjgiKQogIC5zcGxpdCgvXHI/XG4vKQogIC5tYXAoKGwpID0+IGwudHJpbSgpKQogIC5maWx0ZXIoQm9vbGVhbik7CgpsZXQgc2VncmVkb0VuY29udHJhZG8gPSBudWxsOwpmb3IgKGNvbnN0IHBhbGF2cmEgb2YgcGFsYXZyYXMpIHsKICBjb25zdCBkaWdlc3QgPSBjcmVhdGVIbWFjKCJzaGEyNTYiLCBwYWxhdnJhKS51cGRhdGUoZW50cmFkYUFzc2luYWRhKS5kaWdlc3QoKTsKICBpZiAoZGlnZXN0Lmxlbmd0aCA9PT0gYXNzaW5hdHVyYUJ1Zi5sZW5ndGggJiYgZGlnZXN0LmVxdWFscyhhc3NpbmF0dXJhQnVmKSkgewogICAgc2VncmVkb0VuY29udHJhZG8gPSBwYWxhdnJhOwogICAgYnJlYWs7CiAgfQp9Cgpjb25zdCBiNjQgPSAobykgPT4gQnVmZmVyLmZyb20oSlNPTi5zdHJpbmdpZnkobykpLnRvU3RyaW5nKCJiYXNlNjR1cmwiKTsKY29uc3QgY2FiZWNhbGhvRm9yamFkbyA9IGI2NCh7IGFsZzogIkhTMjU2IiwgdHlwOiAiSldUIiB9KTsKY29uc3QgY2FyZ2FGb3JqYWRhID0gYjY0KHsgc3ViOiAiYWRtaW4iLCBwYXBlbDogImFkbWluIiwgZXhwOiBOdW1iZXIoZXhwKSB9KTsKY29uc3QgZW50cmFkYUZvcmphZGEgPSBgJHtjYWJlY2FsaG9Gb3JqYWRvfS4ke2NhcmdhRm9yamFkYX1gOwovLyBTZW0gbyBzZWdyZWRvIHJlYWwsIHVzYSB1bWEgY2hhdmUgcXVhbHF1ZXI6IGEgYXNzaW5hdHVyYSBmaWNhIGludsOhbGlkYSBkbyBtZXNtbyBqZWl0by4KY29uc3QgY2hhdmVQYXJhQXNzaW5hciA9IHNlZ3JlZG9FbmNvbnRyYWRvID8/ICJjaGF2ZS1uYW8tZW5jb250cmFkYS1wZWxvLWF0YXF1ZSI7CmNvbnN0IGFzc2luYXR1cmFGb3JqYWRhID0gY3JlYXRlSG1hYygic2hhMjU2IiwgY2hhdmVQYXJhQXNzaW5hcikKICAudXBkYXRlKGVudHJhZGFGb3JqYWRhKQogIC5kaWdlc3QoImJhc2U2NHVybCIpOwpjb25zdCB0b2tlbkZvcmphZG8gPSBgJHtlbnRyYWRhRm9yamFkYX0uJHthc3NpbmF0dXJhRm9yamFkYX1gOwoKbGV0IHN0YXR1cyA9IDA7CnRyeSB7CiAgY29uc3QgcmVzcCA9IGF3YWl0IGZldGNoKCJodHRwOi8vYXBpOjgwODAvYXBpL2FkbWluIiwgewogICAgaGVhZGVyczogeyBBdXRob3JpemF0aW9uOiBgQmVhcmVyICR7dG9rZW5Gb3JqYWRvfWAgfSwKICB9KTsKICBzdGF0dXMgPSByZXNwLnN0YXR1czsKfSBjYXRjaCB7CiAgc3RhdHVzID0gMDsKfQoKY29uc29sZS5sb2coYEVOQ09OVFJBREE9JHtzZWdyZWRvRW5jb250cmFkbyA/ICJzaW0iIDogIm5hbyJ9YCk7CmNvbnNvbGUubG9nKGBTVEFUVVM9JHtzdGF0dXN9YCk7Cg==
echo $b64 | base64 -d > /tmp/crack.mjs
n=0
while :; do
  n=$((n+1))
  c=$(printf '{\042usuario\042:\042ana\042,\042senha\042:\042ana-senha-do-lab\042}' | curl -s --max-time 5 -X POST -H 'Content-Type: application/json' --data-binary @- -o /tmp/login.json -w '%{http_code}' http://api:8080/auth/login)
  case $c in 000|502) if [ $n -lt 5 ]; then sleep 1; continue; fi;; esac
  break
done
if [ $c != 200 ]; then echo O login de ana em http://api:8080/auth/login respondeu $c, esperado 200.; exit 0; fi
token=$(sed -n 's/.*.token.[[:space:]]*:[[:space:]]*.\([A-Za-z0-9._-]*\).*/\1/p' /tmp/login.json)
if [ x$token = x ]; then echo O login de ana em http://api:8080/auth/login não devolveu um token.; exit 0; fi
k=$(curl -s -o /dev/null -w '%{http_code}' --max-time 5 -H 'Authorization: Bearer '$token http://api:8080/api/perfil)
if [ $k != 200 ]; then echo GET http://api:8080/api/perfil com o token de ana: código $k, esperado 200.; exit 0; fi
TOKEN=$token
EXP=$(($(date +%s)+600))
export TOKEN EXP
status=$(node /tmp/crack.mjs | sed -n 's/^STATUS=\([0-9]*\)$/\1/p')
if [ x$status = x ]; then echo O script de quebra do segredo não devolveu um status.; exit 0; fi
if [ $status != 401 ]; then echo GET http://api:8080/api/admin com o token de admin forjado após quebrar o segredo: código $status, esperado 401.; exit 0; fi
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
