# Curso de Redes e laboratório de diagnóstico: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publicar o curso "Redes e protocolos para devs" (13 aulas) com um projeto final em formato de laboratório de diagnóstico (8 chamados), cujos cenários rodam a partir de imagens no GHCR.

**Architecture:** O conteúdo segue o formato atual do Dev Hub (Astro + MDX + collections). O código dos cenários fica em `laboratorios/redes/` (fora do zip) e um workflow publica as imagens. `projetos/redes/` leva só os `compose.yaml` "limpos", os chamados, os scripts de verificação e a skill `/avaliar-projeto`.

**Tech Stack:** Astro 5, MDX, Vitest, Docker/Compose, GitHub Actions (buildx multi-arch), GHCR, Node 24 alpine (servidor dos cenários, sem dependências), nginx, CoreDNS, `nicolaka/netshoot`.

**Spec:** `docs/superpowers/specs/2026-11-28-curso-redes-e-laboratorio-design.md`

## Global Constraints

- Tudo em português do Brasil, no formato de aula do `CONTRIBUTING.md` (Problema → Conceito → Analogia → Diagrama → Exemplo real → Resumo → `<NaReuniao>` → Quiz).
- Id do curso `redes`; ícone 🌐; esforço `≈ 12 h`; trilha `backend-devops`, depois de `docker`; pré-requisito `cursos: [docker]`.
- Nenhum arquivo em `projetos/redes/` pode revelar o defeito de um cenário. O `compose.yaml` tem de parecer correto.
- Toda correção é feita **sem alterar a imagem**, só com `cenarios/etapa-N/correcao.yaml` (override de Compose).
- Imagens: `ghcr.io/ricardoalves-dev/dev-hub-lab-redes-etapa-N-<servico>:<VERSION>`, `linux/amd64` + `linux/arm64`, tag fixa, nunca `latest`.
- Ajustes neutros: todas as APIs usam o mesmo servidor com os mesmos ajustes (`HOST`, `PORT`, `CORS_ORIGENS`, `LOG_LEVEL`), e todo serviço `api` de todas as etapas tem `cap_add: [NET_ADMIN]`.
- `/avaliar-projeto` pode investigar o cenário, mas nunca revela a causa nem sugere a correção.
- `npm test && npm run check` passando ao fim de cada tarefa.

## Review Focus

1. Aluno no Windows (PowerShell, sem `bash`): cada etapa tem `verificar.ps1` equivalente ao `verificar.sh`, e os dois só usam `docker compose exec ferramentas ...`. Teste: Tarefa 1 exige os dois arquivos por etapa.
2. Mac com chip Apple: imagens publicadas em arm64. Teste: o workflow (Tarefa 3) declara as duas plataformas, conferido pelo teste `workflow-labs` da Tarefa 1.
3. Cenário que "passa sozinho" (defeito não reproduz): o CI tem de provar que `verificar` falha sem correção. Teste: `testar-etapa.sh` (Tarefa 3) sai com erro se a verificação passar sem correção.
4. Vazamento pelo nome: nome de arquivo, serviço ou ajuste que entrega a causa (`porta-errada`, `CORRIGIR_*`). Teste: `projetos/redes/**` não contém as palavras proibidas da Tarefa 1.
5. Scripts com CRLF quebrando no Linux: `.gitattributes` força LF em `laboratorios/**` (Tarefa 3).

---

### Tarefa 1: Verificações automáticas do laboratório

**Files:**
- Create: `src/lib/laboratorio.ts`
- Test: `tests/laboratorio.test.ts`

**Interfaces:**
- Produces: `imagensDoCompose(texto: string): string[]` (valores de toda linha `image:`); `problemasDeImagem(imagem: string, versoes: Map<string, string>): string[]` (vazio = ok; `versoes` mapeia `dev-hub-lab-redes-etapa-N-<servico>` → conteúdo do `VERSION`); `PALAVRAS_PROIBIDAS: string[]`.

