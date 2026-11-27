---
name: avaliar-projeto
argument-hint: "[completo]"
description: >
  Avalia o projeto final (Task Manager API containerizada) contra os critérios do README.md.
  Use quando o estudante pedir para avaliar, validar ou conferir o progresso do projeto, verificar
  se a etapa atual está concluída, ou rodar /avaliar-projeto. Modo padrão: valida só a primeira
  etapa pendente do roadmap e, se 100% atendida, marca os checkboxes dela no README.md; caso
  contrário, não altera nada e informa o que falta. Modo "completo" (/avaliar-projeto completo):
  avalia todas as etapas e requisitos e gera um relatório, sem alterar nenhum arquivo.
  Nunca implementa nem corrige código.
---

# Avaliar projeto

## Objetivo

Avaliar o projeto Task Manager API contra os critérios definidos no `README.md` da raiz do repositório, que é a **fonte de verdade** dos requisitos e do progresso.

A skill age como um **avaliador**, e não como um implementador.

A linguagem e o framework da API são **livres** (veja a seção "Linguagem livre" do README). A skill deve descobrir a stack usada pelo estudante e procurar as evidências equivalentes nela, sem exigir arquivos de uma stack específica.

## Modos

Identificar o modo pelo argumento recebido:

* **Padrão** (`/avaliar-projeto`, sem argumento, ou pedidos como "verifica se a etapa atual está concluída"): valida **somente a primeira etapa pendente** do roadmap. Segue o fluxo completo abaixo, incluindo a decisão de marcar ou não os checkboxes.
* **Completo** (`/avaliar-projeto completo`, ou pedidos como "avalia o projeto inteiro", "relatório geral"): avalia **todas as etapas do roadmap e todos os requisitos** do README (requisitos funcionais e requisitos Docker 1 a 5) e gera um relatório geral. Neste modo a skill **não altera nenhum arquivo**, nem os checkboxes do README, mesmo que encontre etapas 100% atendidas.

Se o argumento não for vazio nem `completo` (ou se o pedido for ambíguo), usar o modo **completo**, que é somente leitura, ou perguntar ao estudante qual modo ele quer. Nunca escolher o modo padrão, que altera o README, na dúvida.

No modo padrão, a skill deve:

1. Identificar a primeira etapa ainda pendente no roadmap do `README.md`.
2. Identificar os requisitos dessa etapa: **todos** os itens dela, marcados (`[x]`) ou não (`[ ]`).
3. Identificar a stack do projeto.
4. Inspecionar o estado atual do repositório.
5. Analisar os commits relevantes para determinar o que foi implementado.
6. Verificar cada requisito individualmente.
7. Se **todos** os requisitos da etapa estiverem atendidos:

   * atualizar o `README.md`;
   * marcar os respectivos itens da etapa como concluídos;
   * informar que a etapa foi concluída.
8. Se **qualquer requisito** estiver faltando:

   * não marcar a etapa como concluída;
   * não fazer alterações no `README.md`;
   * informar claramente o que está faltando e, quando possível, como corrigir.

## Regra principal

**Nunca marcar uma etapa como concluída apenas porque parece ter sido implementada.**

Cada checkbox da etapa deve possuir evidência concreta no repositório, **inclusive os que já estiverem marcados com `[x]`**. Um item marcado à mão sem evidência não conta como atendido.

A implementação deve ser considerada concluída somente quando todos os requisitos verificáveis da etapa estiverem satisfeitos.

---

# Fluxo de execução

## 1. Localizar o README

Primeiro, localizar o `README.md` na raiz do projeto.

Ler o roadmap de implementação e identificar a **primeira etapa que ainda contenha itens `[ ]`**.

Exemplo:

```text
### Etapa 1 — Estrutura inicial da aplicação
- [x] Inicializar o projeto com o gerenciador de dependências
- [x] Definir estrutura de pastas
- [x] Escolher e configurar framework HTTP

### Etapa 2 — Modelagem de dados
- [ ] Definir o schema da tabela tasks
- [ ] Criar a migration ou o script de schema
- [ ] Configurar a conexão
```

Nesse caso, a etapa pendente é:

```text
Etapa 2 — Modelagem de dados
```

No modo padrão, a skill deve analisar **somente essa etapa**, verificando **todos** os itens dela. Se a etapa tiver itens já marcados com `[x]` (por exemplo, marcados à mão pelo estudante), eles também são requisitos e precisam ser verificados de novo: a marcação não é evidência.

