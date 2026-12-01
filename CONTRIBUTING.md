# Contribuindo com o Dev Hub

Guia para rodar o site localmente e adicionar cursos. Para a apresentação do projeto, veja o [README](README.md).

## Como rodar

Requer Node 22 ou mais recente (o CI usa Node 22).

```bash
npm ci          # instala as dependências
npm run dev     # servidor de desenvolvimento
npm test        # testes (vitest)
npm run check   # build + verificação de links quebrados no dist/
```

Outros scripts: `npm run build` (gera `dist/`) e `npm run preview`. O deploy roda no GitHub Actions (`.github/workflows/deploy.yml`) a cada push em `main`: `npm ci`, `npm test`, `npm run check` e publicação no GitHub Pages.

## Estrutura do repositório

```text
src/
  content.config.ts        # schemas das collections: cursos, aulas, trilhas, projetos
  content/
    cursos/<curso>/
      curso.yaml           # metadados do curso
      aulas/
        ambientacao.mdx    # aula de ambientação (sem nível/ordem)
        <nivel>/NN-slug.mdx
    trilhas/<trilha>.yaml  # trilhas de estudo
  components/              # Quiz, Evolucao, Callout, ...
  lib/                     # catálogo, quiz, zip do projeto (com testes em tests/)
  pages/                   # rotas, /progresso e downloads/<curso>-projeto-final.zip
projetos/<curso>/          # projeto final do curso (vira página e .zip)
laboratorios/              # só em cursos com projeto em formato de laboratório
  testar-etapa.sh          # testa uma etapa de ponta a ponta
  <curso>/
    comum/                 # arquivos compartilhados entre etapas (servidor, entrypoint, chamado-ajustes.md)
    etapa-N/<servico>/     # Dockerfile + VERSION de cada imagem publicada
    etapa-N/correcao-referencia.yaml
scripts/check-links.mjs    # falha se algum href/src interno do build não resolver
docs/referencias/          # material de origem, só local (ignorado pelo Git)
```

## Como adicionar um curso

### 1. Pasta e `curso.yaml`

Crie `src/content/cursos/<curso>/curso.yaml`. O nome da pasta é o id do curso. Todos os campos abaixo são obrigatórios, exceto `docOficial`:

```yaml
titulo: "Docker"
icone: "🐳"
cor: "#1D63ED"            # hex #RRGGBB
resumo: "..."
esforco: "≈ 15 h"
docOficial:               # opcional
  titulo: "Documentação oficial do Docker"
  url: "https://docs.docker.com/"
prerequisitos:
  cursos: []              # ids de outros cursos
  conhecimentos:
    - "Git básico"
```

### 2. Aulas e IDs

- `src/content/cursos/<curso>/aulas/ambientacao.mdx`: aula inicial (opcional).
- `src/content/cursos/<curso>/aulas/<nivel>/NN-slug.mdx`, com `<nivel>` em `basico`, `medio` ou `avancado` e `NN` o número de ordem (`01`, `02`, ...).
- O ID da aula é `<curso>/<nivel>/<slug>` (ex.: `docker/medio/networks` para `medio/02-networks.mdx`); a ambientação é `<curso>/ambientacao`. Os IDs são usados no progresso, no `<Quiz id>` e no `<Evolucao de>`, então não os renomeie depois de publicados.
- Frontmatter obrigatório: `titulo`, `resumo` e `duracao` (ex.: `"20 min"`).

### 3. Formato da aula

O público já programa: não explique terminal, variável ou HTTP básico; declare o que é pré-requisito no `curso.yaml`. Ordem das seções:

**Problema → Conceito → Analogia** (quando ajuda) **→ Diagrama** (quando ajuda) **→ Exemplo real** (código executável) **→ Resumo → Como dizer numa reunião** (opcional, `<NaReuniao>`) **→ Quiz**.

Regras:

- Os headings começam em `##`; o h1 é o `titulo` do frontmatter.
- O quiz vem depois do Resumo, sem heading `## Quiz` (o componente já tem título).
- Comandos e arquivos devem funcionar como escritos. Nos exemplos: portas de banco em `127.0.0.1`, nunca secrets reais, `.env` fora do Git.
- A última aula de cada nível fecha com uma retrospectiva: o que você domina agora e o que o próximo nível melhora.
- Links internos nas aulas são relativos à URL da aula (`/cursos/<curso>/<nivel>/<slug>/`), nunca com `/dev-hub/`: `../outra-aula/` no mesmo nível, `../../medio/volumes/` em outro nível, `../../ambientacao/` ou `../../projeto/` a partir de um nível, e `../basico/<slug>/` ou `../projeto/` a partir da ambientação. O `npm run check` resolve esses links e acusa os quebrados.

Importe os componentes no topo do MDX (o caminho relativo depende da profundidade; em `aulas/<nivel>/`):

