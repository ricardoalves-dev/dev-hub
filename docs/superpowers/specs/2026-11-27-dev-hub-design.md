# Dev Hub — Design

Data: 2026-11-27
Status: aprovado pelo usuário (2026-11-27)

## 1. Intenção e o porquê

O **Dev Hub** é uma plataforma aberta e gratuita de cursos de programação, publicada no GitHub Pages. Qualquer pessoa pode usar, mas o público principal são **devs que já programam** e querem aprender um tema novo de forma completa, do básico ao avançado, até conseguirem usá-lo no dia a dia com conforto.

Os cursos são escritos pelo Claude. O que diferencia o Dev Hub de uma lista de tutoriais:

- **Ambientação primeiro.** Todo curso começa explicando por que o tema existe, que problema resolve e por que importa. Quando o tema tem documentação oficial, o link dela aparece explicitamente na ambientação.
- **Progressão explicada.** Os níveis são básico, médio e avançado. Quando um nível superior substitui algo feito antes, a aula diz o que era feito, o que muda e qual o ganho, com link para a aula original.
- **Projeto de conclusão avaliável.** Cada curso termina com um projeto definido por um `README.md` (escopo, requisitos e roadmap em etapas) e uma **skill do Claude Code** que audita o código do estudante contra esse README.
- **Ninguém se perde.** O estudante sempre sabe o que já concluiu, onde parou e o que vem a seguir, dentro de um curso e dentro de uma trilha.

Referência de qualidade e estilo: o material "🐳 Aprendizagem Docker e Containerização", em `docs/referencias/aulas-docker-original.pdf` (arquivo local, **fora do Git** via `.gitignore`, porque o repositório é público; 8 módulos com quizzes; extraia o texto com `pdftotext -layout`, que está disponível na máquina), e o repositório `sandbox-docker` em `C:\Users\ricar\Desktop\Projetos\sandbox-docker` (README do projeto e skill `.claude/skills/update-pending-task/SKILL.md`). O curso de Docker do Dev Hub **reorganiza, revisa e completa** esse PDF, reaproveitando analogias, diagramas, exemplos e quizzes. Não é para reescrever do zero.

## 2. Objetivos, não-objetivos e anti-objetivos

### Objetivos
1. Site estático bonito e fácil de navegar, publicado no GitHub Pages a partir do repositório `dev-hub`.
2. Modelo de conteúdo que torne barato adicionar um curso novo: escrever arquivos de conteúdo, sem mexer em layout.
3. Primeiro curso completo: **Docker**, com ambientação, básico, médio, avançado, quizzes e projeto final.
4. Trilhas e pré-requisitos ligando os cursos.
5. Progresso salvo no navegador, com exportar e importar.
6. Projeto final baixável (`.zip`) com README e skill de avaliação.

### Não-objetivos (v1)
- Contas de usuário, login ou sincronização entre dispositivos. A sincronização pode entrar depois sem refazer o site.
- Backend de qualquer tipo.
- Mais de um curso no lançamento. Os próximos entram um de cada vez.
- Busca textual (pode entrar depois, por exemplo com Pagefind).
- Internacionalização. O site é só em pt-BR.
- Placeholders do tipo "curso em breve" para cursos que não existem.

### Anti-objetivos (o que tornaria o projeto um fracasso mesmo funcionando)
- **Básico raso demais.** O público são devs, então o básico não ensina o que é um terminal ou uma variável. O que o curso supõe vai declarado nos pré-requisitos.
- **Lista de comandos sem contexto.** Toda aula parte de um problema.
- **Saltos de nível sem justificativa.** Se o estudante não entende por que a forma nova é melhor que a antiga, a progressão falhou.
- **Estudante perdido.** Se não fica óbvio onde parou e o que falta, o objetivo 5 falhou.
- **Skill que aprova sem evidência.** A skill nunca marca algo como concluído só porque parece implementado.

## 3. Restrições

