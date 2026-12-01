# Curso de Autenticação e laboratório de segurança: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar o curso "Autenticação em APIs: cookies, sessões e JWT" (13 aulas) com um projeto final em formato de laboratório de diagnóstico (8 chamados: 5 de "não funciona" e 3 de pentest), cujos cenários rodam a partir de imagens no GHCR.

**Architecture:** Mesmo formato do curso de Redes, já em produção. Primeiro, a infraestrutura do laboratório (testes, workflow) deixa de ser presa a `redes` e passa a valer para qualquer `laboratorios/<curso>/`. Depois, um servidor Node comum com ajustes neutros de JWT e cookie serve de base aos 8 chamados. Por fim vêm o projeto `projetos/autenticacao/` e as aulas MDX.

**Tech Stack:** Astro 5, MDX, Vitest, Docker/Compose, GitHub Actions (buildx multi-arch), GHCR, Node 24 alpine + `jose` (servidor dos cenários), nginx, `nicolaka/netshoot`. Aulas: Node 24 + TypeScript rodando `.ts` direto, `jose`, hash de senha.

**Spec:** `docs/superpowers/specs/2026-11-29-curso-autenticacao-design.md`. O formato comum do laboratório está em `docs/superpowers/specs/2026-11-28-curso-redes-e-laboratorio-design.md`, seção "Formato comum: laboratório de diagnóstico".

**Branch:** `feature/curso-autenticacao`, criada a partir de `develop` (gitflow). A release `v1.2.0` não faz parte deste plano. Ela depende do autor.

## Global Constraints

- Tudo em português do Brasil, no formato de aula do `CONTRIBUTING.md`: Problema → Conceito → Analogia → Diagrama → Exemplo real → Resumo → `<NaReuniao>` → Quiz.
- Curso:
  - id `autenticacao`; título "Autenticação em APIs: cookies, sessões e JWT"; ícone 🔐; esforço `≈ 12 h`;
  - trilha `backend-devops`, depois de `redes`;
  - `prerequisitos.cursos: [redes]`; conhecimentos: `"Node.js com TypeScript no dia a dia"`.
- Código das aulas:
  - Node 24, com arquivos `.ts` executados por `node arquivo.ts` (remoção de tipos nativa). Por isso: `import type` para tipos, extensão `.ts` nos imports locais, sem `enum` nem `namespace`.
  - Biblioteca `jose` em versão exata fixada.
  - Sem framework: `node:http`, com uma nota de como fica no Express.
  - Todo comando e todo código das aulas foi executado de verdade, e a saída mostrada é a real. Nenhum dado pessoal ou IP real nas saídas.
- Nenhum arquivo em `projetos/autenticacao/` revela o defeito de um cenário. O `compose.yaml` tem de parecer correto. O teste de palavras proibidas vale também para este projeto.
- Toda correção é feita **sem alterar a imagem**, só com `cenarios/etapa-N/correcao.yaml`. Arquivos de configuração entram como configs inline do Compose (`configs: content:`, com `$$` para `$` literal), nunca por caminho.
- Imagens: `ghcr.io/ricardoalves-dev/dev-hub-lab-autenticacao-etapa-N-<servico>:<VERSION>`, versão `1.0.0`, `linux/amd64` + `linux/arm64`. As imagens de Redes já publicadas não podem ser regravadas.
- Ajustes neutros: todos os serviços Node usam o mesmo servidor comum, com a mesma lista de ajustes (Task 2), e todo `CHAMADO.md` traz a mesma lista.
- Toda etapa tem um serviço `ferramentas`, construído a partir do mesmo Dockerfile-base, com o mesmo kit em todas as etapas, para que o kit não sirva de pista.
- Portas publicadas no host entre `9080` e `9099`; sub-redes fixas, quando houver, em `172.29.0.0/16`. Nenhuma colide com o laboratório de Redes.
- `verificar.sh` em POSIX sh e `verificar.ps1` com BOM UTF-8, iguais no comportamento: imprimem `OK` (saída 0) ou `AINDA COM PROBLEMA` (saída ≠ 0), com o contrato `LAB_COMPOSE_ARGS` de `laboratorios/testar-etapa.sh`.
- `/avaliar-projeto` pode investigar o cenário, mas nunca revela a causa nem sugere a correção.
- `npm test && npm run check` passando ao fim de cada tarefa. Nas tarefas de chamado, também `bash laboratorios/testar-etapa.sh autenticacao N`.

