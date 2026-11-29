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

### 7. Verificar

Rode `npm test && npm run check`. O build valida os schemas e os quizzes, e o `check` falha se houver link quebrado.

## Referências locais

`docs/referencias/` guarda material de origem (PDFs e textos extraídos) e é só local: está no `.gitignore` e não deve ser versionado.