- **Hospedagem:** GitHub Pages, só arquivos estáticos.
- **Repositório:** `dev-hub` na conta GitHub `ricardoalves-dev`, público. O site fica em `https://ricardoalves-dev.github.io/dev-hub/`, então todos os links precisam respeitar o base path `/dev-hub`.
- **Idioma:** pt-BR em todo o conteúdo e na interface.
- **Persistência:** apenas `localStorage`. Toda leitura e escrita fica protegida por `try/catch`, e o site funciona normalmente se o storage estiver indisponível (só não guarda progresso).
- **`gh` CLI não está instalado** nesta máquina. Criar o repositório no GitHub exige instalar o `gh` ou que o usuário crie o repositório pela interface web. O builder resolve isso na hora, sem bloquear o trabalho local.
- **Commits:** convenção do usuário (Conventional Commits em português, atômicos), como no histórico do `sandbox-docker`.

## 4. Abordagens consideradas

| Abordagem | Ganho | Custo | Decisão |
|---|---|---|---|
| **Astro + conteúdo em Markdown/MDX** | Adicionar curso = escrever conteúdo; visual totalmente sob controle; componentes para quiz, evolução e progresso; zip gerado no build; site rápido | Depende de Node e de um passo de build (GitHub Actions) | ✅ **Escolhida pelo usuário** |
| VitePress | Menu, busca e dark mode prontos | Cara de "site de documentação"; trilhas, progresso e uma home customizada exigem brigar com o tema | Descartada |
| HTML/JS puro, sem build | Zero ferramentas | Navegação, links entre cursos, zip e manutenção ficam todos manuais; não escala | Descartada |

## 5. O que foi decidido

### 5.1 Hierarquia de conteúdo

```
Trilha  →  Curso  →  Nível  →  Aula
                  └→ Projeto final
```

- **Trilha:** sequência ordenada de cursos (ex.: "Backend & DevOps": Docker → …). No lançamento existe **uma trilha** contendo Docker. *(Escolha do Claude: o nome exato da trilha fica a critério do builder; sugestão: "Backend & DevOps".)*
- **Curso:** tem ambientação, três níveis (básico, médio, avançado), quizzes e um projeto final.
- **Pré-requisitos de curso**, em dois grupos:
  - **Cursos do Dev Hub**, com link para o curso (e indicação de concluído, se o estudante já concluiu).
  - **Conhecimentos externos**, em texto livre (ex.: "usar o terminal", "noções de HTTP").
  Os pré-requisitos aparecem mesmo no nível básico, antes de o estudante começar. São **informativos, não bloqueantes**: o estudante pode começar mesmo sem tê-los. *(Escolha do Claude.)*

### 5.2 Formato de aula (herdado do material de Docker)

Cada aula segue, nesta ordem:

1. **Problema:** o cenário real que motiva a aula.
2. **Conceito:** a explicação.
3. **Analogia**, quando ajuda (receita e bolo, container de navio etc.).
4. **Diagrama em texto ou SVG**, quando a estrutura é mais fácil de ver do que de ler.
5. **Exemplo real** com código executável.
6. **Resumo** em poucos tópicos.

Componentes de conteúdo disponíveis dentro das aulas:

- **`<Evolucao>`**, o bloco "🔁 Evoluindo": antes fazíamos X (link para a aula onde X foi ensinado), agora fazemos Y, porque ganhamos Z. Obrigatório sempre que uma aula substitui uma prática ensinada antes.
- **`<Quiz>`**: perguntas de múltipla escolha com correção imediata e explicação de **cada** alternativa, certa ou errada. Fica ao fim de cada aula ou grupo de aulas, como no material original (um quiz por módulo).
- **Callouts** para dica, atenção e "nunca faça isso".

A ambientação é a primeira página do curso e sempre contém, quando existir, o **link da documentação oficial** em destaque.

### 5.3 Progressão e "o que aprender depois"

- Ao fim de cada nível há uma retrospectiva curta: o que você domina agora e o que o próximo nível vai melhorar.
- Ao fim do curso, a seção "O que aprender depois" aponta para o próximo curso da trilha (quando existir) e para tópicos externos.

### 5.4 Progresso do estudante