- [ ] **Passo 1: testes que falham.** Casos unitários: `imagensDoCompose` com aspas, sem aspas e comentário; `problemasDeImagem` acusa `nginx`, `nginx:latest`, imagem do GHCR sem pasta em `laboratorios/` e tag diferente do `VERSION`; aceita `nicolaka/netshoot:v0.13`. Casos sobre o repositório (pulados se `projetos/redes` não existir): toda etapa `cenarios/etapa-N/` tem `compose.yaml`, `CHAMADO.md`, `verificar.sh`, `verificar.ps1`; nenhuma imagem com problema; nenhum arquivo de `projetos/redes/` contém (case-insensitive) `PALAVRAS_PROIBIDAS = ["defeito", "\bbug\b" (regex, para não pegar `debug`), "errad", "corrigir_", "127.0.0.1", "gabarito", "resposta"]`, exceto `README.md` e o `SKILL.md`, que podem falar de "correção" de forma genérica; `.github/workflows/laboratorios.yml` contém `linux/amd64,linux/arm64`.
- [ ] **Passo 2:** `npm test`; esperado: FALHA (módulo inexistente).
- [ ] **Passo 3:** implementar `src/lib/laboratorio.ts`, sem dependência de YAML (regex por linha).
- [ ] **Passo 4:** `npm test`; esperado: PASSA (os casos do repositório são pulados até existir `projetos/redes`).
- [ ] **Passo 5:** commit `test: verificações de imagens e vazamento do laboratório`.

### Tarefa 2: Componente `<NaReuniao>`

**Files:**
- Create: `src/components/NaReuniao.astro`
- Modify: `CONTRIBUTING.md` (seções 3 e 4)

**Interfaces:**
- Produces: `<NaReuniao frases={string[]} mitos={{ mito: string; verdade: string }[]}>`. Título "🗣️ Como dizer isso numa reunião", mesmo visual do `Callout` com `--cor: var(--accent)`. Falha o build se `frases` tiver menos de 2 ou mais de 4 itens, ou se `mitos` tiver mais de 3.

- [ ] **Passo 1:** implementar o componente com a validação no frontmatter (`throw new Error`).
- [ ] **Passo 2:** documentar no CONTRIBUTING: seção opcional antes do quiz, com exemplo de import e de uso.
- [ ] **Passo 3:** `npm run check`; esperado: PASSA.
- [ ] **Passo 4:** commit `feat: componente NaReuniao`.

### Tarefa 3: Infraestrutura comum dos cenários

**Files:**
- Create: `laboratorios/redes/comum/servidor.js`, `laboratorios/redes/comum/entrypoint.sh`, `laboratorios/testar-etapa.sh`, `.github/workflows/laboratorios.yml`
- Modify: `.gitattributes` (acrescentar `laboratorios/** text eol=lf`)

**Interfaces:**
- Produces:
  - `servidor.js`: HTTP em Node puro. Lê `HOST` (padrão vem de `ENV` no Dockerfile de cada etapa), `PORT`, `CORS_ORIGENS` (lista separada por vírgula; responde preflight `OPTIONS` com `Access-Control-Allow-Origin` só para essas origens), `LOG_LEVEL`. Rotas `GET /health` → `200 {"status":"ok"}` e `GET /tarefas` → `200` com lista fixa. Comportamentos extras por variável `MODO`, definida só no Dockerfile da etapa e nunca no compose.
  - `entrypoint.sh`: aplica com `iptables-restore` o arquivo `/etc/lab/firewall.rules`, quando ele existir, e depois executa `node servidor.js`.
  - Estrutura de cada etapa: `laboratorios/redes/etapa-N/<servico>/Dockerfile` + `VERSION`, `laboratorios/redes/etapa-N/correcao-referencia.yaml`. O contexto de build é `laboratorios/redes`.
  - `testar-etapa.sh <curso> <N>`: faz build local das imagens da etapa com o nome do GHCR, roda `compose up -d --wait` com `projetos/<curso>/cenarios/etapa-N/compose.yaml`, exige que `verificar.sh` **falhe**, sobe de novo com `-f correcao-referencia.yaml`, exige que **passe** e derruba tudo (`down -v`). Código de saída ≠ 0 em qualquer desvio.
  - Workflow: em `push` na `main` e em `pull_request` com mudanças em `laboratorios/**` ou `projetos/redes/cenarios/**`, um job por etapa (matrix) roda `testar-etapa.sh`. Só em push na `main`: buildx `--platform linux/amd64,linux/arm64 --push` com `permissions: packages: write`. Usar as mesmas versões de actions do `deploy.yml` onde se aplicar, e `docker/setup-buildx-action`, `docker/login-action` e `docker/build-push-action` em versão maior fixa.