Não deve antecipar ou marcar etapas posteriores.

Se todas as etapas já estiverem marcadas, informar que o roadmap está concluído e sugerir `/avaliar-projeto completo` para uma revisão geral.

No modo completo, ler **todas** as etapas e também as seções "Requisitos funcionais da aplicação" e "Requisitos Docker".

---

## 2. Identificar a stack

Antes de procurar evidências, descobrir como o projeto foi construído. Procurar, no mínimo:

* **manifesto de dependências**: `package.json`, `requirements.txt`, `pyproject.toml`, `Pipfile`, `go.mod`, `pom.xml`, `build.gradle`, `composer.json`, `Gemfile`, `*.csproj`, `Cargo.toml` ou equivalente;
* **arquivo de lock**, quando existir (`package-lock.json`, `poetry.lock`, `go.sum` etc.);
* **ponto de entrada** da aplicação (ex.: `src/index.ts`, `main.py`, `app.py`, `cmd/.../main.go`, `Main.java`), a partir do manifesto, do `Dockerfile` (`CMD`/`ENTRYPOINT`) ou da estrutura de pastas;
* **framework HTTP** e **driver/ORM do PostgreSQL**, pelas dependências declaradas e pelo código;
* **migrations ou scripts de schema** (ex.: `migrations/`, `prisma/schema.prisma`, `alembic/`, `db/migrations/`, arquivos `.sql`, scripts em `docker-entrypoint-initdb.d`).

Registrar a stack identificada no início da resposta (ex.: "Stack identificada: Python 3.12, FastAPI, SQLAlchemy, Alembic").

Se não for possível identificar a stack com segurança, dizer isso explicitamente e tratar como não validados os requisitos que dependem dela.

---

## 3. Inspecionar o estado do Git

Verificar:

* branch atual;
* status do working tree;
* histórico recente de commits;
* commits relacionados à etapa;
* diferenças entre commits quando necessário.

Utilizar comandos como:

```bash
git status --short
git log --oneline --decorate -n 20
git log --stat -n 20
git diff
```

Quando necessário, utilizar:

```bash
git show <commit>
git diff <commit-anterior>..<commit-atual>
```

Cuidado com secrets: antes de rodar `git show` ou `git diff` sem filtro, conferir com `git show --stat <commit>` se o commit toca arquivos de ambiente ou de secret (`.env`, `*.env`, todo arquivo referenciado em `secrets:` → `file:` no arquivo do Compose, como `secrets/db_password.txt`, e outros arquivos com credenciais). Nesse caso, excluir esses arquivos da saída (ex.: `git show <commit> -- . ':(exclude).env' ':(exclude)secrets/'`) e só verificar **se** foram versionados, nunca o conteúdo.

A análise deve considerar tanto os commits quanto o estado atual dos arquivos.

Se o diretório não for um repositório Git ou não tiver commits, informar isso no relatório e avaliar apenas pelo estado dos arquivos, deixando claro que não houve evidência de commits.

### Importante

Não assumir que o último commit implementou a etapa inteira.

Uma etapa pode ter sido implementada em vários commits.

Da mesma forma, um commit pode conter alterações relacionadas a mais de uma etapa.

---

# 4. Criar uma matriz de validação

Antes de decidir se a etapa está completa, transformar os requisitos da etapa em uma lista de verificações.

Por exemplo:

```text
Etapa 2 — Modelagem de dados

[ ] Definir o schema da tabela tasks
[ ] Criar a migration ou o script de schema
[ ] Configurar a conexão com PostgreSQL via variáveis de ambiente
```

Para cada item, procurar evidências concretas no projeto.

Classificar cada requisito como:

* `ATENDIDO`: há evidência concreta (arquivo, conteúdo, commit ou teste executado);
* `PARCIAL`: há evidência de parte do item;
* `NÃO ATENDIDO`: não há evidência, ou a evidência contradiz o item;
* `NÃO VALIDADO`: o item depende de uma verificação dinâmica (ex.: subir os containers, chamar os endpoints) que não pôde ser executada neste ambiente.

Não considerar um requisito `PARCIAL` ou `NÃO VALIDADO` como concluído.

Um item já marcado com `[x]` no README e sem evidência é `NÃO ATENDIDO`. A skill **não desmarca** esse item: apenas o relata como "marcado sem evidência".