## Review Focus

1. **Um chamado que só reproduz por um tempo.** Etapa 6: o token fixo do chamado tem de continuar sendo aceito sem a correção por anos, porque a tolerância é de 10 anos. Etapa 1: o `verificar` espera a validade passar e tem de passar com a correção. Teste: Task 8 exige `exp` do token ≤ data do commit e tolerância ≥ 315360000 s; Task 3 exige que a validade embutida seja ≤ 30 s.
2. **Correção que esconde o sintoma.** Sessão fixa no proxy (etapa 3) e troca do segredo (etapa 6). Teste: o `verificar` da etapa 3 chama as duas réplicas diretamente (Task 5), e a SKILL tem a regra "a correção remove a causa ou só o sintoma testado?" (Task 11).
3. **"Desligar a API" contando como correção num chamado de segurança.** Teste: os `verificar` das etapas 6, 7 e 8 exigem também login legítimo + `GET /api/perfil` = 200 (Tasks 8–10).
4. **Cookie `Secure` em HTTP.** Teste: a etapa 2 roda em HTTPS, e o `correcao-referencia.yaml` dela inclui `Secure` e passa (Task 4).
5. **Aluno no Windows ou no Mac com chip Apple.** Cada etapa tem `verificar.ps1` equivalente, e o `testar-etapa.sh` já roda os dois. O workflow publica arm64. Teste: os testes da Task 1 valem para todo curso com `cenarios/`.

---

### Task 1: Laboratório para qualquer curso

**Files:**
- Modify: `tests/laboratorio.test.ts`, `src/lib/laboratorio.ts`, `.github/workflows/laboratorios.yml`, `laboratorios/testar-etapa.sh` (só se precisar), `CONTRIBUTING.md` (seção "Como criar um laboratório")

**Interfaces:**
- Consumes: `imagensDoCompose`, `problemasDeImagem`, `PALAVRAS_PROIBIDAS` (já existem em `src/lib/laboratorio.ts`).
- Produces:
  - testes de repositório que rodam para cada `projetos/<curso>/` que tenha `cenarios/` (um `describe` por curso);
  - workflow cuja matriz traz `{curso, etapa}` (testar) e `{curso, etapa, servico, versao}` (publicar), descoberta em `laboratorios/*/etapa-*/`.

- [ ] **Passo 1: testes que falham.**
  - Transformar o `describe("projetos/redes")` num laço sobre os cursos com `cenarios/`, mantendo os três casos atuais.
  - Novo caso: "todo CHAMADO.md contém o texto de `laboratorios/<curso>/comum/chamado-ajustes.md`" (quando o arquivo existir). Se algum CHAMADO de Redes divergir do comum, alinhe o CHAMADO ao arquivo comum sem mudar o sentido.
  - Novo caso no workflow: o arquivo não contém `laboratorios/redes` nem `dev-hub-lab-redes`, e contém `laboratorios/*/etapa-*`.
  - Acrescentar a `PALAVRAS_PROIBIDAS` os padrões `\\bfrac[oa]s?\\b` e `\\bnone\\b`, com casos unitários: casam "segredo fraco" e "alg none"; não casam "fracasso" nem "nonexistent".
- [ ] **Passo 2:** `npm test`; esperado: FALHA nos casos novos.
- [ ] **Passo 3:** generalizar o workflow:
  - `descobrir` percorre `laboratorios/*/etapa-*/`;
  - `testar` roda `bash laboratorios/testar-etapa.sh ${{ matrix.curso }} ${{ matrix.etapa }}`;
  - `publicar` usa `context: laboratorios/<curso>` e o nome de imagem com `<curso>`;
  - os gatilhos `paths` passam a `projetos/*/cenarios/**`;
  - os nomes de job mostram curso e etapa;
  - o comentário do topo deixa de falar só de Redes.

  Conferir se `testar-etapa.sh` não tem nada preso a `redes`.
