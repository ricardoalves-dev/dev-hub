# Projeto final: Laboratório de diagnóstico de rede

## Visão geral

Este projeto não pede para você construir nada. Ele pede para você **investigar**.

São oito chamados, cada um como chegaria no trabalho: alguém descreve um sintoma ("o cliente não consegue se conectar", "a chamada fica carregando até dar timeout") e pede ajuda. Cada chamado vem com um cenário pronto em Docker Compose, que sobe com um comando e reproduz o sintoma na sua máquina. O seu trabalho é descobrir **por que** aquilo acontece, provar com comandos e saídas reais, aplicar uma correção e saber explicar o que houve em poucas frases, como faria numa reunião.

Os arquivos do cenário parecem corretos de propósito. A causa não está escrita em lugar nenhum do zip: ela só aparece com ferramentas (`curl`, `dig`, `ss`, `tcpdump`, `openssl` e companhia), do jeito que aparece num ambiente real. Chutar não adianta; o método de diagnóstico por camadas das aulas, sim.

---

## Pré-requisitos

- **Docker 28 ou mais novo**, em execução (Docker Desktop no Windows e no macOS, Docker Engine no Linux).
- **Docker Compose v2.23 ou mais novo** (`docker compose version`). Essa versão é necessária para as configs inline (`configs:` com `content:`) que você pode usar no `correcao.yaml`.
- Um terminal: no Linux e no macOS, o padrão; no Windows, **PowerShell** ou **Git Bash**.
- Internet na primeira subida de cada cenário, para baixar as imagens.

Você não precisa instalar nenhuma ferramenta de rede no seu computador. Todo cenário tem um serviço `ferramentas`, na mesma rede dos outros serviços, com o kit completo:

```sh
docker compose exec ferramentas bash
```

---

## Estrutura

```text
cenarios/
  etapa-1/
    CHAMADO.md      o chamado: sintoma, como subir e ajustes disponíveis
    compose.yaml    o cenário (não altere)
    verificar.sh    confere se o sintoma sumiu (Linux, macOS, Git Bash)
    verificar.ps1   o mesmo, para PowerShell
  etapa-2/
  ...
diagnosticos/
  MODELO.md         o modelo de relatório de cada etapa
```

---

## Como trabalhar em cada etapa

1. **Leia o chamado** em `cenarios/etapa-N/CHAMADO.md`. Ele descreve o sintoma, o comportamento esperado e os ajustes que existem para a correção.
2. **Suba o cenário**, na pasta da etapa:

   ```sh
   cd cenarios/etapa-N
   docker compose up -d
   ```

3. **Investigue.** Levante hipóteses, teste uma de cada vez e anote também as que descartou. Cada contêiner tem a sua própria pilha de rede: para saber em que endereço e porta um serviço escuta, rode o comando dentro dele (`docker compose exec <serviço> ...`), não no seu computador. Para ler um arquivo de dentro de um serviço sem shell, copie-o para um arquivo local com `docker compose cp <serviço>:<caminho> ./copia.txt`.
4. **Registre** a investigação em `diagnosticos/etapa-N.md`, copiando o `diagnosticos/MODELO.md`. Cole as saídas reais dos comandos, não um resumo delas.
5. **Corrija sem alterar o `compose.yaml` nem as imagens.** A correção vai num arquivo novo, `cenarios/etapa-N/correcao.yaml`, que o Compose aplica por cima do `compose.yaml` (override). Os ajustes possíveis estão listados no `CHAMADO.md` de cada etapa e são os mesmos em todos os chamados: variáveis de ambiente dos serviços ou arquivos de configuração montados como **config inline** do Compose. Na config inline, o conteúdo completo do arquivo vai dentro do próprio `correcao.yaml`, em `configs:` → `content:`, e o `target` é o caminho que o programa lê dentro do contêiner. O bloco de exemplo genérico está no `CHAMADO.md`. Suba de novo com os dois arquivos:

   ```sh
   docker compose -f compose.yaml -f correcao.yaml up -d
   ```

6. **Verifique**, na pasta da etapa e com o cenário de pé:

   ```sh
   sh verificar.sh
   ```

   No PowerShell do Windows: `./verificar.ps1` (se a política de execução bloquear, `powershell -ExecutionPolicy Bypass -File verificar.ps1`). O script usa o `correcao.yaml` sozinho quando ele existe e imprime `OK` quando o sintoma sumiu ou `AINDA COM PROBLEMA` quando continua. Ele testa só o sintoma: passar no `verificar` não prova que você achou a causa, por isso o relatório também é avaliado.