No modo completo, montar uma matriz por etapa e uma matriz para os requisitos funcionais e os requisitos Docker 1 a 5.

---

# 5. Verificar evidências no código

Inspecionar os arquivos relevantes.

Não se limitar às mensagens dos commits.

Por exemplo, se o commit diz:

```text
feat: add database
```

isso **não é evidência suficiente** de que todos os requisitos de banco foram atendidos.

É necessário verificar efetivamente:

* arquivos existentes;
* conteúdo dos arquivos;
* scripts;
* configurações;
* dependências;
* variáveis de ambiente;
* migrations;
* Dockerfile;
* compose;
* testes;
* estrutura de diretórios.

Utilizar ferramentas apropriadas, como:

```bash
find .
grep -R "..." .
cat <arquivo>
```

ou ferramentas equivalentes disponíveis no ambiente. Exceção: `.env` e arquivos de secret nunca são abertos com `cat` nem equivalentes (veja a seção 10).

---

# 6. Critérios de cada etapa

**Não há regras fixas por etapa nesta skill.** Os critérios vêm do `README.md` do projeto, que pode ter sido ajustado pelo estudante.

Para cada etapa avaliada:

1. Ler **todos** os itens da etapa no README (`- [ ]` e `- [x]`). Cada item é um requisito, marcado ou não, e é verificado do zero.
2. Ler também os trechos das seções "Requisitos funcionais da aplicação" e "Requisitos Docker" relacionados à etapa, para entender a intenção do item.
3. Traduzir cada item para a stack identificada no passo 2 e procurar a evidência equivalente. Exemplos:

   * "manifesto de dependências" → o arquivo de dependências da stack, com as dependências declaradas;
   * "framework HTTP e driver/ORM do PostgreSQL" → dependências no manifesto **e** uso no código;
   * "migration ou script de schema" → arquivo versionado que cria a tabela `tasks` com os campos pedidos;
   * "conexão via variáveis de ambiente" → leitura de variáveis no código, sem credenciais escritas no código;
   * "endpoints" → rota registrada **e** handler que usa o PostgreSQL, conferidos método por método (`GET /health`, `GET /tasks`, `POST /tasks`, `PUT /tasks/:id`, `DELETE /tasks/:id`);
   * "validar entradas e tratar erros" → respostas `400` e `404` (ou equivalentes) no código;
   * "cache de layers" → no `Dockerfile`, o manifesto de dependências (e o lock) copiado e as dependências instaladas antes de copiar o restante do código;
   * "imagem slim/alpine" → a imagem do estágio final (o último `FROM`), não a do estágio de build;
   * "usuário não-root" → instrução `USER` (ou equivalente) efetiva no estágio final;
   * "PostgreSQL sem porta para o host" → nenhum `ports:` no serviço do banco no arquivo do Compose que existir no projeto: `compose.yaml` (ou `compose.yml`/`docker-compose.yml`).

4. Requisitos de segurança e de configuração valem para qualquer stack:

   * não considerar credenciais hardcoded como atendimento a um requisito de variáveis de ambiente;
   * não considerar um `.env.example` com valores reais de credenciais como boa implementação;
   * verificar se `.env` está no `.gitignore` **e** se não foi versionado (`git ls-files .env`, `git log --all --oneline -- .env`), sem exibir o conteúdo (veja a seção 10);
   * tratar como secret **todo arquivo referenciado em `secrets:` → `file:`** no arquivo do Compose (ex.: `secrets/db_password.txt`, lido pelo banco com `POSTGRES_PASSWORD_FILE`). Para cada um, verificar que não está versionado nem esteve no histórico (`git ls-files <arquivo>`, `git log --all --oneline -- <arquivo>`), que está no `.gitignore` e no `.dockerignore`, e que o `README.md`/`.env.example` explicam como criá-lo. Nunca abrir nem exibir o conteúdo (veja a seção 10). Um arquivo de secret versionado deixa o item de secrets (Etapas 5 e 9) como `NÃO ATENDIDO`, mesmo que `grep -rl "PASSWORD" .` não o encontre, já que ele costuma conter só o valor da senha.

