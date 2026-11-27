# Projeto final: Task Manager API

## Visão geral

Uma API REST simples de gerenciamento de tarefas, totalmente containerizada com Docker. O foco **não é a complexidade da aplicação em si**, mas a **qualidade da configuração Docker** ao redor dela.

---

## Linguagem livre

O objetivo deste projeto é praticar Docker, não aprender a escrever uma API. Por isso **a linguagem e o framework da API são escolha sua**: Node.js, Python, Go, Java, PHP, Ruby, .NET ou o que você já usa no dia a dia.

O que não muda, qualquer que seja a stack:

- os endpoints e o comportamento descritos em "Requisitos funcionais";
- o banco **PostgreSQL**;
- todos os "Requisitos Docker".

Algumas etapas citam coisas como "manifesto de dependências" ou "migration". Use o equivalente da sua stack. Por exemplo: `package.json` no Node, `requirements.txt` ou `pyproject.toml` no Python, `go.mod` no Go, `pom.xml` no Java. Para criar a tabela, vale uma ferramenta de migration (Prisma, Knex, Alembic, Flyway, golang-migrate…) ou um script SQL executado na inicialização.

---

## Requisitos funcionais da aplicação

A API deve expor os seguintes endpoints:

| Método | Rota | Descrição |
|---|---|---|
| `GET` | `/tasks` | Lista todas as tarefas |
| `POST` | `/tasks` | Cria uma nova tarefa |
| `PUT` | `/tasks/:id` | Atualiza uma tarefa |
| `DELETE` | `/tasks/:id` | Remove uma tarefa |
| `GET` | `/health` | Healthcheck da aplicação |

As tarefas devem ser persistidas em um banco de dados relacional (**PostgreSQL**).

---

## Requisitos Docker

### 1. Dockerfile da aplicação
- Utilizar **multi-stage build** (separar build do runtime)
- Imagem final baseada em uma imagem **slim ou alpine** (ou equivalente mínima da sua stack, como `distroless`)
- **Não rodar o processo como root** dentro do container
- Usar um **`.dockerignore`** adequado para não copiar arquivos desnecessários
- As instruções devem estar ordenadas para **aproveitar ao máximo o cache de layers**

### 2. Docker Compose
- Orquestrar os serviços: **aplicação + banco de dados**
- Usar **variáveis de ambiente via arquivo `.env`** (sem credenciais escritas direto no arquivo do Compose: `compose.yaml`, ou `compose.yml`/`docker-compose.yml`). A senha do banco pode ficar no `.env` ou num **secret do Compose** (arquivo montado em `/run/secrets/`, lido com `POSTGRES_PASSWORD_FILE`); as duas formas são aceitas. Se usar o secret, documente no `README.md` e no `.env.example` como criar o arquivo, e mantenha-o fora do Git (no `.gitignore`).
- Configurar **healthcheck** no serviço do banco de dados
- O serviço da aplicação deve aguardar o banco estar saudável antes de subir (`depends_on` com `condition`)
- Expor apenas as portas **estritamente necessárias** ao host

### 3. Volumes
- O banco de dados deve usar um **named volume** para persistir os dados
- Os dados não devem ser perdidos ao executar `docker compose down` (sem a flag `-v`)

### 4. Networks
- Criar uma **rede customizada** (não usar a rede default do Compose)
- O banco de dados **não deve ser acessível diretamente** pelo host (sem port binding do PostgreSQL)

### 5. Boas práticas gerais
- O projeto deve subir completamente com um **único comando**: `docker compose up`
- O repositório deve conter um **`README.md`** com instruções claras de como executar o projeto
- Nenhuma credencial ou secret deve estar versionada no repositório

---

## Roadmap de implementação

Checklist para implementar o projeto de forma incremental, uma etapa por vez, até cobrir todos os requisitos acima. Os checkboxes são o seu progresso: a skill `/avaliar-projeto` marca os de uma etapa quando ela estiver 100% atendida.

### Etapa 1 — Estrutura inicial da aplicação
- [ ] Inicializar o projeto com o gerenciador de dependências da sua linguagem (manifesto de dependências versionado, ex.: `package.json`, `pyproject.toml`, `go.mod`)
- [ ] Definir uma estrutura de pastas que separe rotas/handlers, regras de negócio e acesso ao banco
- [ ] Escolher e configurar um framework HTTP e um driver ou ORM do PostgreSQL, declarados no manifesto de dependências

