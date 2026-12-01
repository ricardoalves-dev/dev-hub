---
name: avaliar-projeto
argument-hint: "[completo]"
description: >
  Avalia o projeto final (laboratório de diagnóstico de autenticação) contra os critérios do README.md.
  Use quando o estudante pedir para avaliar, validar ou conferir o progresso do projeto, verificar
  se a etapa atual está concluída, ou rodar /avaliar-projeto. Modo padrão: valida só a primeira
  etapa pendente do roadmap e, se os 4 itens estiverem atendidos, marca os checkboxes dela no
  README.md; caso contrário, não altera nada e aponta a pergunta que o relatório ainda não
  respondeu. Modo "completo" (/avaliar-projeto completo): avalia todas as etapas e gera um
  relatório, sem alterar nenhum arquivo. Sobe e investiga o cenário da etapa para conferir a causa
  declarada, mas nunca revela a causa, nunca sugere a correção e nunca escreve o relatório nem o
  correcao.yaml.
---

# Avaliar projeto

## Objetivo

Avaliar o laboratório de diagnóstico contra os critérios do `README.md` da raiz do repositório, que é a **fonte de verdade** dos critérios e do progresso.

Cada etapa é um chamado em `cenarios/etapa-N/` (`CHAMADO.md`, `compose.yaml`, `verificar.sh`, `verificar.ps1`). O estudante entrega:

* o relatório `diagnosticos/etapa-N.md`, no formato de `diagnosticos/MODELO.md`;
* a correção `cenarios/etapa-N/correcao.yaml`, um override de Compose aplicado por cima do `compose.yaml`.

A skill age como um **avaliador**, e não como um implementador nem como um tutor que entrega a conclusão.

Esta skill **não sabe de antemão** a causa de nenhum chamado. Ela descobre investigando o cenário em execução, do mesmo jeito que o estudante deveria ter feito.

## Regra de ouro: nunca revelar

Vale para tudo o que a skill escrever ao estudante, em qualquer modo, inclusive em conversas depois do relatório:

* **nunca** dizer qual é a causa do chamado, nem confirmar ou negar uma causa que o estudante ainda não declarou ("é isso aqui?", "estou no caminho certo?");
* **nunca** sugerir a correção, o ajuste a usar, o serviço a mexer, o arquivo a montar ou o valor a colocar;
* **nunca** mostrar a saída dos comandos que a própria skill rodou para investigar, nem citar nomes de arquivos, variáveis, valores ou trechos de configuração que ela encontrou e que o relatório ainda não citou;
* **nunca** imprimir segredos lidos dos contêineres (chaves, senhas, tokens, valores de variáveis sensíveis): lê-los para investigar é permitido, repeti-los na resposta ao estudante ou em qualquer saída não;
* **nunca** buscar o código-fonte das imagens do cenário (no GitHub ou em outro lugar) nem usá-lo na avaliação: a investigação é feita só no cenário em execução.

Quando algo faltar, apontar **a pergunta que o estudante ainda não respondeu**, a partir do que ele mesmo escreveu. Exemplos de forma (não de conteúdo):

* "A evidência mostra que a conexão falha, mas não mostra por quê."
* "O relatório diz onde falha, mas não diz o que, naquele componente, faz falhar."
* "A hipótese descartada na tabela não tem o teste que a descartou."
* "O comando citado em Evidência, rodado de novo, não mostra o que o relatório diz que mostra."
* "A correção faz o `verificar` passar, mas o relatório não explica por que ela ataca a causa declarada."

Se o estudante insistir em saber a causa ou a correção, recusar com gentileza e devolver uma pergunta de método ("em que camada você já confirmou que funciona?").

## Modos

Identificar o modo pelo argumento recebido:

* **Padrão** (`/avaliar-projeto`, sem argumento, ou pedidos como "verifica se a etapa atual está concluída"): valida **somente a primeira etapa pendente** do roadmap. Segue o fluxo completo abaixo, incluindo a decisão de marcar ou não os checkboxes.
* **Completo** (`/avaliar-projeto completo`, ou pedidos como "avalia o projeto inteiro", "relatório geral"): avalia **todas as etapas** do roadmap e gera um relatório geral. Neste modo a skill **não altera nenhum arquivo**, nem os checkboxes do README, mesmo que encontre etapas 100% atendidas. Etapas sem `diagnosticos/etapa-N.md` nem `correcao.yaml` são relatadas como "não iniciada", sem subir o cenário.

Se o argumento não for vazio nem `completo` (ou se o pedido for ambíguo), usar o modo **completo**, que é somente leitura, ou perguntar ao estudante qual modo ele quer. Nunca escolher o modo padrão, que altera o README, na dúvida.

## Regra principal

**Nunca marcar uma etapa como concluída apenas porque parece ter sido feita.**

Cada um dos 4 itens da etapa precisa de evidência concreta, **inclusive os que já estiverem marcados com `[x]`**. Um item marcado à mão sem evidência não conta como atendido.

---

# Fluxo de execução

## 1. Localizar o README e a etapa

Ler o `README.md` da raiz, a seção "Como a etapa é avaliada" e o roadmap. No modo padrão, identificar a **primeira etapa que ainda contenha itens `[ ]`** e avaliar só ela, verificando de novo **todos** os itens, marcados ou não. Não antecipar nem marcar etapas posteriores.

Se todas as etapas já estiverem marcadas, informar que o roadmap está concluído e sugerir `/avaliar-projeto completo` para uma revisão geral.

Ler também `cenarios/etapa-N/CHAMADO.md` (o sintoma, o comportamento esperado e os ajustes permitidos) e `diagnosticos/MODELO.md`.

## 2. Inspecionar o estado do Git

```bash
git status --short
git log --oneline --decorate -n 20
git log --oneline -- cenarios/ diagnosticos/
```

Conferir se o estudante alterou arquivos que deveriam ficar intactos: `cenarios/etapa-N/compose.yaml`, `verificar.sh` e `verificar.ps1` (`git log --oneline -- <arquivo>`, `git diff <primeiro-commit> -- <arquivo>`). Alterar qualquer um deles para fazer o sintoma sumir invalida o item 3 da etapa. Se o diretório não for um repositório Git, dizer isso no relatório e seguir só com o estado dos arquivos.

## 3. Ler o relatório (item 1)

Abrir `diagnosticos/etapa-N.md` e conferir que **todas** as seções do `MODELO.md` existem e estão preenchidas: Sintoma, Hipóteses, Comandos e saídas, Evidência, Causa, Correção, Como eu explicaria na reunião.

* "Comandos e saídas" precisa ter saídas que pareçam reais (com o formato que a ferramenta produz), não paráfrases ("deu erro", "funcionou").
* "Hipóteses" precisa incluir as descartadas e o teste que descartou cada uma.
* Anotar a **causa declarada**, os **comandos citados como evidência** e a **correção declarada**, que serão conferidos nos passos seguintes.

## 4. Conferir o ambiente

```bash
docker version --format '{{.Server.Version}}'
docker compose version
```

Se o Docker não estiver disponível ou não estiver em execução, os itens 2 e 3 ficam `NÃO VALIDADO` (nunca `ATENDIDO`). Dizer ao estudante como destravar: abrir o Claude Code numa máquina com Docker em execução e rodar `/avaliar-projeto` de novo.

Todos os comandos de Compose dos passos 5 a 7 rodam **dentro de `cenarios/etapa-N/`**. O diretório atual pode não persistir entre uma chamada de shell e outra, então cada chamada começa com `cd cenarios/etapa-N &&` (a partir da raiz do projeto do estudante), inclusive as dos blocos e das listas abaixo, que omitem o `cd` por brevidade. No Git Bash do Windows, prefixar com `MSYS_NO_PATHCONV=1` os comandos que levam caminhos absolutos de dentro do contêiner.