- **Unidade de progresso:** a aula. O estudante marca a aula como concluída com um botão no fim dela. O quiz não bloqueia a conclusão, mas guarda a melhor pontuação. *(Escolha do Claude.)*
- **Onde aparece:**
  - **Home:** "Continuar de onde parei" (última aula visitada e não concluída, ou a próxima aula depois da última concluída) e o progresso das trilhas.
  - **Página do curso:** barra de progresso do curso e de cada nível; aulas concluídas marcadas.
  - **Aula:** navegação anterior/próxima e indicador de posição no nível (ex.: "Aula 3 de 6 · Médio").
  - **Página da trilha:** cursos com status (não iniciado, em andamento, concluído).
- **Página `/progresso`:** exportar o progresso (download de `.json`), importar (upload de `.json`, com validação e confirmação antes de sobrescrever) e zerar.
- **Esquema do storage:** uma chave versionada (ex.: `devhub:progress:v1`) contendo aulas concluídas (id → data), melhor pontuação por quiz e última aula visitada. Os IDs de aula são estáveis (`curso/nivel/slug`) para que reorganizações futuras não apaguem o progresso.
- **O projeto final não é rastreado no site.** O progresso dele vive no README do repositório do estudante, com checkboxes marcados pela skill. O site só mostra o link para o projeto e o botão de download.

### 5.5 Projeto final e skill de avaliação

**Entrega ao estudante:** a página do projeto exibe o README renderizado e um botão **"Baixar projeto"** que entrega um `.zip` gerado no build, com:

```
docker-projeto-final/
├── README.md                          # escopo, requisitos, roadmap em etapas com checkboxes
├── CLAUDE.md                          # contexto mínimo apontando para o README
└── .claude/skills/avaliar-projeto/
    └── SKILL.md                       # skill de avaliação
```

A página também explica como usar: descompactar em uma pasta nova, rodar `git init`, implementar etapa por etapa e chamar `/avaliar-projeto` no Claude Code.

**A skill `avaliar-projeto`** segue o modelo da `update-pending-task` do `sandbox-docker`:

- **Modo padrão:** identifica a primeira etapa pendente do roadmap, monta uma matriz de validação (ATENDIDO / PARCIAL / NÃO ATENDIDO), busca evidências concretas em arquivos e commits, e só marca os checkboxes da etapa se 100% dos itens forem atendidos. Caso contrário, não altera nada e relata exatamente o que falta e como corrigir.
- **Modo `completo`** (`/avaliar-projeto completo`): avalia todos os requisitos do README e gera um relatório geral, **sem alterar nada**. *(Escolha do Claude: atende o pedido de "avaliar o fonte contra os critérios do README" como um todo, além da validação etapa por etapa.)*
- **Regras herdadas:** nunca implementa nem corrige código; nunca expõe secrets encontrados; diferencia o que foi comprovado, inferido e não validado; não afirma que um teste dinâmico passou se ele não foi executado.
- **Diferença em relação à `update-pending-task`:** as regras de cada etapa ficam escritas genericamente e são lidas do README do projeto, para que a skill continue válida se o estudante ajustar detalhes. As verificações específicas do curso (ex.: "multi-stage build", "usuário não-root") vêm do próprio README, não fixas na skill.

**Projeto final do Docker:** baseado no README do `sandbox-docker` (Task Manager API containerizada: Dockerfile multi-stage, Compose com healthcheck e `depends_on`, named volume, rede customizada, `.env`, banco sem porta exposta, subida com um único comando), mantendo o roadmap em 9 etapas.

**Linguagem livre (decidido pelo usuário):** o foco do curso é Docker, não escrever uma API. Por isso o README libera a **linguagem e o framework da API** (Node, Python, Go…). As etapas 1 a 3 (estrutura, modelagem e endpoints) são reescritas de forma agnóstica de linguagem, removendo referências específicas do `sandbox-docker` como TypeORM e `synchronize: true`. As etapas 4 a 9 (Docker) seguem as do `sandbox-docker`. A skill avalia pelos critérios do README e identifica a stack usada pelo estudante para procurar as evidências equivalentes (ex.: manifesto de dependências, ponto de entrada, migration ou script de schema). O pré-requisito externo correspondente é "saber criar uma API REST simples em alguma linguagem". As aulas usam Node como exemplo principal, como no material original, com Python aparecendo pontualmente, e explicam o que muda em outras stacks quando for relevante (ex.: o que copiar antes do código para aproveitar o cache).

