# Curso "Autenticação em APIs: cookies, sessões e JWT"

Data: 2026-11-29

## Intenção

Este é o segundo dos três cursos que cobrem a lacuna do autor em redes, protocolos e autenticação. O primeiro, Redes, já foi publicado na v1.1.0. A motivação é a mesma dos três: no **trabalho, em reuniões e ao depurar problemas**, o autor fica inseguro e com medo de dizer bobagem. O curso tem de dar segurança para explicar com precisão e para diagnosticar sem chutar.

O contexto de trabalho do autor (decisões dele) define o centro do curso:

- **APIs REST que validam token JWT.**
- **O JWT é emitido pela própria API.** Há um endpoint de login, e não um provedor de identidade externo.
- A stack é **Node com TypeScript**.
- Ele também quer entender **o que são cookies, como guardar um token de forma segura e por que se diz que cookie é a forma indicada.** O curso trata essa frase como meia verdade e ensina a troca que existe por trás dela (ver aula médio 03).

O formato comum aos três cursos, o laboratório de diagnóstico, está definido em `docs/superpowers/specs/2026-11-28-curso-redes-e-laboratorio-design.md` (seção "Formato comum: laboratório de diagnóstico"). **Vale integralmente aqui.** Este documento só registra o que é específico de Autenticação e o que muda na infraestrutura para ela atender mais de um curso.

## Metas

- Cada aula parte de uma pergunta de reunião ou de incidente ("é 401 ou 403?", "dá para revogar um JWT?") e termina com o modelo mental e o vocabulário para respondê-la.
- O aluno sai sabendo ler, emitir e validar um JWT em Node + TypeScript e justificar cada verificação.
- O aluno sabe escolher onde guardar o token no navegador e defender a escolha, com os riscos de cada opção (XSS, CSRF).
- O laboratório treina dois tipos de chamado:
  - **"não funciona"**: depurar uma falha;
  - **"funciona, mas não deveria"**: provar uma falha de segurança executando o ataque e depois fechá-la.
- Toda aula usa ferramentas reais: `curl -v` com cookie jar, aba Network e Application do navegador, decodificação do token no terminal e código TS executável.

## Não metas

- **Active Directory, Kerberos, LDAP e "estar no domínio" ficam fora**, por decisão do autor, já registrada no design de Redes.
- **Provedor de identidade externo** (Keycloak, Entra ID, Auth0, Cognito) não é o centro. Ele aparece numa aula do avançado sobre OAuth 2 e OpenID Connect, no nível de "saber explicar e saber quando trocar". Não há implementação de fluxo OAuth.
- MFA, WebAuthn/passkeys e login social: no máximo uma menção na aula de OAuth.
- O curso não ensina a construir a API inteira. O código das aulas é o trecho de autenticação: middleware, emissão e validação.

## Antimetas

- Repetir slogans ("guarde em cookie", "JWT é seguro") sem a troca por trás. Se o aluno sai repetindo a frase sem saber defendê-la, o curso falhou.
- Um chamado de segurança em que o aluno corrige sem ter provado a falha.
- Exemplos de código que não rodam como escritos, ou que usam práticas que a própria aula condena (segredo fixo no código sem aviso, `localStorage` sem discussão).
- Tudo que já valia em Redes: aula só de definições, causa legível no zip, skill que entrega a resposta.

## Abordagens consideradas (tipo de chamado)

O formato de laboratório já estava decidido: diagnóstico, defeito dentro de imagens no GHCR, correção só por `correcao.yaml`. A escolha aqui era o tipo de chamado.

| | Abordagem | Troca |
|---|---|---|
| A | Só chamados de "não funciona" | Igual a Redes e mais simples. Segurança fica só nas aulas |
| **B** | **Cerca de 5 chamados de "não funciona" + 3 de "funciona, mas não deveria"** | **O aluno forja ou quebra um token com as próprias mãos. Só entram falhas corrigíveis por configuração. Três `verificar` precisam repetir o ataque** |
| C | Chamados em que o aluno escreve código (o middleware) | Descartada: rompe a regra comum de corrigir sem alterar a imagem e vira projeto de construção, já descartado no design de Redes |