### Etapa 2 — Modelagem de dados
- [ ] Definir o schema da tabela `tasks` (id, título, descrição, status, timestamps)
- [ ] Criar a migration ou o script de schema que cria a tabela `tasks`, versionado no repositório
- [ ] Configurar a conexão com o PostgreSQL via variáveis de ambiente (sem credenciais no código)

### Etapa 3 — Endpoints da API
- [ ] Implementar `GET /health` (healthcheck da aplicação)
- [ ] Implementar `GET /tasks` (listar tarefas)
- [ ] Implementar `POST /tasks` (criar tarefa)
- [ ] Implementar `PUT /tasks/:id` (atualizar tarefa)
- [ ] Implementar `DELETE /tasks/:id` (remover tarefa)
- [ ] Validar entradas e tratar erros (404, 400, etc.)

### Etapa 4 — Dockerfile da aplicação
- [ ] Criar `Dockerfile` com **multi-stage build** (estágio de build separado do runtime)
- [ ] Usar imagem final **slim/alpine** (ou equivalente mínima)
- [ ] Configurar **usuário não-root** para rodar o processo
- [ ] Criar `.dockerignore` (dependências instaladas localmente, `.git`, `.env`, `secrets/` se usar secrets do Compose, artefatos de build etc.)
- [ ] Ordenar as instruções do Dockerfile para **maximizar o cache de layers** (arquivos de manifesto de dependências copiados e dependências instaladas antes do código-fonte)

### Etapa 5 — Variáveis de ambiente e secrets
- [ ] Criar arquivo `.env.example` documentando as variáveis necessárias
- [ ] Garantir que `.env` está no `.gitignore` (nenhuma credencial versionada)
- [ ] Se usar secret do Compose: manter o arquivo do secret fora do Git (no `.gitignore`) e documentar no `README.md` e no `.env.example` como criá-lo

### Etapa 6 — Docker Compose: banco de dados
- [ ] Adicionar serviço PostgreSQL usando variáveis do `.env` (ou `POSTGRES_PASSWORD_FILE` com secret do Compose)
- [ ] Configurar **named volume** para persistência dos dados
- [ ] Configurar **healthcheck** do banco de dados
- [ ] Garantir que o PostgreSQL **não** exponha porta para o host

### Etapa 7 — Docker Compose: aplicação e rede
- [ ] Adicionar serviço da aplicação usando o Dockerfile criado
- [ ] Configurar `depends_on` com `condition: service_healthy` apontando para o banco
- [ ] Criar **rede customizada** e conectar os serviços a ela
- [ ] Expor apenas a porta estritamente necessária da aplicação para o host

### Etapa 8 — Validação end-to-end
- [ ] Subir o projeto com `docker compose up` (comando único)
- [ ] Testar todos os endpoints (`/health` e o CRUD de `/tasks`) contra o container
- [ ] Confirmar que os dados persistem após `docker compose down` (sem `-v`)
- [ ] Confirmar que o processo da aplicação não roda como root (`docker compose exec <serviço> whoami` ou `id`)
- [ ] Confirmar que o PostgreSQL não é acessível diretamente pelo host

### Etapa 9 — Documentação final
- [ ] Atualizar este `README.md` com instruções claras de execução (pré-requisitos, `.env`, comando de subida, exemplos de chamadas aos endpoints)
- [ ] Revisar o repositório para garantir ausência de secrets versionados

---

## Como usar a avaliação

Este projeto traz uma skill do Claude Code em `.claude/skills/avaliar-projeto/`. Ela é um **avaliador**: lê os critérios deste README, identifica a stack que você escolheu e procura evidências concretas nos arquivos e nos commits do repositório. Ela **nunca escreve nem corrige código** por você.

Abra o Claude Code na pasta do projeto e use um dos modos:

```text
/avaliar-projeto
```

Avalia **só a primeira etapa pendente** do roadmap. Se 100% dos itens estiverem atendidos, marca os checkboxes dessa etapa neste README. Se faltar algo, não altera nada e diz exatamente o que falta e quais são os próximos passos.

```text
/avaliar-projeto completo
```

Avalia **todas as etapas e todos os requisitos** deste README e gera um relatório geral. Nesse modo, **nenhum arquivo é alterado**, nem os checkboxes.

Dicas:

- Faça commits pequenos ao longo de cada etapa. A skill usa os commits como evidência.
- Rode `/avaliar-projeto` ao terminar cada etapa, antes de passar para a próxima.
- Você também pode pedir em linguagem natural, como "avalia se a etapa atual está concluída".

Bom desenvolvimento! 🚀
