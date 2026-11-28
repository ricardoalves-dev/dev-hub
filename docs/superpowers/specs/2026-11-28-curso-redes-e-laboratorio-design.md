# Curso "Redes e protocolos para devs" e formato de laboratório de diagnóstico

Data: 2026-11-28

## Intenção

O autor do Dev Hub tem uma lacuna em redes, protocolos e autenticação. Ela aparece **no trabalho, em reuniões e ao depurar problemas**: ele fica inseguro e com medo de dizer bobagem. Os cursos novos têm de dar segurança nessas duas situações: entender e falar com precisão numa conversa técnica, e diagnosticar um problema real sem chutar.

Esse objetivo divide-se em três cursos independentes, nesta ordem:

1. **Redes e protocolos para devs** (este documento)
2. **Autenticação** (sessão, JWT, OAuth; brainstorm próprio depois)
3. **Concorrência em APIs** (como uma API atende vários clientes, escritas concorrentes; brainstorm próprio depois)

Este documento define **o formato comum** aos três (laboratório de diagnóstico) e o **conteúdo completo do curso de Redes**.

## Metas

- Cada aula parte de uma pergunta que alguém faria numa reunião ou num incidente e termina com o modelo mental e o vocabulário para respondê-la.
- Toda aula usa ferramentas de diagnóstico reais (`curl -v`, `dig`/`nslookup`, `ss`, `openssl s_client`, aba Network do navegador, `tcpdump`).
- O projeto final treina diagnóstico pelos sintomas, não construção.
- O curso de Docker passa a apontar para o curso de Redes no pré-requisito "Noções de HTTP e APIs REST" (ver "Mudanças em conteúdo existente").

## Não metas

- Domínio Windows/Active Directory, Kerberos, LDAP: **fora**, por decisão do autor.
- Preparar para certificação (CCNA etc.) ou cobrir roteamento e infraestrutura de rede em profundidade.
- Construir uma API: a linguagem do aluno não importa neste curso.

## Antimetas

- Aula que só define termos, sem ferramenta e sem sintoma: falha, mesmo que esteja correta.
- Laboratório em que a causa pode ser lida no zip sem investigar.
- Skill de avaliação que entrega a causa ou a correção.

## Restrições do projeto (existentes)

- Site Astro estático; formato de curso, aula, quiz e projeto definidos no `CONTRIBUTING.md` e validados no build (`npm test && npm run check`).
- O gerador de zip (`src/lib/zip-projeto.ts`) empacota **todos** os arquivos de `projetos/<curso>/`; o que não pode vazar não pode estar nessa pasta.
- A regra "não explique HTTP básico" do `CONTRIBUTING.md` vale para o público geral. Este curso é justamente onde HTTP é explicado; a regra continua valendo para os demais cursos, que agora podem citar Redes como pré-requisito.

## Abordagens consideradas (laboratório)

| | Abordagem | Troca |
|---|---|---|
| A | Cenários em arquivos abertos dentro do zip | Zero infraestrutura; a causa fica legível, e o exercício depende da disciplina do aluno |
| **B** | **Cenários como imagens prontas no GitHub Container Registry; o zip leva só o `compose.yaml`** | **O aluno só chega à causa investigando; custo de um workflow de publicação e de manter imagens** |
| C | Híbrido: A no básico, B no médio/avançado | Mais realista, paga o custo das duas |

**Escolhida: B** (decisão do autor). Motivo: o objetivo é perder o medo de diagnosticar, e com a resposta à vista o laboratório perde esse efeito. A infraestrutura é paga uma vez e reaproveitada nos três cursos.

Também considerado e descartado: projeto final de construção (uma API que evolui por etapas), no formato do Docker. Treina construir, não diagnosticar.

## Formato comum: laboratório de diagnóstico

Vale para Redes, Autenticação e Concorrência.

### Para o aluno

- Baixa o zip do projeto. Cada etapa é um **chamado**: um sintoma descrito como chegaria no trabalho ("o front diz que a API está fora do ar, mas o container está de pé").
- Sobe o cenário com `docker compose -f cenarios/etapa-N/compose.yaml up -d`.
- Investiga e registra em `diagnosticos/etapa-N.md`, usando um modelo fornecido no zip com as seções: **Sintoma**, **Hipóteses** (inclusive as descartadas, e por quê), **Comandos e saídas**, **Evidência**, **Causa**, **Correção**, **Como eu explicaria na reunião** (2 a 4 frases).
- Aplica a correção **sem alterar a imagem**, num arquivo `cenarios/etapa-N/correcao.yaml` (override de Compose: variável de ambiente, porta, rede, DNS, certificado montado etc.). Todo cenário tem de ser corrigível assim.