- [ ] **Passo 1:** implementar os arquivos acima.
- [ ] **Passo 2:** `npm test`; esperado: PASSA, incluindo o caso do workflow com as duas plataformas.
- [ ] **Passo 3:** commit `ci: infraestrutura e publicação das imagens do laboratório`.
- [ ] **Passo 4 (manual, após o primeiro push):** pedir ao autor que torne públicos os pacotes no GHCR (Package settings → Change visibility).

### Tarefas 4 a 11: um chamado por tarefa

Cada tarefa cria `laboratorios/redes/etapa-N/**` e `projetos/redes/cenarios/etapa-N/{compose.yaml,CHAMADO.md,verificar.sh,verificar.ps1}`. Serviços comuns em todo compose: `api` (servidor comum, com `cap_add: [NET_ADMIN]`), `ferramentas` (`nicolaka/netshoot` em tag fixa, `command: sleep infinity`) e, quando o chamado pede, `front`, `proxy` e `dns`. O `CHAMADO.md` traz o sintoma como chegaria no trabalho, o comando para subir e a lista genérica de ajustes possíveis (variáveis do servidor comum; arquivos de configuração montáveis de nginx/CoreDNS/firewall). Ele nunca diz qual ajuste usar. O `verificar` testa só o sintoma e imprime `OK` ou `AINDA COM PROBLEMA` (saída ≠ 0).

Passos de cada tarefa:
- [ ] **Passo 1:** escrever `verificar.sh`/`.ps1` e o `compose.yaml`.
- [ ] **Passo 2:** `laboratorios/testar-etapa.sh redes N`; esperado: FALHA (imagens inexistentes).
- [ ] **Passo 3:** implementar as imagens e o `correcao-referencia.yaml`.
- [ ] **Passo 4:** `laboratorios/testar-etapa.sh redes N` e `npm test`; esperado: PASSA nos dois.
- [ ] **Passo 5:** commit `feat(lab-redes): chamado N`.

| Tarefa | Etapa | Defeito dentro da imagem | Sintoma que o `verificar` testa | Correção de referência |
|---|---|---|---|---|
| 4 | 1 | `ENV HOST=127.0.0.1` no Dockerfile da api | `ferramentas` → `http://api:8080/health` = 200 | `environment: HOST=0.0.0.0` |
| 5 | 2 | `ENV PORT=3000`; o compose publica e o front usa 8080 | idem | `environment: PORT=8080` |
| 6 | 3 | Zona do CoreDNS embutida aponta `api.interno.lab` para o IP de um serviço `legado` (sub-rede com IPs fixos; `ferramentas` usa `dns:` com o IP do CoreDNS) | `http://api.interno.lab:8080/health` = 200 | montar uma zona corrigida no caminho que o CoreDNS lê |
| 7 | 4 | `/etc/lab/firewall.rules` embutido com `DROP` na porta 8080 (timeout, não recusa) | `/health` = 200 em até 3 s | montar `firewall.rules` vazio ou com `ACCEPT` |
| 8 | 5 | api com `MODO=forcar-https` redireciona quando falta `X-Forwarded-Proto: https`; a config do nginx `proxy` não envia o header | `https://proxy/health` sem seguir mais de 1 redirecionamento = 200 | montar config do nginx com `proxy_set_header X-Forwarded-Proto $scheme` |
| 9 | 6 | `ENV CORS_ORIGENS=http://localhost:3000`; o `front` (nginx estático na porta 8081 do host) chama a api a partir de `http://localhost:8081` | preflight `OPTIONS` com `Origin: http://localhost:8081` devolve esse `Access-Control-Allow-Origin` | `environment: CORS_ORIGENS=http://localhost:8081` |
| 10 | 7 | `proxy` com TLS usa um certificado emitido para `legado.interno.lab`; o certificado certo de `api.interno.lab` também está na imagem; a CA do laboratório está no `ferramentas` | `curl --cacert ... https://api.interno.lab/health` = 200 sem `-k` | montar config do nginx apontando para o certificado certo |
| 11 | 8 | config do nginx `proxy` aponta o upstream para `api:3000` (a api escuta 8080) → 502 | `http://proxy/health` = 200 | montar config com `api:8080` |