- [ ] **Passo 4:** `npm test && npm run check` passa. `bash laboratorios/testar-etapa.sh redes 1` passa (regressão).
- [ ] **Passo 5:** atualizar a seção "Como criar um laboratório" do `CONTRIBUTING.md`, se algum passo mudou (por exemplo, "o workflow descobre qualquer curso").
- [ ] **Passo 6:** commit `ci(lab): laboratório de diagnóstico para qualquer curso`.

### Task 2: Servidor comum, ferramentas e lista de ajustes do laboratório de Autenticação

**Files:**
- Create:
  - `laboratorios/autenticacao/comum/servidor.js`, `package.json`, `package-lock.json`;
  - `laboratorios/autenticacao/comum/ferramentas/Dockerfile.base` (o Dockerfile de cada etapa repete o conteúdo dele) e `senhas-comuns.txt`;
  - `laboratorios/autenticacao/comum/chamado-ajustes.md`;
  - `laboratorios/autenticacao/comum/testar-servidor.sh`.

**Interfaces:**
- Produces:
  - **`servidor.js`** (Node 24, ESM, única dependência `jose` em versão exata).
  - O papel do serviço vem de `MODO`, definido **só no Dockerfile**:
    - `completo`: emite e valida;
    - `emissor`: só `/auth/login` e JWKS;
    - `validador`: só as rotas `/api/*`.
  - Rotas:
    - `GET /health` → `200 {"status":"ok"}`.
    - `POST /auth/login` com JSON `{usuario, senha}`:
      - sucesso → `200 {"token": "<jwt>"}` + `Set-Cookie: sessao=<jwt>; <COOKIE_ATRIBUTOS>`;
      - credencial inválida → `401`.
    - Usuários fixos:
      - `ana` / `ana-senha-do-lab`, papel `usuario`;
      - `admin`, papel `admin`, com senha longa e aleatória, nunca publicada.
      - Senhas guardadas como hash `scrypt` do `node:crypto`, com salt.
    - `GET /api/perfil`: token de `Authorization: Bearer` ou do cookie `sessao`.
      - token válido → `200 {"sub","papel"}`;
      - sem token ou inválido → `401` com `WWW-Authenticate: Bearer error="invalid_token"`.
    - `GET /api/admin`: `200` para papel `admin`, `403` para os demais, `401` sem token válido.
    - `GET /api/relatorios`: igual a `/api/perfil`, para o modo `validador`.
    - `GET /.well-known/jwks.json`: chaves públicas, quando o serviço assina com RS256.
  - Claims emitidas: `sub`, `papel`, `iat`, `exp = iat + JWT_VALIDADE`, `iss = JWT_EMISSOR` e `aud = JWT_AUDIENCIA` (só quando definidas).
  - Validação:
    - `jose.jwtVerify` com `algorithms` vindo de `JWT_ALGORITMOS`, `clockTolerance = JWT_TOLERANCIA`, e `issuer`/`audience` quando definidos.
    - **Exceção, feita à mão:** se `JWT_ALGORITMOS` contiver `none` e o header do token for `{"alg":"none"}`, o token é aceito sem assinatura (desde que `exp` e as claims sejam válidas). Esse é o comportamento vulnerável do chamado 7. A `jose` recusa `none` de fábrica.
  - **Ajustes (variáveis de ambiente), a lista neutra de todos os chamados:**

    | Variável | O que controla |
    |---|---|
    | `PORT` | porta (padrão `8080`) |
    | `LOG_LEVEL` | `debug` mostra, sem o segredo, os headers e o motivo de cada 401 |
    | `JWT_SEGREDO` | segredo HS256. Se ausente, gera um aleatório a cada inicialização e avisa no log em `warn` |
    | `JWT_ALGORITMOS` | algoritmos aceitos, separados por vírgula |
    | `JWT_EMISSOR` | `iss` emitido e esperado |
    | `JWT_AUDIENCIA` | `aud` emitido e esperado |
    | `JWT_VALIDADE` | validade do token em segundos |
    | `JWT_TOLERANCIA` | tolerância de relógio em segundos |
    | `JWT_CHAVES` | origem das chaves públicas RS256: caminho de um arquivo JWKS ou URL `http(s)://` (`jose.createRemoteJWKSet`) |
    | `JWT_CHAVE_PRIVADA` | caminho da chave privada RS256 (PEM). Com ela, o serviço assina RS256 com o `kid` do arquivo `<caminho>.kid` |
    | `COOKIE_ATRIBUTOS` | atributos do cookie `sessao`, como escritos depois de `sessao=<jwt>; ` |

  - **Ferramentas:** `FROM nicolaka/netshoot:v0.16`, Node ≥ 24 e `/lab/senhas-comuns.txt`.
    - Node copiado de `node:24-alpine` com as libs necessárias, ou instalado; `node --version` ≥ v24.
    - A lista de senhas tem cerca de 1000 senhas comuns, escritas para o laboratório, uma por linha.
    - Etapas que precisarem também copiam `/lab/ca.crt`.
  - **`chamado-ajustes.md`:** mesmo formato do de Redes. Explica o override, tem a tabela acima com textos neutros, a seção de configs inline do nginx e o comando de subir com os dois arquivos.