### Regra: nenhum defeito legível no zip (decisão do autor)

O `compose.yaml` e todos os outros arquivos do zip têm de **parecer corretos**. Todo defeito fica dentro da imagem e só é encontrado com ferramentas. Exemplo da etapa 2: o compose publica `8080:8080`, que parece certo, mas a API escuta na 3000, e isso só aparece com `curl` + `ss`. Consequências para o builder:

- Defeitos que seriam naturalmente do compose (porta, `dns:`, `extra_hosts`, `cap_add`) passam para dentro da imagem: configuração embutida, entrypoint, regras aplicadas na inicialização.
- Cada imagem expõe um ajuste neutro (variável de ambiente ou arquivo montado) que permite a correção no `correcao.yaml`. O nome desse ajuste não pode entregar a resposta (`PORT`, sim; `CORRIGIR_PORTA_ERRADA`, não). O aluno o descobre pela investigação e pelo README do chamado, que lista os ajustes disponíveis de forma genérica.
- Capacidades de que um cenário precise (ex.: `NET_ADMIN` para o firewall) entram em todos os serviços equivalentes, ou no serviço `ferramentas`, para não servirem de pista.
- Roda `cenarios/etapa-N/verificar.sh` (e `verificar.ps1`), que testa só o sintoma ("o front recebe 200 da API?"), nunca a causa. Passa: a correção funciona.

### Ferramentas

Cada cenário inclui um serviço `ferramentas` com imagem `nicolaka/netshoot` em tag fixa (dig, curl, tcpdump, ss, openssl etc.), para que o aluno no Windows, no macOS ou no Linux tenha o mesmo kit. As aulas usam o mesmo serviço nos exemplos.

### Onde fica o código dos cenários

- `laboratorios/<curso>/etapa-N/`: Dockerfile e código de cada cenário, **fora de `projetos/`**, então não entra no zip.
- `.github/workflows/laboratorios.yml`: em push na `main` que altere `laboratorios/**`, faz build e publica `ghcr.io/ricardoalves-dev/dev-hub-lab-<curso>-etapa-N:<versão>` para `linux/amd64` e `linux/arm64`. Os pacotes ficam públicos.
- Versão: tag fixa (`1.0`, `1.1`...), lida de um arquivo `VERSION` na pasta da etapa. O `compose.yaml` do zip referencia a tag fixa, nunca `latest`.
- O código continua visível no GitHub. Isso é aceito: "colar" exige ir atrás de propósito.

### Avaliação (`/avaliar-projeto`)

O zip **não leva gabarito**, e o `SKILL.md` (que vai no zip) não contém nada específico de cenário. A skill **pode investigar por conta própria**: `docker inspect`, `docker exec` nos serviços, leitura da configuração e do ambiente do processo. Assim ela confirma a causa real, mas **nunca a revela** ao aluno. A alternativa de só conferir a coerência do relatório foi descartada porque uma causa errada com saídas plausíveis passaria.

1. **Relatório completo:** todas as seções do modelo preenchidas, com saídas de comandos reais.
2. **Causa correta e evidência reproduzível:** a skill investiga o cenário em execução (com a correção desligada), confirma a causa real e roda alguns dos comandos citados pelo aluno para conferir se a saída sustenta a causa declarada.
3. **Correção verificada:** com `correcao.yaml` aplicado, `verificar.sh` passa e a correção é coerente com a causa (não um contorno, como trocar o front para chamar outro serviço).
4. **Explicação de reunião:** presente, curta e consistente com a causa.

A etapa só é marcada no README com os 4 itens atendidos. A skill nunca diz qual é a causa nem sugere a correção; quando algo falta, aponta **qual pergunta o aluno ainda não respondeu** ("a evidência mostra que a porta está fechada, mas não mostra por quê"). Modos padrão e `completo` iguais aos da skill do Docker.

### Seção nova nas aulas: "Como dizer isso numa reunião"

Componente `<NaReuniao>` (mesmo estilo visual do `Callout`), antes do quiz: 2 a 4 frases curtas e precisas sobre o assunto da aula e 1 a 3 "frases que passam por verdade e não são" ("JWT é criptografado", "o HTTPS esconde a URL"), cada uma com a correção. Documentar no `CONTRIBUTING.md` como seção opcional do formato de aula.