### 5.6 Curso de Docker: mapeamento do material existente

O conteúdo parte do PDF fornecido e é reorganizado, revisado e completado pelo Claude:

| Seção | Conteúdo (a partir dos módulos originais) |
|---|---|
| **Ambientação** | Mód. 1: o problema "na minha máquina funciona", analogia do container de navio, VM vs. container, o que o Docker resolve. Link para `https://docs.docker.com/`. |
| **Básico** | Mód. 2–4: imagem, container e registry; primeiros comandos (`run`, `ps`, `logs`, `exec`, `-p`, `-d`); primeiro Dockerfile; camadas e cache; `.dockerignore`. |
| **Médio** | Mód. 5–7: volumes (os 3 tipos, quando usar cada um); networks; Docker Compose; variáveis de ambiente e `.env`; `depends_on` com healthcheck. Evoluções: `docker run` com muitas flags → Compose; container sem persistência → named volume; `depends_on` simples → `condition: service_healthy`. |
| **Avançado** | Mód. 8 e extras: tags fixas vs. `latest`; imagens slim/alpine; usuário não-root; secrets fora da imagem; multi-stage build; `ARG` vs. `ENV`; limites de recursos; ambiente de dev com bind mount vs. produção; limpeza (`prune`). Evoluções: Dockerfile de um estágio → multi-stage; `FROM node:latest` → versão fixa; rodar como root → `USER`. |
| **Projeto final** | Task Manager API (seção 5.5). |

Pré-requisitos do curso de Docker: usar o terminal; Git básico; noções de HTTP/API REST; saber criar uma API simples em alguma linguagem. Não há cursos do Dev Hub como pré-requisito.

### 5.7 Páginas do site

| Rota | Conteúdo |
|---|---|
| `/` | Hero com o nome Dev Hub e a proposta; "Continuar de onde parei"; trilhas; catálogo de cursos (cards com ícone, resumo, nível de esforço, progresso) |
| `/trilhas/<trilha>` | Descrição da trilha; cursos em sequência com status |
| `/cursos/<curso>` | Visão geral: resumo, pré-requisitos, link da doc oficial, níveis com suas aulas e progresso, projeto final |
| `/cursos/<curso>/ambientacao` | Ambientação |
| `/cursos/<curso>/<nivel>/<aula>` | Aula, com sumário lateral do curso, navegação anterior/próxima e botão "Concluir aula" |
| `/cursos/<curso>/projeto` | README do projeto renderizado, instruções de uso e botão de download |
| `/progresso` | Exportar, importar e zerar progresso |

### 5.8 Visual e UX

- Estético e fácil de usar: tipografia caprichada, bom contraste, blocos de código com destaque de sintaxe e botão de copiar.
- **Modo claro e escuro**, seguindo o sistema, com alternância manual.
- **Responsivo:** a leitura de aula no celular precisa ser confortável (sumário vira menu recolhível).
- Cada curso tem um ícone/emoji e uma cor de destaque definidos nos metadados.
- Acessibilidade básica: navegação por teclado, foco visível, contraste AA, quiz utilizável sem mouse.

### 5.9 Publicação

- GitHub Actions faz o build do Astro e publica no GitHub Pages a cada push na `main`.
- O `README.md` do repositório explica o projeto, como rodar localmente e **como adicionar um curso novo** (estrutura de pastas, metadados obrigatórios, uso de `<Evolucao>` e `<Quiz>`).

## 6. Deixado para o builder

- Estrutura exata de pastas do Astro e esquema das content collections (respeitando os metadados das seções 5.1 a 5.6).
- Biblioteca de destaque de sintaxe, fontes e paleta. A paleta precisa funcionar em claro e escuro.
- Formato exato de declaração dos quizzes (frontmatter, arquivo YAML ao lado ou props do componente MDX).
- Ferramenta de geração do `.zip` no build.
- Granularidade exata das aulas dentro de cada nível (quantas aulas, onde cortar), respeitando o mapeamento da seção 5.6.
- Nome da trilha inicial.
- Testes: no mínimo, testes da lógica de progresso (ler, gravar, exportar, importar, versão inválida, storage indisponível) e checagem de links internos no build.