**Escolhida: B** (decisão do autor). Motivo: o medo de dizer bobagem custa mais caro em segurança, e forjar o token ensina "por que fixar o algoritmo" de um jeito que a aula sozinha não ensina. A consequência aceita é que "acessar o recurso de outro usuário" (IDOR) fica só na aula, porque é falha de código.

## Curso

- id: `autenticacao`; título "Autenticação em APIs: cookies, sessões e JWT"; ícone 🔐; esforço ≈ 12 h; trilha **Backend & DevOps**, depois de `redes`.
- Pré-requisitos:
  - `cursos: [redes]` (Redes já exige Docker);
  - conhecimentos: "Node.js com TypeScript no dia a dia".
- Documentação oficial: MDN — Cookies HTTP (`https://developer.mozilla.org/pt-BR/docs/Web/HTTP/Guides/Cookies`). **Decisão do builder:** se esse caminho não existir no MDN pt-BR, use a página equivalente atual.
- O código das aulas usa **Node 24** e roda `.ts` direto (`node arquivo.ts`, com remoção de tipos nativa), sem etapa de build.
  - Biblioteca principal: **`jose`**.
  - Quando ajudar a reconhecer código legado, um contraponto com `jsonwebtoken`.
  - Hash de senha com `argon2` ou `bcrypt`. **Decisão do builder:** escolha uma e mencione a outra.
  - Exemplos sem framework: um middleware sobre `node:http`, com uma nota de como fica no Express. Fixe as versões das dependências nos exemplos.
- Cada aula termina com `<NaReuniao>` e quiz, como em Redes. CORS e HTTPS não são reexplicados: linkam as aulas de Redes (`redes/medio/cors`, `redes/medio/https-tls`).

| Nível | Aula | Pergunta que responde |
|---|---|---|
| Ambientação | Como uma API sabe quem você é | O mapa do curso; o HTTP não guarda estado, então cada requisição precisa provar quem é |
| Básico | 01 Autenticação × autorização | "É 401 ou 403?", `WWW-Authenticate`, e "como a API sabe que estou logado?" |
| | 02 Senhas | "Por que não criptografar a senha?": hash, salt, argon2/bcrypt, comparação em tempo constante |
| | 03 Cookies e sessão | O que é cookie, `Set-Cookie` e os atributos `Domain`, `Path`, `Expires`/`Max-Age`, `Secure`, `HttpOnly`, `SameSite`; sessão guardada no servidor |
| | 04 JWT por dentro | As três partes, base64url, as claims `sub`, `exp`, `iat`, `nbf`, `iss`, `aud`; "JWT é criptografado?" (não; JWS × JWE) |
| Médio | 01 Validar JWT na API | Middleware em TS: assinatura, algoritmo fixo, `exp`/`nbf` com tolerância pequena de relógio, `iss`, `aud`; 401 × 403 na prática |
| | 02 Assinatura e chaves | HS256 × RS256/ES256, segredo forte e onde ele mora, `kid`, JWKS, rotação de chaves |
| | 03 Onde guardar o token no navegador | Memória × `localStorage` × cookie `HttpOnly`; XSS × CSRF; `SameSite`; BFF. Por que "cookie é o indicado" é meia verdade |
| | 04 Expiração, refresh e logout | Access token curto + refresh token, rotação com detecção de reuso, logout, "dá para revogar um JWT?" (denylist, versão de token) |
| Avançado | 01 Ataques a JWT | `alg: none`, confusão HS/RS, segredo quebrável por força bruta, injeção de `kid`; o que a `jose` já bloqueia e o que depende de você |
| | 02 Autorização de verdade | Papéis no token × consulta ao banco, permissão desatualizada no token, IDOR (conferir o dono do recurso) |
| | 03 OAuth 2 e OpenID Connect | O que são, por que um login próprio com JWT não é OAuth, quando trocar por um provedor de identidade; API keys e serviço a serviço |
| | 04 Diagnóstico de problemas de autenticação | Método: DevTools, `curl` com cookie jar, decodificar o token, comparar relógios, logs. Retrospectiva do curso |

## Laboratório de Autenticação: 8 chamados

Valem todas as regras do formato comum:
- nada legível no zip;
- ajustes com nome neutro, listados de forma genérica no chamado;
- `verificar` testa o sintoma, nunca a causa;
- correção só pelo `correcao.yaml`;
- a skill investiga e nunca revela.