## Curso: Redes e protocolos para devs

- id: `redes`; ícone 🌐; esforço ≈ 12 h; trilha **Backend & DevOps**.
- Pré-requisitos: curso `docker`; terminal no dia a dia.
- Documentação oficial: MDN — HTTP (https://developer.mozilla.org/pt-BR/docs/Web/HTTP).

| Nível | Aula | Pergunta que responde |
|---|---|---|
| Ambientação | Por que dev precisa entender rede | "É problema de rede?" |
| Básico | 01 Camadas: do clique ao pacote | Diferença entre HTTP, HTTPS, TCP e IP |
| | 02 IP, portas, `localhost` e `0.0.0.0` | "Na minha máquina funciona" |
| | 03 DNS: de nome a IP | O que é um domínio, registros A/CNAME, TTL, cache, "propagação" |
| | 04 TCP e UDP: conexão, recusa e timeout | "Connection refused" × "timed out" |
| Médio | 01 HTTP por dentro | Métodos, status, headers, keep-alive, `curl -v` |
| | 02 HTTPS e TLS | Certificado, cadeia, SNI, o que fica cifrado |
| | 03 CORS | Por que o navegador bloqueia e o Postman não |
| | 04 HTTP/2 e HTTP/3 | O que muda e por quê |
| Avançado | 01 Proxy reverso e load balancer | 502, 504, `X-Forwarded-For` |
| | 02 Firewall, NAT e redes privadas | IP público × privado, porta bloqueada |
| | 03 Método de diagnóstico por camadas | Como investigar sem chutar |
| | 04 Olhando os pacotes: `tcpdump` e Wireshark | O que realmente trafegou |

### Laboratório de Redes: 8 chamados

| Etapa | Defeito plantado | Aulas que preparam |
|---|---|---|
| 1 | API escuta só em `127.0.0.1` | básico 02 |
| 2 | Porta do serviço não publicada / porta errada | básico 02, 04 |
| 3 | DNS interno resolve o nome para o IP errado | básico 03 |
| 4 | Firewall descarta pacotes (timeout, não recusa) | básico 04, avançado 02 |
| 5 | Redirecionamento em loop | médio 01 |
| 6 | CORS bloqueia o front | médio 03 |
| 7 | Certificado vencido ou com nome errado | médio 02 |
| 8 | Proxy reverso devolve 502 | avançado 01 |

A etapa 6 precisa do navegador; o `verificar` dela simula a requisição preflight com `curl` e checa os headers.

## Mudanças em conteúdo existente

- `src/content/cursos/docker/curso.yaml`: trocar o pré-requisito "Noções de HTTP e APIs REST" por uma referência ao curso `redes`. Como `redes` exige `docker`, isso criaria um ciclo. **Decisão do builder:** manter o texto em `conhecimentos` e acrescentar "(veja o curso Redes e protocolos para devs)" com link, sem colocar `redes` em `prerequisitos.cursos`.
- `src/content/trilhas/backend-devops.yaml`: incluir `redes` depois de `docker`.
- `README.md` da raiz (pedido do autor): linha do curso na tabela "Cursos", trilha atualizada e menção ao formato de laboratório na seção "Como funciona o projeto final".
- `CONTRIBUTING.md`: documentar `<NaReuniao>`, a pasta `laboratorios/`, o workflow de imagens e como criar um laboratório.

## Fica com o builder

- Texto das aulas, exemplos e quizzes, seguindo o `CONTRIBUTING.md`.
- Linguagem/stack dos serviços de cada cenário (nginx, um servidor HTTP mínimo, CoreDNS, iptables no container etc.), desde que cada defeito seja corrigível por override de Compose.
- Redação dos chamados e do modelo de relatório.
- Se precisar de mais de um serviço `ferramentas` ou de capabilities (`NET_ADMIN`) para `tcpdump`/iptables.
- Uma correção de referência por etapa em `laboratorios/<curso>/etapa-N/correcao-referencia.yaml` (fora do zip), usada no CI para provar que o cenário falha sem correção e passa com ela no `verificar.sh`.
- Testes: os testes existentes de zip e de links devem continuar passando; acrescentar um teste que falha se algum `compose.yaml` em `projetos/` usar `latest` ou imagem sem tag.