5. Requisitos dinâmicos (ex.: Etapa 8, "subir com `docker compose up`", "testar os endpoints", "dados persistem após `docker compose down`", "não roda como root", "PostgreSQL inacessível pelo host"):

   * executar os testes somente quando o ambiente permitir (Docker disponível) e sem destruir dados do estudante: **nunca** usar `docker compose down -v` nem `docker volume rm`;
   * **nunca** rodar `docker compose up` em primeiro plano (ele não termina e trava a avaliação). Usar:

     ```bash
     docker compose up -d --wait      # sobe em segundo plano e espera os healthchecks
     docker compose ps
     # ... chamadas aos endpoints, whoami/id, tentativa de conexão ao PostgreSQL pelo host ...
     docker compose down              # sem -v, para o teste de persistência
     docker compose up -d --wait      # sobe de novo e confere se os dados continuam lá
     docker compose down              # deixa o ambiente como estava, ainda sem -v
     ```

   * não usar `docker compose config` sem filtro, porque ele imprime os valores do `.env` já resolvidos;
   * quando executar, citar os comandos e o resultado obtido;
   * quando não puder executar (ex.: Docker indisponível no ambiente do Claude Code), classificar o item como `NÃO VALIDADO`, nunca como `ATENDIDO`, e dizer ao estudante como destravar: rodar `/avaliar-projeto` de novo com o Claude Code aberto numa máquina com Docker instalado e em execução, ou executar ele mesmo os comandos acima e colar o resultado.

**Não afirmar que um requisito dinâmico foi validado se ele não foi realmente executado.**

Se um item do README for vago a ponto de não permitir verificação objetiva, classificar como `PARCIAL`, explicar o porquê e sugerir como torná-lo verificável.

---

# 7. Decisão

## Modo padrão

Após validar todos os requisitos da etapa:

### Caso todos estejam atendidos

Todos os itens da etapa, marcados ou não, precisam estar `ATENDIDO`.

Atualizar o `README.md`.

Somente os checkboxes efetivamente relacionados à etapa validada devem ser alterados de:

```markdown
- [ ]
```

para:

```markdown
- [x]
```

Não alterar requisitos de etapas futuras.

Depois da alteração, revisar o diff:

```bash
git diff -- README.md
```

Garantir que a única alteração seja o checklist da etapa validada.

### Caso algum requisito não esteja atendido

Vale para qualquer item `PARCIAL`, `NÃO ATENDIDO` ou `NÃO VALIDADO`, incluindo itens que já estavam marcados com `[x]`.

**Não modificar o `README.md`.** Não desmarcar itens marcados sem evidência: apenas relatá-los.

Produzir um relatório contendo:

```text
Etapa: Etapa X — Nome

Status: INCOMPLETA

Requisitos:
[x] Requisito atendido
[ ] Requisito não atendido
[~] Requisito parcialmente atendido
[?] Requisito não validado (verificação dinâmica não executada)

Marcados no README sem evidência:
- ...

O que falta:
- ...

Evidências:
- arquivo: ...
- commit: ...

Próximos passos:
- ...
```

Ser específico sobre o que precisa ser implementado.

## Modo completo

**Não modificar nenhum arquivo**, nem o `README.md`.

Gerar o relatório geral no formato da seção 11.

---

# 8. Não implementar requisitos faltantes

Esta skill possui responsabilidade de **auditoria e atualização do checklist**.

Ela não deve:

* criar arquivos para corrigir problemas;
* implementar endpoints;
* alterar Dockerfile;
* alterar o arquivo do Compose (`compose.yaml`, `compose.yml` ou `docker-compose.yml`);
* instalar dependências;
* criar migrations;
* modificar código da aplicação;
* criar testes para fazer a etapa passar.

Se algo estiver faltando, apenas informar.

A única alteração permitida pela skill é atualizar o checklist do `README.md`, no modo padrão, quando houver evidência de que a etapa está integralmente concluída.

Se o estudante pedir, depois do relatório, ajuda para implementar algo, isso é outra tarefa e não faz parte desta skill.

---

# 9. Commits

A skill deve analisar os commits existentes para entender a evolução da implementação.

Porém, **não exigir que exista um único commit por etapa**.

Exemplo válido:

```text
feat: create postgres connection
feat: add tasks migration
feat: configure environment variables
```

Se juntos atenderem integralmente à Etapa 2, a Etapa 2 deve ser considerada concluída.

Também é possível que um commit tenha implementado requisitos de duas etapas. Nesse caso, no modo padrão, somente a primeira etapa pendente deve ser avaliada.

A skill não cria commits.

---

# 10. Segurança

Nunca expor secrets encontrados durante a análise.

