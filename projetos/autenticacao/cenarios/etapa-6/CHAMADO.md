# Um token de um ex-funcionário, de meses atrás, ainda funciona

## O que chegou

> Oi! Fizemos um pentest na API e o relatório trouxe um achado que preocupa: o token de acesso de um ex-funcionário, o `carlos`, que saiu da empresa em agosto, ainda é aceito pela API hoje, meses depois. Ninguém tem a senha dele, mas o token continua circulando num arquivo de backup. Os logins de quem está ativo funcionam normalmente e não queremos tirar a API do ar. Não mexemos no compose. Consegue dar uma olhada?

O token do achado (ele já traz a data de validade que o próprio sistema gravou):

```
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJjYXJsb3MiLCJwYXBlbCI6InVzdWFyaW8iLCJpYXQiOjE3ODAyNzIwMDAsImV4cCI6MTc4ODIyMDc5OX0.VBuDLpHSS_5OFM0_7vZnDVLw9rSP9d3-wHXp-QdwSTc
```

O esperado: esse token deixa de ser aceito e `GET /api/perfil` devolve `401` com ele. Quem entra com `ana` continua usando a API normalmente, com `200` em `GET /api/perfil`.

No relatório da investigação, inclua a prova do ataque: o comando que você rodou com o token do ex-funcionário e o status `200` devolvido pela API antes da correção, e o `401` depois dela.

Usuário de teste: `ana`, senha `ana-senha-do-lab`.

## Como subir

Nesta pasta (`cenarios/etapa-6`):

```sh
docker compose up -d
```

A API é o serviço `api` (porta 8080 dentro da rede do cenário). As ferramentas de diagnóstico (`curl`, `openssl`, `node` e outras) estão no serviço `ferramentas`, na mesma rede:

```sh
docker compose exec ferramentas bash
```

Para entrar e chamar a API a partir dele:

```sh
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"usuario":"ana","senha":"ana-senha-do-lab"}' http://api:8080/auth/login
curl -s -H "Authorization: Bearer <token>" http://api:8080/api/perfil
```

Algumas imagens não têm shell. Para ler um arquivo de dentro de um serviço assim, copie-o para um arquivo local com `docker compose cp <serviço>:<caminho> ./copia.txt` e abra o `copia.txt`.

No Git Bash do Windows, caminhos absolutos (que começam com `/`) usados em comandos são reescritos antes de chegar ao contêiner; nesse caso, prefixe o comando com `MSYS_NO_PATHCONV=1`.

Se o `docker compose up` falhar com "port is already allocated" ou "Pool overlaps with other one", derrube a etapa anterior e outras pilhas que estejam de pé (`docker compose down` na pasta delas e `docker network prune`) e tente de novo.

Para derrubar tudo ao final: `docker compose down`.

## Ajustes que você pode fazer no correcao.yaml

A correção vai num arquivo `correcao.yaml`, nesta pasta, que o Compose aplica por cima do `compose.yaml` (override). Não altere o `compose.yaml` nem as imagens: tudo o que dá para ajustar está nesta lista, e a lista é a mesma em todos os chamados. Descobrir qual ajuste resolve é parte do diagnóstico.

**Variáveis dos serviços Node** (o mesmo servidor em todos os chamados, seja qual for o nome do serviço):

| Variável | O que controla |
|---|---|
| `PORT` | porta em que o servidor aceita conexões |
| `LOG_LEVEL` | quantidade de log: `debug`, `info`, `warn` ou `error` (`debug` mostra os cabeçalhos de cada requisição e o motivo de cada 401) |
| `JWT_SEGREDO` | segredo usado para assinar e validar tokens HS256 |
| `JWT_ALGORITMOS` | algoritmos de assinatura aceitos na validação, separados por vírgula |
| `JWT_EMISSOR` | emissor (`iss`) gravado nos tokens emitidos e exigido nos tokens recebidos |
| `JWT_AUDIENCIA` | audiência (`aud`) gravada nos tokens emitidos e exigida nos tokens recebidos |
| `JWT_VALIDADE` | validade dos tokens emitidos, em segundos |
| `JWT_TOLERANCIA` | tolerância de diferença de relógio na validação, em segundos |
| `JWT_CHAVES` | de onde vêm as chaves públicas RS256 usadas na validação: caminho de um arquivo JWKS no contêiner ou URL `http(s)://` de um JWKS |
| `JWT_CHAVE_PRIVADA` | caminho, no contêiner, da chave privada RS256 (PEM) usada para assinar; o `kid` vem do arquivo de mesmo nome terminado em `.kid` |
| `COOKIE_ATRIBUTOS` | atributos do cookie `sessao`, escritos como vêm depois de `sessao=<token>; ` |

```yaml
services:
  nome-do-servico:
    environment:
      LOG_LEVEL: debug
```

**Arquivos de configuração do nginx (ou outro arquivo que um serviço leia)**, montados como config inline do Compose (Docker Compose 2.23 ou mais novo). O conteúdo vai dentro do próprio `correcao.yaml` (não aponte para arquivos por caminho; um `$` literal se escreve `$$`), e o `target` é o caminho que o programa lê dentro do contêiner, que você descobre investigando o contêiner (`docker compose exec <serviço> sh`):

```yaml
configs:
  minha-config:
    content: |
      # conteúdo completo do arquivo
services:
  nome-do-servico:
    configs:
      - source: minha-config
        target: /caminho/do/arquivo/no/conteiner
```

Para aplicar a correção, suba o cenário de novo com os dois arquivos:

```sh
docker compose -f compose.yaml -f correcao.yaml up -d
```


## Quando terminar

1. Com o cenário de pé (e a correção aplicada), rode nesta pasta `sh verificar.sh` (Linux, macOS ou Git Bash) ou `./verificar.ps1` (PowerShell; se a política de execução bloquear, use `powershell -ExecutionPolicy Bypass -File verificar.ps1`). Ele imprime `OK` quando o sintoma sumiu ou `AINDA COM PROBLEMA` quando continua.
2. Registre a investigação em `diagnosticos/etapa-6.md`, na raiz do projeto, seguindo o `diagnosticos/MODELO.md`.