Os serviços são escritos para o laboratório. A linguagem deles não importa para o aluno, mas, por decisão do designer (não do autor), o servidor comum é em Node (`laboratorios/autenticacao/comum/`). Nomes de serviço usados abaixo:
- `api`: emite e valida;
- `login`: só emite;
- `relatorios`: só valida tokens emitidos por `login`;
- `proxy`;
- `ferramentas`.

| Etapa | Sintoma no chamado | Defeito plantado na imagem | Ajuste que corrige | Aulas |
|---|---|---|---|---|
| 1 | "O usuário é deslogado poucos segundos depois de entrar" | Validade do token embutida em ≤ 30 s | variável de validade do token | básico 04, médio 04 |
| 2 | "O login dá certo, mas a próxima chamada responde 401" | O cookie de sessão sai com `Path=/auth`, e as rotas ficam em `/api` | variável com os atributos do cookie | básico 03 |
| 3 | "Metade das requisições dá 401, aleatoriamente" | Duas réplicas da `api` atrás do `proxy`. Sem segredo configurado, cada réplica gera o seu na inicialização | variável do segredo de assinatura (o mesmo nas duas) | médio 02 |
| 4 | "Os tokens do `login` são recusados pelo `relatorios`" | Emissor esperado `https://auth.interno.lab/` (com barra) × emitido `https://auth.interno.lab` | variável do emissor esperado (em qualquer lado, desde que coerente) | médio 01 |
| 5 | "Desde a troca de chave de ontem, o `relatorios` recusa todos os tokens" | `login` assina RS256 com `kid` novo e publica JWKS; `relatorios` lê as chaves de um arquivo embutido, com o `kid` antigo | variável com a origem das chaves (URL do JWKS) | médio 02 |
| 6 | Pentest: "um token de um ex-funcionário, de meses atrás, ainda funciona" (o token vem no chamado) | Tolerância de relógio embutida de 10 anos (o chamado continua reproduzindo por anos, mesmo com o token fixo) | variável de tolerância de relógio | médio 01, avançado 01 |
| 7 | Pentest: "dá para entrar como admin sem senha" | A API aceita `alg: none` na lista de algoritmos | variável da lista de algoritmos aceitos | avançado 01 |
| 8 | Pentest: "conseguimos assinar tokens como se fôssemos a API" | Segredo HS256 que está numa lista de senhas comuns | variável do segredo de assinatura | médio 02, avançado 01 |

Regras dos chamados de segurança (6, 7 e 8):

- O `CHAMADO.md` pede **prova antes da correção**: o relatório do aluno tem de incluir o comando que executa o ataque e o status 200 devolvido pela API. A skill `/avaliar-projeto` exige essa prova no item "Causa correta e evidência reproduzível".
- O `verificar` repete o ataque e exige 401. Também exige que o login legítimo continue funcionando, para que "desligar a API" não conte como correção.
  - Etapa 6: o token antigo do chamado.
  - Etapa 7: um token com `alg: none`.
  - Etapa 8: quebra pela lista de palavras e forja.
- Etapa 8: a correção põe um segredo forte no `correcao.yaml`. O `CHAMADO.md` avisa que, fora do laboratório, o segredo vem de um cofre ou variável de ambiente, nunca do Git.
- Etapa 6: o token do chamado precisa ter sido assinado com o segredo fixo da imagem, gerado uma vez e versionado. Isso não é pista: o token é o dado do pentest.

Ferramentas (decisão do builder no detalhe):
- O serviço `ferramentas` precisa permitir decodificar, forjar e quebrar tokens sem instalar nada.
- **Decisão do designer:** imagem derivada de `nicolaka/netshoot` (tag fixa), com Node 24 e uma lista de senhas comuns em `/lab/` (nome neutro).
- As aulas que mostram ataque usam esse mesmo serviço, como em Redes.

Etapa 2: o sintoma nasce no navegador, mas o `verificar` usa `curl` com cookie jar, que respeita `Path`. **Decisão do builder:** incluir ou não uma página `front` para o aluno ver o problema no navegador.

Decisões do designer depois da checagem do builder:

