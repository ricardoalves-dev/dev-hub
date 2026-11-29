# O cliente chama a API pelo nome interno e não consegue o retorno esperado

## O que chegou

> Oi! O serviço de relatórios chama a API pelo nome `api.interno.lab`, na porta 8080, e deixou de funcionar depois que subi o ambiente local com o compose do projeto: a requisição para `http://api.interno.lab:8080/health` não chega na API. O contêiner da `api` aparece como `Up`, os logs dela mostram a API iniciando normalmente e a chamada direta pelo nome do serviço (`http://api:8080/health`) funciona. Consegue investigar?

O esperado: `GET http://api.interno.lab:8080/health`, feito a partir do serviço `ferramentas`, devolve `200` com o corpo da própria API (`{"status":"ok"}`).

## Como subir

Nesta pasta (`cenarios/etapa-3`):

```sh
docker compose up -d
```

As ferramentas de diagnóstico (`curl`, `dig`, `ss`, `tcpdump`, `openssl` e outras) estão no serviço `ferramentas`, que está na mesma rede dos outros serviços:

```sh
docker compose exec ferramentas bash
```

Cada contêiner tem a sua própria pilha de rede. Para ver em que endereço e porta um serviço está escutando, rode o comando dentro dele (`docker compose exec <serviço> ...`), não no seu computador.

Algumas imagens não têm shell. Para ler um arquivo de dentro de um serviço assim, copie-o para um arquivo local com `docker compose cp <serviço>:<caminho> ./copia.txt` e abra o `copia.txt`.

No Git Bash do Windows, caminhos absolutos (que começam com `/`) usados em comandos são reescritos antes de chegar ao contêiner; nesse caso, prefixe o comando com `MSYS_NO_PATHCONV=1`.

Se o `docker compose up` falhar com "port is already allocated" ou "Pool overlaps with other one", derrube a etapa anterior e outras pilhas que estejam de pé (`docker compose down` na pasta delas e `docker network prune`) e tente de novo.

Para derrubar tudo ao final: `docker compose down`.

## Ajustes que você pode fazer no correcao.yaml

A correção vai num arquivo `correcao.yaml`, nesta pasta, que o Compose aplica por cima do `compose.yaml` (override). Não altere o `compose.yaml` nem as imagens: tudo o que dá para ajustar está nesta lista, e a lista é a mesma em todos os chamados. Descobrir qual ajuste resolve é parte do diagnóstico.

**Variáveis do servidor da API** (o mesmo servidor em todos os chamados):

| Variável | O que controla |
|---|---|
| `HOST` | endereço de rede em que o servidor aceita conexões |
| `PORT` | porta em que o servidor aceita conexões |
| `CORS_ORIGENS` | origens (`esquema://host:porta`) de onde um navegador pode chamar a API, separadas por vírgula |
| `LOG_LEVEL` | quantidade de log: `debug`, `info`, `warn` ou `error` (`debug` mostra os cabeçalhos de cada requisição) |

```yaml
services:
  api:
    environment:
      LOG_LEVEL: debug
```

**Arquivos de configuração de nginx, CoreDNS ou firewall**, montados como config inline do Compose (Docker Compose 2.23 ou mais novo). O conteúdo vai dentro do próprio `correcao.yaml` (não aponte para arquivos por caminho), e o `target` é o caminho que o programa lê dentro do contêiner, que você descobre investigando o contêiner (`docker compose exec <serviço> sh`):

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
2. Registre a investigação em `diagnosticos/etapa-3.md`, na raiz do projeto, seguindo o `diagnosticos/MODELO.md`.
