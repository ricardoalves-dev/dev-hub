#!/usr/bin/env bash
# Testa uma etapa do laboratório de diagnóstico de ponta a ponta.
#
# Uso: laboratorios/testar-etapa.sh <curso> <N>      (ex.: laboratorios/testar-etapa.sh redes 1)
#
# O que faz:
#   1. Build local de cada serviço da etapa (toda pasta laboratorios/<curso>/etapa-N/<servico>/
#      com Dockerfile), com o mesmo nome publicado no GHCR:
#        ghcr.io/ricardoalves-dev/dev-hub-lab-<curso>-etapa-N-<servico>:<VERSION>
#      O contexto de build é laboratorios/<curso>, para os Dockerfiles poderem usar COPY comum/...
#   2. Sobe projetos/<curso>/cenarios/etapa-N/compose.yaml (compose up -d --wait) e exige que
#      o verificar.sh FALHE (o chamado ainda está aberto).
#   3. Sobe de novo acrescentando laboratorios/<curso>/etapa-N/correcao-referencia.yaml e exige
#      que o verificar.sh PASSE.
#   4. Sempre derruba tudo no fim (down -v), inclusive em caso de erro.
#   Sai com código diferente de 0 em qualquer desvio.
#
# Contrato com o verificar.sh de cada etapa (variável LAB_COMPOSE_ARGS):
#   O verificar.sh roda comandos como
#     docker compose $LAB_COMPOSE_ARGS exec -T ferramentas ...
#   - Se LAB_COMPOSE_ARGS estiver definida, ela é usada literalmente como os argumentos de
#     arquivos e projeto do compose (este script a define com -f ... -p lab-<curso>-<N>).
#   - Se não estiver definida (uso pelo aluno), o padrão é "-f <pasta do verificar>/compose.yaml",
#     mais "-f <pasta do verificar>/correcao.yaml" se esse arquivo existir. Sem -p, o compose usa
#     o nome da pasta como projeto, o mesmo de um `docker compose up` rodado nela.
#   Como a variável é expandida sem aspas, os caminhos nela não podem ter espaços (os deste
#   script são relativos à raiz do repositório e não têm).
#   O verificar.sh imprime OK (saída 0) ou AINDA COM PROBLEMA (saída diferente de 0).
#   Sem a correção, este script exige as duas coisas: saída diferente de 0 E o texto
#   AINDA COM PROBLEMA. Exige também o serviço `ferramentas` rodando, para que uma pilha
#   quebrada não conte como "problema reproduzido".
#   O verificar.sh precisa ser POSIX sh (roda com `sh`, sem recursos de bash).
#   Se houver PowerShell (`pwsh`, senão `powershell.exe`), o verificar.ps1 também roda nas duas
#   rodadas, com as mesmas expectativas do verificar.sh e LAB_COMPOSE_ARGS no ambiente. Sem
#   PowerShell, o script avisa e segue só com o verificar.sh.
#   Na rodada com correção, como os serviços não têm healthcheck e o `up --wait` volta assim
#   que os contêineres iniciam, o verificar (.sh e .ps1) é tentado até 10 vezes, com 1 s entre
#   as tentativas, até passar. Na rodada sem correção, cada verificar roda uma única vez.
#
# Contrato das correções (correcao-referencia.yaml e o correcao.yaml do aluno):
#   Caminhos relativos num arquivo -f extra resolvem a partir da pasta do PRIMEIRO -f
#   (projetos/<curso>/cenarios/etapa-N/), não da pasta da correção. Por isso as correções
#   não montam arquivos por caminho: um arquivo de configuração vai como config inline
#   do Compose, montado no serviço:
#     configs:
#       nome: { content: | ... }
#     services:
#       x: { configs: [{ source: nome, target: /caminho/no/conteiner }] }
#
# Contrato dos Dockerfiles das etapas:
#   Usar ENTRYPOINT ["sh","/app/entrypoint.sh"] (o bit de execução se perde em checkouts no
#   Windows).
set -euo pipefail

if [ "$#" -ne 2 ]; then
  echo "uso: $0 <curso> <N>" >&2
  exit 2
fi

curso="$1"
n="$2"
raiz="$(cd "$(dirname "$0")/.." && pwd)"
cd "$raiz"

dir_lab="laboratorios/$curso/etapa-$n"
dir_cen="projetos/$curso/cenarios/etapa-$n"
compose="$dir_cen/compose.yaml"
correcao="$dir_lab/correcao-referencia.yaml"
verificar="$dir_cen/verificar.sh"
projeto="lab-$curso-$n"

falhar() {
  echo "FALHA: $*" >&2
  exit 1
}

for arquivo in "$compose" "$verificar" "$correcao"; do
  [ -f "$arquivo" ] || falhar "arquivo não encontrado: $arquivo"
done