- [ ] **Passo 1: teste que falha.** Escrever `testar-servidor.sh`. Ele sobe o servidor num contêiner `node:24-alpine` (montando `comum/`, com `npm ci`) com diferentes ajustes e confere:
  - login de `ana` → 200 com token, e o `Set-Cookie` com os atributos dados;
  - `/api/perfil` sem token → 401 com `WWW-Authenticate`; com token → 200; pelo cookie → 200;
  - `/api/admin` com token de `ana` → 403;
  - com `JWT_ALGORITMOS=HS256`, token `alg: none` → 401; com `HS256,none` → 200;
  - token expirado há 60 s → 401 com `JWT_TOLERANCIA=0`, e 200 com `JWT_TOLERANCIA=120`;
  - duas instâncias sem `JWT_SEGREDO` recusam o token uma da outra; com o mesmo `JWT_SEGREDO`, aceitam;
  - `iss` diferente do esperado → 401.
- [ ] **Passo 2:** `bash laboratorios/autenticacao/comum/testar-servidor.sh`; esperado: FALHA.
- [ ] **Passo 3:** implementar `servidor.js`, `package.json`/lock, a lista de senhas, o Dockerfile-base e o `chamado-ajustes.md`.
- [ ] **Passo 4:** `testar-servidor.sh` passa; `npm test` passa.
- [ ] **Passo 5:** commit `feat(lab-autenticacao): servidor comum, ferramentas e ajustes`.

### Tasks 3 a 10: um chamado por tarefa

Cada tarefa cria:
- `laboratorios/autenticacao/etapa-N/<servico>/{Dockerfile,VERSION}`, com `LABEL org.opencontainers.image.source` e contexto de build `laboratorios/autenticacao`;
- `laboratorios/autenticacao/etapa-N/correcao-referencia.yaml`;
- `projetos/autenticacao/cenarios/etapa-N/{compose.yaml,CHAMADO.md,verificar.sh,verificar.ps1}`.

O `ferramentas` (`command: sleep infinity`) entra em todas as etapas.

O `CHAMADO.md` traz:
- o sintoma como chegaria no trabalho;
- usuário e senha de `ana`;
- o comando para subir o cenário;
- a dica `MSYS_NO_PATHCONV=1` para o Git Bash;
- o texto de `chamado-ajustes.md`.

Ele nunca diz qual ajuste usar. Nos chamados de pentest (6, 7 e 8), o CHAMADO pede a prova do ataque no relatório: o comando e o status 200 devolvido pela API.

Passos de cada tarefa:
- [ ] **Passo 1:** escrever `verificar.sh`/`.ps1` e o `compose.yaml`.
- [ ] **Passo 2:** `bash laboratorios/testar-etapa.sh autenticacao N`; esperado: FALHA (imagens inexistentes).
- [ ] **Passo 3:** implementar as imagens e o `correcao-referencia.yaml`.
- [ ] **Passo 4:** `testar-etapa.sh autenticacao N` e `npm test`; esperado: PASSAM.
- [ ] **Passo 5:** commit `feat(lab-autenticacao): chamado N`.

