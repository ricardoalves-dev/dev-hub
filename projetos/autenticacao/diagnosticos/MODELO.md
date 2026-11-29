# Etapa N: <título do chamado>

Copie este arquivo para `diagnosticos/etapa-N.md` e preencha todas as seções. Cole as saídas reais dos comandos (pode cortar linhas irrelevantes, marcando o corte com `...`), não um resumo delas.

## Sintoma

O que você observou, com as suas palavras e com a sua confirmação: qual comando reproduz o sintoma e o que ele mostra. Diferencie o que o chamado relatou do que você mesmo viu.

## Hipóteses

Todas as hipóteses que você levantou, inclusive as descartadas. Para cada uma: o que a explicaria, qual teste você fez e por que ela foi mantida ou descartada.

| Hipótese | Teste feito | Resultado | Situação |
|---|---|---|---|
| ... | ... | ... | mantida / descartada |

## Comandos e saídas

Os comandos que você rodou, na ordem, cada um com a saída real e em que serviço ele rodou (no seu computador ou dentro de qual contêiner).

```text
$ docker compose exec <serviço> <comando>
<saída>
```

## Evidência

Quais saídas acima sustentam a causa, e o que exatamente em cada uma. Alguém que rodar os mesmos comandos deve ver a mesma coisa.

Nos chamados de pentest, inclua também o ataque reproduzido antes da correção: o comando e o que a API devolveu.

## Causa

O que provoca o sintoma, em qual componente e por quê. Não basta dizer onde falha: diga o que, naquele componente, faz falhar.

## Correção

O que você colocou no `cenarios/etapa-N/correcao.yaml`, por que isso ataca a causa (e não só o sintoma) e a saída do `verificar` com a correção aplicada.

```yaml
# conteúdo do correcao.yaml
```

```text
$ sh verificar.sh
OK
```

## Como eu explicaria na reunião

De 2 a 4 frases curtas e precisas, para alguém que não acompanhou a investigação: o que aconteceu, por quê e o que foi feito.