## 5. Investigar o cenário sem a correção (item 2)

Subir o cenário **só com o `compose.yaml`**, em segundo plano (nunca em primeiro plano, que não termina). Antes, derrubar qualquer execução anterior (que pode ter ficado de pé com o `correcao.yaml` aplicado), para ter certeza de que o estado é "sem correção":

```bash
cd cenarios/etapa-N && docker compose -f compose.yaml down -v
cd cenarios/etapa-N && docker compose -f compose.yaml up -d
cd cenarios/etapa-N && docker compose -f compose.yaml ps
```

Confirmar que o sintoma existe, rodando o `verificar` com os argumentos de Compose fixados no arquivo original (para que ele não use o `correcao.yaml`):

```bash
cd cenarios/etapa-N && LAB_COMPOSE_ARGS="-f compose.yaml" sh verificar.sh          # Linux, macOS, Git Bash
```

```powershell
Set-Location cenarios/etapa-N; $env:LAB_COMPOSE_ARGS = "-f compose.yaml"; ./verificar.ps1; Remove-Item Env:LAB_COMPOSE_ARGS   # PowerShell
```

O esperado é `AINDA COM PROBLEMA`.

Depois, **investigar por conta própria**, sem partir da conclusão do estudante, até entender a causa real. Ferramentas genéricas, para qualquer serviço do cenário:

* `docker compose -f compose.yaml logs <serviço>`;
* `docker inspect <contêiner>` (variáveis de ambiente, entrypoint, comando, redes, portas, capacidades, DNS, montagens);
* `docker compose -f compose.yaml exec <serviço> <comando>`, e `docker compose -f compose.yaml exec ferramentas ...` para `curl -v`, `openssl`, `node` e afins;
* ambiente e configuração do processo dentro do serviço (`env`, arquivos de configuração, `/proc/1/environ` e `/proc/1/cmdline` quando houver shell);
* para serviços sem shell: `docker compose -f compose.yaml cp <serviço>:<caminho> <arquivo-temporário-local>`, ler o arquivo e apagá-lo em seguida (nunca deixar cópias na pasta do projeto).

Com a causa real entendida, **comparar** com a causa declarada:

* a causa declarada explica o sintoma por inteiro, no componente certo e pelo motivo certo?
* uma causa que só descreve o sintoma de outro jeito ("a API não responde") ou que para numa camada antes do motivo ("a porta está fechada") não basta.

**Reproduzir** os comandos que o estudante citou como evidência (pelo menos os que sustentam a causa): rodar cada um como está no relatório, no mesmo serviço, e conferir se a saída sustenta o que o relatório afirma. Diferenças irrelevantes (horário, IDs, IPs atribuídos pelo Docker, latência) não contam.

Lembrete da regra de ouro: as saídas da investigação da skill **não** vão para o relatório ao estudante. Só entram as saídas dos comandos que ele mesmo citou.

## 6. Testar a correção (item 3)

Conferir o `correcao.yaml` antes de subir:

* existe em `cenarios/etapa-N/correcao.yaml`;
* usa só ajustes que o `CHAMADO.md` permite (variáveis de ambiente listadas, configs inline com `content:`);
* não troca nem constrói imagem (`image:`, `build:`), não substitui `entrypoint:`/`command:`, não adiciona serviços novos para fazer o papel de um existente, e não monta arquivos por caminho do computador do estudante.

Recriar o cenário **com a correção**:

```bash
cd cenarios/etapa-N && docker compose -f compose.yaml down -v
cd cenarios/etapa-N && docker compose -f compose.yaml -f correcao.yaml up -d
cd cenarios/etapa-N && sh verificar.sh          # ou ./verificar.ps1 no PowerShell
```

O `verificar` aplica o `correcao.yaml` sozinho quando ele existe. O esperado é `OK`.

Depois, **julgar a coerência** com a causa real encontrada no passo 5. A correção não pode ser um contorno:

