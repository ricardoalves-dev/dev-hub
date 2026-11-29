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