# 1. Build das imagens da etapa.
servicos=0
for dockerfile in "$dir_lab"/*/Dockerfile; do
  [ -f "$dockerfile" ] || continue
  pasta="$(dirname "$dockerfile")"
  servico="$(basename "$pasta")"
  [ -f "$pasta/VERSION" ] || falhar "sem VERSION em $pasta"
  versao="$(tr -d '[:space:]' < "$pasta/VERSION")"
  [ -n "$versao" ] || falhar "VERSION vazio em $pasta"
  imagem="ghcr.io/ricardoalves-dev/dev-hub-lab-$curso-etapa-$n-$servico:$versao"
  echo "==> build $imagem"
  docker build -t "$imagem" -f "$dockerfile" "laboratorios/$curso"
  servicos=$((servicos + 1))
done
[ "$servicos" -gt 0 ] || falhar "nenhum Dockerfile em $dir_lab/*/"

derrubar() {
  echo "==> derrubando o projeto $projeto"
  docker compose -f "$compose" -f "$correcao" -p "$projeto" down -v --remove-orphans || true
}
trap derrubar EXIT

# 2. Sem correção: o verificar precisa falhar.
export LAB_COMPOSE_ARGS="-f $compose -p $projeto"
echo "==> subindo sem correção"
# Na etapa com defeito o --wait pode falhar (um healthcheck que nunca passa, por exemplo);
# o que decide é o verificar, então aqui só avisamos.
if ! docker compose $LAB_COMPOSE_ARGS up -d --wait; then
  echo "aviso: 'up --wait' sem correção terminou com erro; seguindo para o verificar" >&2
fi
# Sem o ferramentas de pé o verificar falharia por outro motivo: isso não reproduz o chamado.
docker compose $LAB_COMPOSE_ARGS ps --status running --services | grep -qx ferramentas \
  || falhar "o serviço ferramentas não está rodando sem a correção: a pilha não subiu"
# PowerShell opcional, para testar também o verificar.ps1.
ps=""
if command -v pwsh >/dev/null 2>&1; then ps=pwsh
elif command -v powershell.exe >/dev/null 2>&1; then ps=powershell.exe
else echo "aviso: sem PowerShell (pwsh/powershell.exe); verificar.ps1 não será testado" >&2
fi
verificar_ps1="$dir_cen/verificar.ps1"
if [ -n "$ps" ]; then
  [ -f "$verificar_ps1" ] || falhar "arquivo não encontrado: $verificar_ps1"
fi

echo "==> verificar sem correção (precisa falhar com AINDA COM PROBLEMA)"
if saida="$(sh "$verificar" 2>&1)"; then
  printf '%s\n' "$saida"
  falhar "verificar.sh passou sem a correção: o chamado não reproduz o problema"
fi
printf '%s\n' "$saida"
printf '%s\n' "$saida" | grep -q "AINDA COM PROBLEMA" \
  || falhar "verificar.sh saiu com erro sem imprimir AINDA COM PROBLEMA: falha inesperada"
if [ -n "$ps" ]; then
  echo "==> verificar.ps1 sem correção (precisa falhar com AINDA COM PROBLEMA)"
  if saida="$("$ps" -NoProfile -ExecutionPolicy Bypass -File "$verificar_ps1" 2>&1)"; then
    printf '%s\n' "$saida"
    falhar "verificar.ps1 passou sem a correção"
  fi
  saida="$(printf '%s\n' "$saida" | tr -d '\r')"
  printf '%s\n' "$saida"
  printf '%s\n' "$saida" | grep -q "AINDA COM PROBLEMA" \
    || falhar "verificar.ps1 saiu com erro sem imprimir AINDA COM PROBLEMA"
fi

# Roda um comando até passar (até 10 tentativas, 1 s entre elas); o status é o da última.
com_tentativas() {
  local i=1
  until "$@"; do
    [ "$i" -lt 10 ] || return 1
    i=$((i + 1))
    sleep 1
  done
}

# 3. Com a correção de referência: o verificar precisa passar.
export LAB_COMPOSE_ARGS="-f $compose -f $correcao -p $projeto"
echo "==> subindo com a correção de referência"
docker compose $LAB_COMPOSE_ARGS up -d --wait || falhar "'up --wait' com a correção terminou com erro"
echo "==> verificar com correção (precisa passar)"
com_tentativas sh "$verificar" || falhar "verificar.sh falhou com a correção de referência"
if [ -n "$ps" ]; then
  echo "==> verificar.ps1 com correção (precisa passar)"
  saida="$(com_tentativas "$ps" -NoProfile -ExecutionPolicy Bypass -File "$verificar_ps1" 2>&1)" \
    || { printf '%s\n' "$saida"; falhar "verificar.ps1 falhou com a correção de referência"; }
  saida="$(printf '%s\n' "$saida" | tr -d '\r')"
  printf '%s\n' "$saida"
  printf '%s\n' "$saida" | grep -qx "OK" || falhar "verificar.ps1 não imprimiu OK"
fi

echo "==> etapa $n de $curso: OK"