```mdx
import Callout from "../../../../../components/Callout.astro";
import Evolucao from "../../../../../components/Evolucao.astro";
import NaReuniao from "../../../../../components/NaReuniao.astro";
import Quiz from "../../../../../components/Quiz.astro";
```

### 4. Componentes

**`<Callout tipo="dica|atencao|nunca">`** destaca um aviso no texto.

**`<Evolucao>`** é obrigatório sempre que a aula substitui uma prática ensinada antes, mostrando o ganho concreto (tempo, tamanho, segurança, reprodutibilidade). `de` é o ID da aula onde a prática original foi ensinada; o conteúdo interno descreve o ganho:

```mdx
<Evolucao
  de="docker/basico/primeiro-dockerfile"
  antes="Dockerfile sem USER: o processo roda como root"
  agora="USER node antes do CMD: o processo roda sem privilégios"
>
O que se ganha com a troca.
</Evolucao>
```

**`<NaReuniao frases={[...]} mitos={[...]} />`** é uma seção opcional, logo antes do `<Quiz>` (sem heading; o componente já tem título), com frases prontas para usar numa reunião de trabalho. `frases` é obrigatório e deve ter de 2 a 4 itens; `mitos` é opcional, com até 3 itens `{ mito, verdade }`. O build falha se esses limites forem violados:

```mdx
<NaReuniao
  frases={[
    "O serviço responde, mas a latência subiu: vamos checar DNS antes de culpar a aplicação.",
    "Essa porta está filtrada no firewall, não fechada no servidor.",
  ]}
  mitos={[
    { mito: "Se o ping funciona, a aplicação está no ar.", verdade: "O ping só prova que há rota ICMP até o host." },
  ]}
/>
```

**`<Quiz id="<id da aula>" perguntas={[...]} />`** fecha a aula. Cada pergunta tem `enunciado` e `alternativas` com `texto`, `explicacao` (em todas) e `correta: true` em exatamente uma. O build valida isso e falha se estiver errado. Use 3 a 4 perguntas, varie a posição da correta, não faça a correta sempre a mais longa e use distratores plausíveis (erros reais):

```mdx
<Quiz
  id="docker/basico/imagens-containers-registry"
  perguntas={[
    {
      enunciado: "Pergunta?",
      alternativas: [
        { texto: "Errada.", explicacao: "Por que está errada." },
        { texto: "Certa.", correta: true, explicacao: "Por que está certa." },
        { texto: "Outra errada.", explicacao: "Por que está errada." },
      ],
    },
  ]}
/>
```

### 5. Trilhas

Para incluir o curso numa trilha, adicione o id dele em `cursos` de `src/content/trilhas/<trilha>.yaml` (ou crie uma nova trilha):

```yaml
titulo: "Backend & DevOps"
resumo: "..."
cursos:
  - docker
```

### 6. Projeto final

Crie `projetos/<curso>/` com:

- `README.md`: escopo, requisitos e roadmap em etapas (fonte de verdade do progresso). É renderizado em `/cursos/<curso>/projeto/`.
- `CLAUDE.md`: orientação curta para o assistente, apontando para o README e para a skill de avaliação.
- `.claude/skills/avaliar-projeto/SKILL.md`: skill `/avaliar-projeto` que audita o progresso do aluno sem implementar nada.

O build gera sozinho `downloads/<curso>-projeto-final.zip` com esses arquivos para toda pasta de `projetos/` que tenha `README.md`. O `.gitattributes` força LF nesses arquivos para o zip sair igual no Windows e no CI.

Projetos em formato de laboratório (como o de Redes) acrescentam `cenarios/` e `diagnosticos/`, que também vão no zip. Veja a seção "Como criar um laboratório".

### 7. Verificar

Rode `npm test && npm run check`. O build valida os schemas e os quizzes, e o `check` falha se houver link quebrado.

## Como criar um laboratório

Um laboratório é um projeto final em que o aluno diagnostica chamados em vez de construir algo. Cada etapa é um chamado com um cenário em Docker Compose, uma causa escondida e uma correção que o aluno escreve. O curso de Redes é o exemplo.

### Layout

```text
projetos/<curso>/
  README.md, CLAUDE.md, .claude/skills/avaliar-projeto/SKILL.md
  diagnosticos/MODELO.md              # modelo do relatório de cada etapa
  cenarios/etapa-N/
    CHAMADO.md                        # sintoma, comportamento esperado e ajustes permitidos
    compose.yaml                      # o cenário; usa imagens do GHCR com tag fixa
    verificar.sh, verificar.ps1       # imprimem OK ou AINDA COM PROBLEMA
laboratorios/<curso>/
  comum/                              # código e scripts usados por várias etapas
  etapa-N/<servico>/Dockerfile        # uma pasta por imagem
  etapa-N/<servico>/VERSION           # tag publicada da imagem
  etapa-N/correcao-referencia.yaml    # a correção do autor, usada só nos testes
```