| Task | Etapa | Serviços | Defeito dentro da imagem (Dockerfile) | Sintoma que o `verificar` testa | Correção de referência |
|---|---|---|---|---|---|
| 3 | 1 | `api` (completo) | `JWT_VALIDADE=20` | login de `ana`, espera 25 s, `/api/perfil` com o token = 200 | `JWT_VALIDADE: 900` |
| 4 | 2 | `api` (completo), `proxy` (nginx, TLS para `app.interno.lab` com PKI do laboratório; `/auth` e `/api` vão para a `api`); `ferramentas` com `/lab/ca.crt` | `COOKIE_ATRIBUTOS="Path=/auth; HttpOnly; Secure; SameSite=Lax"` | `curl --cacert /lab/ca.crt -c jar` no login e `-b jar` em `https://app.interno.lab/api/perfil` = 200 | `COOKIE_ATRIBUTOS: "Path=/; HttpOnly; Secure; SameSite=Lax"` |
| 5 | 3 | `api-1`, `api-2` (completo, sem `JWT_SEGREDO`), `proxy` (nginx round-robin) | ausência de `JWT_SEGREDO`: cada réplica gera o seu | um login pelo proxy; o mesmo token dá 200 em 6 chamadas pelo proxy **e** direto em `api-1` e em `api-2` | o mesmo `JWT_SEGREDO` forte nas duas |
| 6 | 4 | `login` (emissor, `JWT_EMISSOR=https://auth.interno.lab`), `relatorios` (validador, `JWT_EMISSOR=https://auth.interno.lab/`); os dois com o mesmo `JWT_SEGREDO` fixo | o `iss` esperado tem barra final | token de `login` aceito em `relatorios` `/api/relatorios` = 200 | `relatorios: JWT_EMISSOR: https://auth.interno.lab` |
| 7 | 5 | `login` (emissor RS256 com a chave "nova", `kid` 2026-11), `relatorios` (validador, `JWT_ALGORITMOS=RS256`, `JWT_CHAVES=/etc/lab/jwks.json` com só a chave "antiga", `kid` 2026-05) | as chaves de `relatorios` vêm de um arquivo desatualizado | idem etapa 4 | `relatorios: JWT_CHAVES: http://login:8080/.well-known/jwks.json` |
| 8 | 6 | `api` (completo, segredo fixo forte) | `JWT_TOLERANCIA=315360000` (10 anos) | o token do ex-funcionário do CHAMADO em `/api/perfil` = **401**, e login de `ana` + `/api/perfil` = 200 | `JWT_TOLERANCIA: 30` |
| 9 | 7 | `api` (completo, segredo fixo forte) | `JWT_ALGORITMOS=HS256,none` | token forjado `alg: none`, papel `admin`, em `/api/admin` = **401**, e login de `ana` + `/api/perfil` = 200 | `JWT_ALGORITMOS: HS256` |
| 10 | 8 | `api` (completo) | `JWT_SEGREDO` é uma palavra de `/lab/senhas-comuns.txt`, que não está entre as 100 primeiras | quebrar, com a lista, o segredo de um token de `ana` e forjar um token `admin` não pode dar 200 em `/api/admin`; login de `ana` + `/api/perfil` = 200 | `JWT_SEGREDO` forte (≥ 32 bytes aleatórios) |

Detalhes por tarefa:
- **Task 3:** um teste em `tests/laboratorio.test.ts` lê o Dockerfile da etapa 1 e exige `JWT_VALIDADE` ≤ 30.
- **Task 4:**
  - PKI própria em `laboratorios/autenticacao/etapa-2/pki/` (CA + certificado de `app.interno.lab`), com um `gerar.sh` que recusa sobrescrever arquivos existentes;
  - uma porta do host na faixa 9080–9099 publicada para o navegador;
  - o CHAMADO mostra como abrir no navegador e olhar a aba Application → Cookies.