O CHAMADO da etapa 7 (Tarefa 10) instrui a usar a CA em `/lab/ca.crt` dentro do `ferramentas`. O da etapa 6 (Tarefa 9) pede para abrir `http://localhost:8081` no navegador e olhar o console.

### Tarefa 12: Projeto final `projetos/redes/`

**Files:**
- Create: `projetos/redes/README.md`, `projetos/redes/CLAUDE.md`, `projetos/redes/diagnosticos/MODELO.md`, `projetos/redes/.claude/skills/avaliar-projeto/SKILL.md`
- Modify: `src/pages/cursos/[curso]/projeto.astro:67` (o texto que lista o conteúdo do zip passa a vir por curso ou ganha "e os arquivos do laboratório, quando houver")

- [ ] **Passo 1:** README: visão geral, pré-requisitos (Docker 28+, Compose v2), como trabalhar (`compose up`, investigar, `diagnosticos/etapa-N.md`, `correcao.yaml`, `verificar`) e roadmap com uma etapa por chamado. Cada etapa tem os itens: relatório completo, causa com evidência reproduzível, correção que faz o `verificar` passar, explicação de reunião. O título de cada etapa é o sintoma, nunca a causa.
- [ ] **Passo 2:** `MODELO.md` com as seções Sintoma, Hipóteses, Comandos e saídas, Evidência, Causa, Correção, Como eu explicaria na reunião.
- [ ] **Passo 3:** SKILL.md adaptada da do Docker (modos padrão e `completo`, quatro status). Sem nada específico de cenário. Fluxo: subir o cenário sem correção, investigar por conta própria (`docker inspect`, `docker exec`, configs e ambiente), comparar com a causa declarada, reproduzir comandos citados, subir com `correcao.yaml` e rodar `verificar`, julgar se a correção é coerente com a causa (não um contorno). Regra explícita: nunca revelar a causa nem sugerir a correção; quando faltar algo, apontar a pergunta ainda não respondida.
- [ ] **Passo 4:** `npm test && npm run check`; esperado: PASSA, e `dist/downloads/redes-projeto-final.zip` existe sem a pasta `laboratorios/`.
- [ ] **Passo 5:** commit `feat(redes): projeto final em formato de laboratório`.

### Tarefa 13: Curso, ambientação e nível básico

**Files:**
- Create: `src/content/cursos/redes/curso.yaml`, `aulas/ambientacao.mdx`, `aulas/basico/01-camadas.mdx`, `02-ip-portas-localhost.mdx`, `03-dns.mdx`, `04-tcp-udp.mdx`
- Modify: `src/content/trilhas/backend-devops.yaml` (acrescentar `redes`)