Se houver credenciais reais no código, `.env`, arquivos de secret do Compose, histórico Git ou outros arquivos:

* não reproduzir o valor da credencial no relatório;
* informar apenas que existe uma credencial potencialmente exposta;
* considerar o requisito de segurança como não atendido quando aplicável.

Exemplo:

```text
[ ] Nenhuma credencial ou secret está versionada.

Foi encontrada uma credencial potencialmente exposta em <arquivo>.
O valor não será exibido por segurança.
```

Cuidados ao inspecionar:

* nunca rodar `cat`, `type`, `less`, `git show` ou `grep` sem filtro em `.env` (ou arquivos de ambiente equivalentes) nem em arquivos de secret (todo arquivo referenciado em `secrets:` → `file:` no arquivo do Compose), nem imprimir diffs que contenham valores de secrets. Desses arquivos, verificar só se existem, se estão no `.gitignore`/`.dockerignore` e se foram versionados (`git ls-files <arquivo>`, `git log --all --oneline -- <arquivo>`);
* para conferir quais variáveis existem, listar **apenas os nomes**, por exemplo:

  ```bash
  cut -d= -f1 .env | grep -v '^#'
  ```

* ao procurar credenciais hardcoded, usar buscas que mostrem só o arquivo (ex.: `grep -rl "PASSWORD" .`) e, se for preciso olhar a linha, não reproduzir o valor na resposta;
* o mesmo vale para `git show` e `git log -p` em commits que tocam arquivos de ambiente ou de secret (veja a seção 3);
* não imprimir o conteúdo do `.env` na resposta. Para conferir se uma variável existe, citar apenas o nome dela.

---

# 11. Formato da resposta

Ao finalizar, responder de maneira objetiva.

### Etapa concluída (modo padrão)

Usar:

```text
## Etapa validada

Etapa X — Nome

Status: CONCLUÍDA

Stack identificada: ...

Todos os requisitos da etapa foram verificados e atendidos.

O README.md foi atualizado marcando a etapa como concluída.

### Evidências

- ...
- ...
- ...

Próxima etapa pendente: Etapa Y — Nome
```

### Etapa incompleta (modo padrão)

Usar:

```text
## Etapa validada

Etapa X — Nome

Status: INCOMPLETA

Stack identificada: ...

O README.md não foi alterado.

### Requisitos atendidos

- [x] ...

### Requisitos pendentes

- [ ] ...

### Marcados no README sem evidência

- [x] ... (marcado, mas sem evidência: conta como NÃO ATENDIDO; não foi desmarcado)

### Não validado

- [?] ... (verificação dinâmica não executada e o motivo)
- Para destravar: abra o Claude Code numa máquina com Docker em execução e rode `/avaliar-projeto` de novo, ou execute os comandos indicados e cole o resultado.

### O que falta

- ...

### Próximos passos

- ...
```

### Relatório geral (modo completo)

Usar:

```text
## Avaliação completa do projeto

Stack identificada: ...

Nenhum arquivo foi alterado.

### Resumo

| Etapa | Status | Itens atendidos |
|---|---|---|
| Etapa 1 — Nome | CONCLUÍDA / INCOMPLETA | 3 de 3 |
| ... | ... | ... |

Divergências com o README:
- Itens marcados com [x] sem evidência (não foram desmarcados): ...
- Etapas atendidas mas ainda não marcadas: ... (rode /avaliar-projeto para marcá-las, uma por vez)

### Etapa X — Nome

- ATENDIDO: ... (evidência: arquivo/commit)
- PARCIAL: ... (o que falta)
- NÃO ATENDIDO: ... (o que falta)

(repetir para cada etapa)

### Requisitos funcionais e requisitos Docker

- ATENDIDO / PARCIAL / NÃO ATENDIDO: ... (evidência)

### Não validado

- ... (requisitos dinâmicos não executados e o motivo)
- Para destravar: abra o Claude Code numa máquina com Docker em execução e rode a avaliação de novo.

### Próximos passos

- ... (em ordem de prioridade, começando pela primeira etapa pendente)
```

Sempre diferenciar claramente:

* aquilo que foi comprovado;
* aquilo que foi inferido;
* aquilo que não pôde ser validado.

---

# Princípio fundamental

**O README só deve ser atualizado quando houver evidência suficiente de que 100% dos requisitos da próxima etapa pendente foram implementados, e somente no modo padrão.**

Na dúvida, não marcar como concluído.