7. **Derrube o cenário** ao terminar: `docker compose down`.
8. **Faça o commit** do relatório e do `correcao.yaml` e rode `/avaliar-projeto`.

### Dica para o Git Bash no Windows

O Git Bash reescreve caminhos absolutos (que começam com `/`) antes de passá-los ao Docker, então um `docker compose exec api cat /caminho/arquivo` chega quebrado ao contêiner. Prefixe o comando com `MSYS_NO_PATHCONV=1`:

```sh
MSYS_NO_PATHCONV=1 docker compose exec <serviço> cat /caminho/do/arquivo
```

---

## Como a etapa é avaliada

Cada etapa só conta como concluída com os quatro itens atendidos:

1. **Relatório completo:** todas as seções do `MODELO.md` preenchidas, com saídas de comandos reais.
2. **Causa com evidência reproduzível:** a causa declarada é a causa real do sintoma, e os comandos citados, rodados de novo, mostram o que o relatório diz que mostram.
3. **Correção que faz o `verificar` passar:** com o `correcao.yaml` aplicado, o `verificar` imprime `OK`, e a correção age sobre a causa, não contorna o sintoma (por exemplo, mudar quem chama em vez de consertar quem está com problema, ou consertar um consumidor e quebrar outro).
4. **Explicação de reunião:** de 2 a 4 frases, curtas, precisas e consistentes com a causa.

---

## Roadmap

Checklist do laboratório, uma etapa por chamado, na ordem em que as aulas preparam cada assunto. Os checkboxes são o seu progresso: a skill `/avaliar-projeto` marca os de uma etapa quando ela estiver 100% atendida.

### Etapa 1 — A API está fora do ar, mas o contêiner está de pé
- [ ] Relatório completo em `diagnosticos/etapa-1.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-1/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 2 — O cliente não consegue se conectar à API
- [ ] Relatório completo em `diagnosticos/etapa-2.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-2/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 3 — O cliente chama a API pelo nome interno e não consegue o retorno esperado
- [ ] Relatório completo em `diagnosticos/etapa-3.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-3/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 4 — A chamada à API fica carregando até dar timeout
- [ ] Relatório completo em `diagnosticos/etapa-4.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-4/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 5 — O navegador diz que a página redirecionou muitas vezes
- [ ] Relatório completo em `diagnosticos/etapa-5.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-5/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 6 — A API responde no Postman, mas a tela do navegador fica sem tarefas
- [ ] Relatório completo em `diagnosticos/etapa-6.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-6/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 7 — O cliente de integração recusa o certificado do proxy
- [ ] Relatório completo em `diagnosticos/etapa-7.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-7/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

### Etapa 8 — Os usuários recebem "502 Bad Gateway"
- [ ] Relatório completo em `diagnosticos/etapa-8.md`
- [ ] Causa identificada com evidência reproduzível
- [ ] Correção em `cenarios/etapa-8/correcao.yaml` que faz o `verificar` passar
- [ ] Explicação de reunião curta e consistente com a causa

---

## Como usar a avaliação

Este projeto traz uma skill do Claude Code em `.claude/skills/avaliar-projeto/`. Ela é um **avaliador**: lê o seu relatório, sobe o cenário da etapa, investiga por conta própria para conferir a causa que você declarou, roda de novo alguns dos comandos que você citou e testa o seu `correcao.yaml` com o `verificar`. Ela precisa do Docker em execução na máquina em que o Claude Code está aberto.

Ela **nunca diz qual é a causa nem sugere a correção**. Quando falta algo, ela aponta a pergunta que o seu relatório ainda não respondeu ("a evidência mostra que a conexão falha, mas não mostra por quê"). E ela nunca escreve o relatório nem o `correcao.yaml` por você.

Abra o Claude Code na pasta do projeto e use um dos modos:

```text
/avaliar-projeto
```

Avalia **só a primeira etapa pendente** do roadmap. Se os 4 itens estiverem atendidos, marca os checkboxes dessa etapa neste README. Se faltar algo, não altera nada e diz qual pergunta ainda está sem resposta.

```text
/avaliar-projeto completo
```

Avalia **todas as etapas** e gera um relatório geral. Nesse modo, **nenhum arquivo é alterado**, nem os checkboxes.

Dicas:

- A avaliação sobe e derruba os cenários (`docker compose down -v`). Não deixe nada importante dentro dos contêineres.
- Faça o commit do relatório e da correção antes de rodar a avaliação.
- Rode `/avaliar-projeto` ao terminar cada etapa, antes de passar para a próxima.

Bom diagnóstico! 🔎