- **Task 5:** o `verificar` chama as réplicas pelo nome do serviço na rede do Compose.
- **Task 7:**
  - pares de chaves "antiga" e "nova" gerados uma vez em `laboratorios/autenticacao/etapa-5/chaves/` por um script que recusa sobrescrever;
  - a chave privada nova entra só na imagem `login`.
- **Task 8:**
  - o token do ex-funcionário (`sub: carlos`, papel `usuario`, `exp` de uma data já passada no momento do commit, `iat` cerca de 3 meses antes) é gerado uma vez por `laboratorios/autenticacao/etapa-6/gerar-token.mjs` e colado no CHAMADO;
  - teste na Task: o `exp` desse token é menor que a data do commit, e a tolerância embutida é ≥ 315360000.
- **Task 10:** o `verificar` faz a quebra em `node` dentro do `ferramentas`, lendo `/lab/senhas-comuns.txt`, em até cerca de 10 s.
- **Tasks 8 a 10:** o `verificar` **forja ou reusa o token e espera 401**. O `correcao-referencia.yaml` é a correção da causa, não um contorno.

### Task 11: Projeto final `projetos/autenticacao/`

**Files:**
- Create: `projetos/autenticacao/README.md`, `CLAUDE.md`, `diagnosticos/MODELO.md`, `.claude/skills/avaliar-projeto/SKILL.md`

- [ ] **Passo 1:** README no formato de `projetos/redes/README.md`:
  - pré-requisitos (Docker 28+, Compose 2.23+, Node 24 opcional no host);
  - como trabalhar;
  - roadmap de 8 etapas com 4 itens cada. O título de cada etapa é igual ao título do CHAMADO e descreve o sintoma, nunca a causa.
  - Nos chamados de pentest, o item de evidência pede "o ataque reproduzido antes da correção".
- [ ] **Passo 2:** `MODELO.md` igual ao de Redes, com uma linha a mais em "Evidência": "nos chamados de pentest, o ataque reproduzido antes da correção".
- [ ] **Passo 3:** SKILL.md a partir da de Redes, genérica e sem nada de cenário. Acrescentar:
  - **(a)** a regra "conferir se a correção remove a causa ou só o sintoma que o `verificar` testa; contorno não conta";
  - **(b)** nos chamados de pentest, exigir a prova do ataque antes da correção;
  - **(c)** nunca imprimir segredos lidos dos contêineres.
- [ ] **Passo 4:** `npm test && npm run check` passa, e `dist/downloads/autenticacao-projeto-final.zip` existe sem `laboratorios/`.
- [ ] **Passo 5:** commit `feat(autenticacao): projeto final em formato de laboratório`.

### Task 12: Curso, ambientação e nível básico

**Files:**
- Create: `src/content/cursos/autenticacao/curso.yaml`, `aulas/ambientacao.mdx`, `aulas/basico/01-autenticacao-autorizacao.mdx`, `02-senhas.mdx`, `03-cookies-sessao.mdx`, `04-jwt-por-dentro.mdx`
- Modify: `src/content/trilhas/backend-devops.yaml` (acrescentar `autenticacao` depois de `redes`)

`curso.yaml`:
- valores das Global Constraints;
- `cor` hex à escolha, diferente das de Docker (`#1D63ED`) e Redes (`#0E9F6E`);
- `docOficial`: MDN Cookies HTTP pt-BR (confirmar que a URL existe).

A ambientação:
- explica o mapa do curso e a premissa de que o HTTP não guarda estado;
- mostra como subir o `ferramentas` do laboratório;
- reforça que "estar no domínio" (AD) está fora do escopo.

Mitos obrigatórios no `<NaReuniao>`:

| Aula | Mito | Verdade |
|---|---|---|
| 01 | "401 quer dizer sem permissão" | 401 = não autenticado; 403 = autenticado sem permissão |
| 02 | "senha criptografada é senha segura" | senha guarda-se com hash lento e salt, nunca com criptografia reversível |
| 03 | "`HttpOnly` protege contra CSRF" | ele impede a leitura por JS; contra CSRF valem `SameSite` e token anti-CSRF |
| 04 | "JWT é criptografado" | JWS é só assinado e base64url; JWE é outra coisa |

