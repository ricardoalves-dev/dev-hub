# Dev Hub

**Cursos completos de programação, em português, para quem já programa.**

Cada curso vai do básico ao avançado, explica por que cada prática existe e termina com um projeto real, avaliado por uma skill do Claude Code.

👉 **Acesse: https://ricardoalves-dev.github.io/dev-hub/**

---

## Por que o Dev Hub

Tutorial é o que não falta na internet. Difícil é encontrar um caminho completo, que mostre **por que** as coisas são feitas assim e o que muda quando a prática evolui. O Dev Hub organiza esse caminho:

- **Começa pelo porquê.** Todo curso abre com uma ambientação: que problema a tecnologia resolve, por que ela existe e onde fica a documentação oficial.
- **Progressão explicada.** Os cursos têm três níveis: básico, médio e avançado. Quando uma aula substitui algo que você aprendeu antes, ela mostra o que era feito, o que passa a ser feito e o ganho concreto da troca.
- **Feito para devs.** O básico não perde tempo explicando o que é terminal ou variável. Cada curso lista o que você precisa saber antes de começar, com link quando o pré-requisito é outro curso do Dev Hub.
- **Prática de verdade.** As aulas trazem exemplos que funcionam como estão escritos e terminam com um quiz que explica cada alternativa, a certa e as erradas.
- **Projeto final avaliado.** O projeto tem escopo fechado num README e um roadmap em etapas. Uma skill do Claude Code audita o seu código contra esses critérios e diz o que falta, sem escrever o código por você.
- **Você não se perde.** O site marca as aulas concluídas, mostra o progresso por curso e por trilha e sabe onde você parou. Tudo fica no seu navegador, sem cadastro, e você pode exportar e importar o progresso para trocar de máquina.

## Cursos

| Curso | Nível | Esforço | Projeto final |
|---|---|---|---|
| 🐳 [Docker](https://ricardoalves-dev.github.io/dev-hub/cursos/docker/) | básico → avançado | ≈ 15 h | API REST de tarefas containerizada, na linguagem que você quiser |
| 🌐 [Redes e protocolos para devs](https://ricardoalves-dev.github.io/dev-hub/cursos/redes/) | básico → avançado | ≈ 12 h | Laboratório de diagnóstico: 8 chamados |
| 🔐 [Autenticação em APIs: cookies, sessões e JWT](https://ricardoalves-dev.github.io/dev-hub/cursos/autenticacao/) | básico → avançado | ≈ 12 h | Laboratório de diagnóstico e segurança: 8 chamados |

Outros cursos virão aos poucos.

### Trilhas

- **Backend & DevOps:** do container ao deploy, as ferramentas para empacotar, rodar e entregar serviços de backend com confiança. Hoje ela tem os cursos de Docker, de Redes e protocolos para devs e de Autenticação em APIs.

## Como é um curso: Docker

**Pré-requisitos:** usar o terminal no dia a dia, Git básico, noções de HTTP e APIs REST e saber criar uma API REST simples em alguma linguagem.

| Ambientação | Básico | Médio | Avançado |
|---|---|---|---|
| Por que o Docker existe | Imagens, containers e registry | Volumes | Imagens enxutas e tags fixas |
| | Primeiros comandos | Networks | Usuário não root e secrets |
| | Seu primeiro Dockerfile | Docker Compose | Multi-stage build |
| | Camadas, cache e `.dockerignore` | Variáveis de ambiente e `.env` | `ARG`, `ENV` e um Dockerfile para dev e prod |
| | | Healthcheck e `depends_on` | Limites de recursos e limpeza do ambiente |

**Projeto final:** você monta uma API de tarefas com PostgreSQL e Docker Compose, em 9 etapas. Ela vai do Dockerfile a secrets, volumes, redes e healthchecks. A linguagem é livre, porque o que está em avaliação é o Docker, não a API.

## Como funciona o projeto final

1. Na página do projeto, baixe o `.zip`. Ele traz o `README.md` com o escopo, um `CLAUDE.md` e a skill `avaliar-projeto`.
2. Descompacte numa pasta nova, inicie um repositório Git e desenvolva etapa por etapa, com commits pequenos.
3. Ao terminar cada etapa, abra o [Claude Code](https://claude.com/claude-code) na pasta e rode:

   ```text
   /avaliar-projeto            # audita a primeira etapa pendente e marca o checklist se tudo estiver certo
   /avaliar-projeto completo   # relatório de todas as etapas, sem alterar nenhum arquivo
   ```

A skill lê os critérios do README, identifica a stack que você escolheu e procura evidências nos arquivos e nos commits. Cada item recebe um de quatro status: atendido, parcial, não atendido ou não validado. Para os itens que faltam, ela aponta os próximos passos. Ela nunca implementa nada no seu lugar.

### Projeto em formato de laboratório

Os cursos de Redes e de Autenticação têm um projeto diferente: em vez de construir algo, você **diagnostica**. O `.zip` traz oito chamados, cada um com um cenário pronto em Docker Compose (`cenarios/etapa-N/`) que reproduz o sintoma na sua máquina, com as imagens baixadas do GHCR. Você investiga com ferramentas reais, escreve o relatório em `diagnosticos/etapa-N.md` e aplica a correção num `correcao.yaml`, que o Compose coloca por cima do `compose.yaml`. O script `verificar` do chamado diz se o problema sumiu. A causa não está escrita em nenhum arquivo do zip. A skill `/avaliar-projeto` sobe o cenário, descobre a causa por conta própria e confere se o seu relatório, os comandos citados e a correção a sustentam, sem nunca revelar a causa nem sugerir a correção.

No curso de Autenticação, três dos oito chamados são de pentest: você primeiro reproduz e prova o ataque no relatório e só depois fecha a brecha, e o `verificar` repete o ataque para confirmar que ele não funciona mais.

## Seu progresso

O progresso fica no `localStorage` do seu navegador. Não há conta, servidor nem rastreamento.

- A página inicial mostra um atalho para continuar da última aula que você abriu.
- Cada curso e cada trilha mostram a sua barra de progresso, e as aulas concluídas ficam marcadas.
- Na página **Meu progresso** você vê o que concluiu em cada curso e a nota média dos quizzes, e exporta o progresso em JSON para importar em outro navegador ou máquina.

Limpar os dados do navegador apaga o progresso, então exporte de vez em quando.

## Sobre o conteúdo

Os cursos são escritos com o Claude. Os comandos das aulas de Docker foram executados no Docker Engine 28 para conferir que funcionam como descritos. Achou um erro ou tem uma sugestão? Abra uma [issue](https://github.com/ricardoalves-dev/dev-hub/issues).

## Para quem quer contribuir

O site é estático, feito com [Astro](https://astro.build/), e é publicado no GitHub Pages a cada push na `main`. O [CONTRIBUTING.md](CONTRIBUTING.md) explica como rodar o site localmente, a estrutura do repositório e o passo a passo para adicionar um curso, com o formato das aulas, os quizzes e o projeto final.

```bash
npm ci && npm run dev
```
