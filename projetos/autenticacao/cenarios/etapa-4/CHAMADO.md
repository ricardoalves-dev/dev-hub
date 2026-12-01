# Os tokens do login são recusados pelo relatórios

## O que chegou

> Olá! Semana passada o serviço de login ganhou um endereço público novo e foi reconfigurado para ele. Desde então, quem entra normalmente não consegue abrir os relatórios: a tela do relatório responde "não autorizado" (401), mesmo com o login funcionando e o token recém-emitido. Os dois serviços estão no ar e o compose não foi mexido. Consegue dar uma olhada?

O esperado: quem entra com `ana` no `login` usa o mesmo token em `GET /api/relatorios` do `relatorios` e recebe `200`.

Usuário de teste: `ana`, senha `ana-senha-do-lab`.

## Como subir

Nesta pasta (`cenarios/etapa-4`):

```sh
docker compose up -d
```

São dois serviços Node (`login` e `relatorios`, porta 8080 dentro da rede do cenário). As ferramentas de diagnóstico (`curl`, `openssl`, `node` e outras) estão no serviço `ferramentas`, na mesma rede:

```sh
docker compose exec ferramentas bash
```

Para entrar no `login` e chamar o `relatorios` a partir dele:

```sh
curl -s -X POST -H 'Content-Type: application/json' \
  -d '{"usuario":"ana","senha":"ana-senha-do-lab"}' http://login:8080/auth/login
curl -s -H "Authorization: Bearer <token>" http://relatorios:8080/api/relatorios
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
2. Registre a investigação em `diagnosticos/etapa-4.md`, na raiz do projeto, seguindo o `diagnosticos/MODELO.md`.