A aula 02 usa `node:crypto` `scrypt` ou argon2/bcrypt: escolher uma e mencionar as outras.

- [ ] **Passo 1:** escrever. **Passo 2:** `npm test && npm run check` passa. **Passo 3:** commit `feat(autenticacao): curso, ambientação e nível básico`.

### Task 13: Nível médio

**Files:** `aulas/medio/01-validar-jwt.mdx`, `02-assinatura-chaves.mdx`, `03-onde-guardar-token.mdx`, `04-expiracao-refresh-logout.mdx`

Mitos obrigatórios:

| Aula | Mito | Verdade |
|---|---|---|
| 01 | "decodificar o token é validar" | sem conferir a assinatura, qualquer um forja |
| 02 | "RS256 é sempre mais seguro que HS256" | a diferença é quem pode emitir: com RS256, quem valida não assina |
| 03 | "cookie é a forma indicada de guardar o token" | meia verdade: `HttpOnly` evita o roubo por XSS, mas abre CSRF e não impede o uso via XSS; BFF |
| 04 | "JWT não pode ser revogado" | pode, com estado (denylist, versão de token); o custo é perder o *stateless* |

- A aula 01 escreve o middleware completo em TS, que roda com `node`.
- A aula 03 compara as três opções numa tabela (risco de XSS, risco de CSRF, o que o front precisa fazer) e linka `../../../redes/medio/cors/`.
- A aula 04 mostra rotação de refresh token com detecção de reuso.
- A última aula tem a retrospectiva do nível.

- [ ] **Passo 1:** escrever. **Passo 2:** `npm test && npm run check` passa. **Passo 3:** commit `feat(autenticacao): nível médio`.

### Task 14: Nível avançado

**Files:** `aulas/avancado/01-ataques-jwt.mdx`, `02-autorizacao.mdx`, `03-oauth-oidc.mdx`, `04-diagnostico-autenticacao.mdx`

Mitos obrigatórios:

| Aula | Mito | Verdade |
|---|---|---|
| 01 | "usando uma biblioteca de JWT estou protegido" | só se fixar os algoritmos, usar segredo forte e validar `iss`/`aud`/`exp` |
| 02 | "se o token diz admin, é admin" | o papel no token vale até ele expirar; permissão revogada no banco não chega ao token |
| 03 | "OAuth é um protocolo de login" | OAuth 2 é autorização delegada; o OpenID Connect acrescenta a autenticação |
| 04 | "401 é sempre token inválido" | também pode ser relógio, cookie não enviado, `iss`/`aud` ou chave |

- A aula 01 executa os ataques `alg: none` e segredo fraco contra um servidor de exemplo da própria aula, mostra que a `jose` recusa `none` e explica a confusão HS/RS e a injeção de `kid`.
- A aula 02 mostra IDOR, com o código que confere o dono do recurso.
- A aula 04 traz o roteiro de diagnóstico (DevTools → `curl -v` com cookie jar → decodificar → relógio → `iss`/`aud`/chave → logs), é a ponte para `../../projeto/` e fecha com a retrospectiva do curso.

- [ ] **Passo 1:** escrever. **Passo 2:** `npm test && npm run check` passa. **Passo 3:** commit `feat(autenticacao): nível avançado`.

### Task 15: Documentação

**Files:**
- Modify: `README.md`, `CONTRIBUTING.md` (só se algo de Autenticação mudar o guia)

- [ ] **Passo 1:** `README.md`:
  - linha do curso na tabela "Cursos" (`≈ 12 h`, projeto "Laboratório de diagnóstico e segurança: 8 chamados");
  - trilha Backend & DevOps com os três cursos;
  - na seção do laboratório, uma frase sobre os chamados de pentest (provar o ataque, depois fechar).
- [ ] **Passo 2:** `npm test && npm run check` passa.
- [ ] **Passo 3:** commit `docs: curso de Autenticação no README`.