- `curso.yaml`: `cor: "#0E9F6E"`; `docOficial` MDN HTTP (`https://developer.mozilla.org/pt-BR/docs/Web/HTTP`); `prerequisitos.cursos: [docker]`, `conhecimentos: ["Usar o terminal no dia a dia"]`.
- Toda aula tem um exemplo executável com o serviço `ferramentas` (`docker run --rm -it nicolaka/netshoot:<tag fixa>`), `<NaReuniao>` e quiz de 3 a 4 perguntas.
- Mitos obrigatórios: 01 "HTTPS é um protocolo diferente do HTTP" (é HTTP sobre TLS); 02 "`localhost` dentro do container é a minha máquina"; 03 "o DNS demora 48 h para propagar" (é o TTL dos caches); 04 "connection refused e timeout são a mesma coisa".
- A ambientação explica que "domínio" aqui é o nome DNS, e não domínio Windows/AD (fora do escopo).
- [ ] **Passo 1:** escrever os arquivos.
- [ ] **Passo 2:** `npm test && npm run check`; esperado: PASSA.
- [ ] **Passo 3:** commit `feat(redes): curso, ambientação e nível básico`.

### Tarefa 14: Nível médio

**Files:** `aulas/medio/01-http-por-dentro.mdx`, `02-https-tls.mdx`, `03-cors.mdx`, `04-http2-http3.mdx`

- Mitos obrigatórios: 01 "GET não tem corpo, então é seguro mandar dados sensíveis na query"; 02 "o HTTPS esconde a URL" (o domínio aparece no SNI e no DNS; o caminho fica cifrado); 03 "CORS protege a minha API" (protege o usuário do navegador; `curl` ignora CORS); 04 "HTTP/2 deixa tudo mais rápido sozinho".
- 02 usa `openssl s_client -connect` e `-servername`; 03 mostra um preflight com `curl -X OPTIONS -H "Origin: ..."`.
- Última aula com retrospectiva do nível.
- [ ] **Passo 1:** escrever. **Passo 2:** `npm test && npm run check` passa. **Passo 3:** commit `feat(redes): nível médio`.

### Tarefa 15: Nível avançado

**Files:** `aulas/avancado/01-proxy-reverso-load-balancer.mdx`, `02-firewall-nat-redes-privadas.mdx`, `03-diagnostico-por-camadas.mdx`, `04-tcpdump-wireshark.mdx`

- Mitos obrigatórios: 01 "502 e 504 são erro da API" (são do proxy falando sobre o upstream); 02 "se o ping não responde, o servidor está fora do ar"; 03 "é problema de rede" sem camada definida; 04 "o Wireshark mostra o conteúdo do HTTPS".
- 03 apresenta o roteiro por camadas (DNS → TCP → TLS → HTTP → aplicação), com o comando e a saída que confirma ou descarta cada camada, e é a ponte para o projeto final (`../../projeto/`).
- [ ] **Passo 1:** escrever. **Passo 2:** `npm test && npm run check` passa. **Passo 3:** commit `feat(redes): nível avançado`.

### Tarefa 16: Documentação e ligações

**Files:**
- Modify: `README.md`, `CONTRIBUTING.md`, `src/content/cursos/docker/curso.yaml`

- [ ] **Passo 1:** `README.md`: linha do Redes na tabela "Cursos" (`≈ 12 h`, projeto "Laboratório de diagnóstico: 8 chamados"); trilha Backend & DevOps com os dois cursos; na seção "Como funciona o projeto final", um parágrafo sobre o formato de laboratório (chamado, relatório, `correcao.yaml`, `verificar`, a skill confere a causa sem revelá-la).
- [ ] **Passo 2:** `CONTRIBUTING.md`: estrutura `laboratorios/`, regra "nada legível no zip", ajustes neutros, `testar-etapa.sh`, workflow e visibilidade dos pacotes no GHCR.
- [ ] **Passo 3:** no `curso.yaml` do Docker, trocar `"Noções de HTTP e APIs REST"` por `"Noções de HTTP e APIs REST (o curso Redes e protocolos para devs cobre isso)"`. O campo é texto, sem link, e `redes` não entra em `prerequisitos.cursos`, para evitar ciclo.
- [ ] **Passo 4:** `npm test && npm run check`; esperado: PASSA.
- [ ] **Passo 5:** commit `docs: curso de Redes no README e guia de laboratórios`.