- **Etapa 2 em HTTPS.** Um proxy termina TLS com uma PKI de laboratório, como na etapa 7 de Redes, e o `ferramentas` confia na CA. Motivo: o `curl` não envia um cookie `Secure` por HTTP a um host que não seja `localhost`. Em HTTP, o aluno que seguisse a aula básico 03 e pusesse `Secure` reprovaria. As outras etapas podem ficar em HTTP.
- **Correções "de contorno" passam no `verificar` e são barradas pela skill**, pela regra 3 do formato comum ("correção coerente com a causa"). Casos conhecidos:
  - na etapa 6, trocar o segredo invalida o token antigo, mas deixa a tolerância aberta;
  - na etapa 3, sessão fixa no proxy (`ip_hash`) mascara segredos diferentes.

  O `SKILL.md` continua genérico. Ele só ganha a regra geral: "conferir se a correção remove a causa ou só o sintoma testado".
- **Etapa 3:** o `verificar` usa um único token e chama **as duas réplicas diretamente**, além do `proxy`. Isso testa o sintoma "o token vale em qualquer réplica", e a sessão fixa no proxy deixa de passar.
- **Etapa 7:** a `jose` recusa `alg: none` de fábrica. O serviço dessa etapa valida de outro jeito: à mão, ou com `jsonwebtoken` configurado para aceitar o algoritmo. A aula avançado 01 usa esse contraste ("a biblioteca certa já te protege").
- **Palavras proibidas:** o teste barra "resposta" nos arquivos do zip. Os chamados de segurança pedem "o status 200 devolvido pela API".

## Mudanças na infraestrutura existente (generalizar de `redes` para qualquer curso)

O laboratório de Redes deixou partes presas ao nome `redes`. Elas passam a valer para todo `laboratorios/<curso>/`:

- `.github/workflows/laboratorios.yml`: a matriz dinâmica descobre `laboratorios/*/etapa-*/` e passa `curso` e `etapa` para `testar-etapa.sh <curso> <N>` e para a publicação. As imagens de Redes já publicadas não podem ser regravadas: a regra de pular tag existente continua.
- `tests/laboratorio.test.ts`: as verificações de `projetos/redes` passam a rodar para cada `projetos/<curso>` que tenha `cenarios/`. Entre elas: nenhuma palavra proibida no zip, imagens com nome e versão coerentes com `laboratorios/<curso>/etapa-N/<servico>/VERSION`, e workflow multiplataforma.
- `laboratorios/testar-etapa.sh` já recebe `<curso>` e só precisa ser conferido.
- O servidor de Redes (`laboratorios/redes/comum/`) não é alterado. Autenticação tem o seu próprio `comum/`.
- `src/content/trilhas/backend-devops.yaml`: incluir `autenticacao` depois de `redes`.
- `README.md` da raiz: linha do curso na tabela, trilha e menção ao laboratório de Autenticação. `CONTRIBUTING.md`: só se algum passo de "Como criar um laboratório" mudar com a generalização.

## Projeto (`projetos/autenticacao/`)

Mesma estrutura de `projetos/redes/`:
- `README.md` com roadmap de 8 etapas, 4 itens cada, títulos iguais aos dos `CHAMADO.md`;
- `CLAUDE.md`;
- `diagnosticos/MODELO.md`;
- `cenarios/etapa-1..8/{compose.yaml, CHAMADO.md, verificar.sh, verificar.ps1}`;
- `.claude/skills/avaliar-projeto/SKILL.md` genérica.

Imagens: `ghcr.io/ricardoalves-dev/dev-hub-lab-autenticacao-etapa-N-<servico>:<VERSION>`, versão inicial `1.0.0`.

## Fluxo de entrega

Gitflow (decisão do autor): o trabalho acontece em `feature/curso-autenticacao`, criada a partir de `develop`, e volta para `develop`. A release `v1.2.0` sai depois, por `release/1.2.0` → `main` com tag → back-merge em `develop`.

## O que fica para o builder

- Textos das aulas, quizzes e `NaReuniao`, seguindo o `CONTRIBUTING.md`.
- Cor do curso (hex), nomes exatos das variáveis de ajuste (neutros, como em Redes), portas e sub-redes (sem colidir com as de Redes, para os dois laboratórios poderem rodar juntos).
- Como cada serviço comum implementa o defeito, desde que ele não seja legível no zip.