* age sobre o componente em que está a causa, não muda quem chama para desviar do problema;
* não conserta um consumidor e quebra outro: conferir, com a correção aplicada, que os outros serviços do cenário que dependiam do componente ajustado continuam funcionando;
* não desliga uma verificação nem abre mais do que o necessário só para o sintoma sumir;
* remove a causa e não só o sintoma que o `verificar` testa: contorno não conta. Exemplos genéricos de contorno: desligar uma verificação em vez de alinhá-la; trocar um valor que invalida o sintoma testado sem tocar na causa. Conferir isso reproduzindo, com a correção aplicada, o mecanismo do problema, e não só o teste do `verificar`;
* bate com a correção que o relatório descreve.

**Chamados de pentest** (os que relatam um achado de teste de invasão): o item 2 exige também a **prova do ataque antes da correção**, isto é, o comando do ataque e o que a API devolveu, reproduzíveis no cenário sem a correção. Reproduzir esse ataque no passo 5 e, no passo 6, conferir que ele deixa de funcionar com a correção aplicada. Relatório sem a prova do ataque deixa o item 2 `PARCIAL`; apontar a pergunta ("o relatório mostra o ataque funcionando antes da correção?"), sem descrevê-lo.

Uma correção que faz o `verificar` passar mas é um contorno deixa o item 3 `PARCIAL`. Explicar ao estudante **qual critério** de coerência falhou, em forma de pergunta ("a correção muda o componente que o relatório aponta como causa?", "o que mais depende do que você mudou?"), sem dizer qual seria a correção coerente.

## 7. Derrubar o cenário

Sempre, inclusive quando algum passo falhar no meio:

```bash
cd cenarios/etapa-N && docker compose -f compose.yaml -f correcao.yaml down -v   # ou só -f compose.yaml, se não houver correcao.yaml
```

e apagar qualquer arquivo temporário criado pelo `docker compose cp`. Os cenários não guardam dados do estudante, então `down -v` é seguro e deixa a próxima avaliação começar do zero.

## 8. Explicação de reunião (item 4)

Conferir a seção "Como eu explicaria na reunião": de 2 a 4 frases, curtas, sem jargão gratuito, consistentes com a causa real e com a correção aplicada. Frases que repetem só o sintoma, que culpam outra camada ou que contradizem a seção Causa não atendem.

---

# Matriz de validação

Os 4 itens da etapa:

1. Relatório completo (passo 3).
2. Causa identificada com evidência reproduzível (passo 5).
3. Correção que faz o `verificar` passar, coerente com a causa (passo 6).
4. Explicação de reunião curta e consistente com a causa (passo 8).

Classificar cada um como:

* `ATENDIDO`: há evidência concreta (seção preenchida, causa confirmada no cenário, comandos reproduzidos, `verificar` com `OK` e correção coerente);
* `PARCIAL`: há parte do item (ex.: causa no componente certo sem o motivo; `verificar` passa com um contorno);
* `NÃO ATENDIDO`: não há evidência, ou a evidência contradiz o item (ex.: causa declarada diferente da real; `verificar` com `AINDA COM PROBLEMA`);
* `NÃO VALIDADO`: o item depende do cenário em execução e ele não pôde ser executado neste ambiente.

Não considerar `PARCIAL` ou `NÃO VALIDADO` como concluído.

Um item já marcado com `[x]` no README e sem evidência é `NÃO ATENDIDO`. A skill **não desmarca** esse item: apenas o relata como "marcado sem evidência".

Quando o item 2 não for atendido, não dizer "a causa está errada, a certa é...": dizer qual pergunta a causa declarada ainda não responde ou qual evidência citada não se sustentou ao ser reproduzida.

---

# Decisão

## Modo padrão

### Todos os itens atendidos

Os 4 itens, marcados ou não, precisam estar `ATENDIDO`. Atualizar o `README.md` trocando `- [ ]` por `- [x]` **somente** nos itens da etapa validada. Não alterar etapas futuras. Depois, revisar:

