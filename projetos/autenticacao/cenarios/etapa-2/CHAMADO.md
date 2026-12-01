# O login dá certo, mas a próxima chamada responde 401

## O que chegou

> Oi! O pessoal do front reclamou de um comportamento estranho: o login responde direitinho, a senha está certa, mas a chamada seguinte à API volta "não autorizado". Quem está testando pelo navegador vê o cookie de sessão chegar depois do login e, mesmo assim, a tela de perfil não carrega. Nada está fora do ar e o certificado está em dia. Não mexemos no compose. Consegue dar uma olhada?

O esperado: quem entra com `ana` e guarda os cookies que recebeu consegue chamar `GET /api/perfil` e recebe `200`.

Usuário de teste: `ana`, senha `ana-senha-do-lab`.

## Como subir

Nesta pasta (`cenarios/etapa-2`):

```sh
docker compose up -d
```

A API (`api`) fica atrás de um proxy HTTPS (`proxy`), que atende em `https://app.interno.lab` dentro da rede do cenário. As ferramentas de diagnóstico (`curl`, `openssl`, `node` e outras) estão no serviço `ferramentas`, na mesma rede, e a CA do laboratório está em `/lab/ca.crt`:

```sh
docker compose exec ferramentas bash
```

Para entrar e chamar a API a partir dele, guardando os cookies num arquivo (`-c`) e reenviando-os depois (`-b`):

```sh
curl --cacert /lab/ca.crt -c /tmp/cookies.txt -X POST -H 'Content-Type: application/json' \
  -d '{"usuario":"ana","senha":"ana-senha-do-lab"}' https://app.interno.lab/auth/login
curl --cacert /lab/ca.crt -b /tmp/cookies.txt https://app.interno.lab/api/perfil
```

### Pelo navegador

O cenário publica a porta `9090` do seu computador. Abra `https://localhost:9090`. O navegador vai avisar que a conexão não é segura, porque o certificado foi emitido pela CA do laboratório, que ele não conhece: use "Avançado" e prossiga mesmo assim (ou, se preferir, copie a CA do kit com `docker compose cp ferramentas:/lab/ca.crt ./ca.crt` e importe o `ca.crt` no navegador como autoridade confiável; é opcional. No Git Bash do Windows, prefixe o comando com `MSYS_NO_PATHCONV=1`). A página em si não traz interface; use o console do navegador (F12 → Console) para chamar a API:

```js
await fetch('/auth/login', {method: 'POST', headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({usuario: 'ana', senha: 'ana-senha-do-lab'})}).then(r => r.status)
await fetch('/api/perfil').then(r => r.status)
```

Para ver o cookie que o servidor mandou, abra F12 → Application (Aplicativo) → Cookies → `https://localhost:9090`. Na aba Network, clicando numa requisição, o cabeçalho `Set-Cookie` aparece no retorno do servidor e o `Cookie` aparece (ou não) na requisição seguinte.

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
2. Registre a investigação em `diagnosticos/etapa-2.md`, na raiz do projeto, seguindo o `diagnosticos/MODELO.md`.