As imagens se chamam `ghcr.io/ricardoalves-dev/dev-hub-lab-<curso>-etapa-N-<servico>:<VERSION>`. O contexto de build é `laboratorios/<curso>`, então os Dockerfiles podem usar `COPY comum/...`. Use `ENTRYPOINT ["sh","/app/entrypoint.sh"]`, porque o bit de execução se perde em checkouts no Windows.

### Regra: nada legível no zip

O zip e o `compose.yaml` não podem revelar o defeito nem a resposta: o defeito mora dentro da imagem, e o aluno o descobre com ferramentas. O teste `tests/laboratorio.test.ts` varre o conteúdo dos arquivos de `projetos/<curso>/` (menos `README.md` e `SKILL.md`) atrás de palavras proibidas (`PALAVRAS_PROIBIDAS` em `src/lib/laboratorio.ts`, como "defeito", "bug", "errado", "gabarito" e o IP de loopback) e confere que toda imagem tem tag fixa (nunca `latest`) igual ao `VERSION` da pasta correspondente. Comentários e nomes de variáveis também contam como vazamento, então escreva-os como se o aluno fosse ler.

### Ajustes neutros

A lista de ajustes permitidos é a mesma em todos os chamados (`laboratorios/<curso>/comum/chamado-ajustes.md`), para que ela não denuncie qual é o problema: `HOST`, `PORT`, `CORS_ORIGENS` e `LOG_LEVEL` no servidor da API, mais arquivos de configuração (nginx, CoreDNS, firewall) montados como config inline do Compose. A variável `MODO` só pode aparecer nos Dockerfiles, nunca no `compose.yaml`. Como caminhos relativos num `-f` extra resolvem a partir da pasta do primeiro `-f`, as correções não montam arquivos por caminho: o conteúdo vai inline, em `configs:` com `content:` (Compose 2.23 ou mais novo).

### Scripts de verificação

- `verificar.sh` é POSIX `sh` (sem recursos de bash) e usa `docker compose $LAB_COMPOSE_ARGS exec -T ferramentas ...`. Imprime `OK` (saída 0) ou `AINDA COM PROBLEMA` (saída diferente de 0). O contrato completo da variável `LAB_COMPOSE_ARGS` está no cabeçalho de `laboratorios/testar-etapa.sh`.
- `verificar.ps1` faz o mesmo no PowerShell e precisa ser salvo em UTF-8 **com BOM**, para o Windows PowerShell 5.1 ler os acentos.
- Sem a correção, o cenário precisa manter o serviço `ferramentas` rodando, para uma pilha quebrada não contar como "problema reproduzido".
- Em chamados de pentest (como os do curso de Autenticação), o `verificar` repete o ataque e só imprime `OK` quando ele deixa de funcionar. Chaves e certificados que o laboratório commita de propósito são só do laboratório e nunca valem fora dele.

### Testar uma etapa

```bash
bash laboratorios/testar-etapa.sh <curso> <N>     # ex.: bash laboratorios/testar-etapa.sh redes 1
```

O script faz o build local das imagens da etapa, sobe o cenário e exige que o `verificar` falhe, sobe de novo com `correcao-referencia.yaml` e exige que passe, e sempre derruba tudo no fim. Se houver PowerShell, roda o `verificar.ps1` também. No Git Bash do Windows, prefixe com `MSYS_NO_PATHCONV=1` os comandos que levam caminhos absolutos de dentro do contêiner; sem isso o MSYS converte o caminho.

### Publicação das imagens

O workflow `.github/workflows/laboratorios.yml` descobre os cursos, as etapas e os serviços pelas pastas `laboratorios/<curso>/etapa-*/<servico>/Dockerfile` (matrix dinâmica com curso e etapa), então uma etapa nova, ou um curso novo com laboratório, não exige mudar o arquivo. Em pull request ele só testa cada etapa. Em push na `main`, depois dos testes, publica cada imagem no GHCR para `linux/amd64` e `linux/arm64`. Pontos de atenção:

- **Republicar:** a tag publicada é o conteúdo de `VERSION`. O workflow não sobrescreve uma tag que já existe no GHCR: ele registra no log que pulou a imagem. Para republicar, suba o `VERSION` e a tag no `compose.yaml`; o teste de imagens acusa se as duas divergirem.
- **Visibilidade:** pacotes novos no GHCR nascem privados. Depois da primeira publicação, torne cada pacote público manualmente (página do pacote, Package settings, Change visibility); senão o aluno não consegue baixar a imagem.
- **Certificados fixos:** a PKI da etapa 7 fica versionada em `laboratorios/redes/etapa-7/pki/`. Use o `gerar.sh` só se ela expirar ou se perder, e republique as imagens.

## Referências locais

`docs/referencias/` guarda material de origem (PDFs e textos extraídos) e é só local: está no `.gitignore` e não deve ser versionado.