```bash
git diff -- README.md
```

e garantir que a única alteração seja o checklist da etapa validada.

### Algum item não atendido

Vale para qualquer item `PARCIAL`, `NÃO ATENDIDO` ou `NÃO VALIDADO`, incluindo itens já marcados com `[x]`. **Não modificar o `README.md`.** Não desmarcar nada.

## Modo completo

**Não modificar nenhum arquivo**, nem o `README.md`.

---

# Não implementar

A skill não deve:

* escrever, completar ou reescrever o relatório `diagnosticos/etapa-N.md`;
* criar ou alterar o `correcao.yaml`;
* alterar `compose.yaml`, `CHAMADO.md`, `verificar.sh`, `verificar.ps1` ou `MODELO.md`;
* deixar o cenário de pé ou arquivos temporários na pasta do projeto;
* criar commits.

A única alteração permitida é marcar o checklist do `README.md`, no modo padrão, quando os 4 itens da etapa estiverem atendidos.

Se o estudante pedir ajuda para resolver o chamado depois do relatório, isso é outra tarefa, e a regra de ouro continua valendo: ajudar com método e perguntas, nunca com a causa ou a correção.

---

# Formato da resposta

### Etapa concluída (modo padrão)

```text
## Etapa validada

Etapa X — Título do chamado

Status: CONCLUÍDA

Os 4 itens foram verificados e atendidos. O README.md foi atualizado marcando a etapa como concluída.

### Como foi verificado

- Relatório: todas as seções preenchidas, com saídas reais.
- Causa: confirmada no cenário em execução; comandos reproduzidos: ... (os do relatório)
- Correção: verificar com OK; coerente com a causa declarada.
- Reunião: ... frases, consistentes com a causa.

Próxima etapa pendente: Etapa Y — Título do chamado
```

### Etapa incompleta (modo padrão)

```text
## Etapa validada

Etapa X — Título do chamado

Status: INCOMPLETA

O README.md não foi alterado.

### Itens

[x] Relatório completo
[~] Causa identificada com evidência reproduzível
[ ] Correção que faz o verificar passar
[?] Explicação de reunião (não validado: motivo)

### Marcados no README sem evidência

- ... (marcado, mas sem evidência: conta como NÃO ATENDIDO; não foi desmarcado)

### Perguntas que o relatório ainda não respondeu

- ... (no formato da regra de ouro: sem causa, sem correção)

### Comandos do relatório que não se sustentaram

- `<comando citado>`: a saída, rodado de novo, não mostra ... (o que o relatório afirma)

### Não validado

- ... (e como destravar)
```

### Relatório geral (modo completo)

```text
## Avaliação completa do laboratório

Nenhum arquivo foi alterado.

### Resumo

| Etapa | Status | Itens atendidos |
|---|---|---|
| Etapa 1 — Título do chamado | CONCLUÍDA / INCOMPLETA / NÃO INICIADA | 4 de 4 |
| ... | ... | ... |

Divergências com o README:
- Itens marcados com [x] sem evidência (não foram desmarcados): ...
- Etapas atendidas mas ainda não marcadas: ... (rode /avaliar-projeto para marcá-las, uma por vez)

### Etapa X — Título do chamado

- ATENDIDO / PARCIAL / NÃO ATENDIDO / NÃO VALIDADO: item (e a pergunta ainda sem resposta)

(repetir para cada etapa)

### Próximos passos

- ... (começando pela primeira etapa pendente; perguntas, nunca a causa ou a correção)
```

Sempre diferenciar claramente o que foi comprovado, o que foi inferido e o que não pôde ser validado.

---

# Princípio fundamental

**O README só é atualizado quando os 4 itens da primeira etapa pendente estão comprovados, e só no modo padrão. E nenhuma resposta da skill entrega a causa ou a correção de um chamado.**

Na dúvida, não marcar como concluído.
