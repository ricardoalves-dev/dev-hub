// Verificações automáticas do laboratório de diagnóstico: imagens dos compose dos cenários
// e vazamento do defeito/resposta nos arquivos entregues ao aluno. Testado em
// tests/laboratorio.test.ts. Sem dependência de YAML (análise por linha).

const PREFIXO_GHCR = "ghcr.io/ricardoalves-dev/";

/** Padrões (regex, sem diferenciar maiúsculas) que não podem aparecer nos arquivos do aluno. */
export const PALAVRAS_PROIBIDAS: string[] = [
  "defeito",
  "\\bbug\\b",
  "errad",
  "corrigir_",
  "127\\.0\\.0\\.1",
  "gabarito",
  "resposta",
  "\\bfrac[oa]s?\\b",
  "\\bnone\\b",
];

/** Valores de toda linha `image:` de um compose, sem aspas e sem comentários. */
export function imagensDoCompose(texto: string): string[] {
  const imagens: string[] = [];
  for (const linha of texto.split(/\r?\n/)) {
    const m = /^\s*(?:-\s+)?image:\s*(.*)$/.exec(linha);
    if (!m) continue;
    let valor = m[1].trim();
    const aspas = /^(["'])(.*?)\1/.exec(valor);
    valor = aspas ? aspas[2] : valor.replace(/\s+#.*$/, "").trim();
    if (valor) imagens.push(valor);
  }
  return imagens;
}

/**
 * Problemas de uma imagem (lista vazia = ok). `versoes` mapeia
 * `dev-hub-lab-<curso>-etapa-N-<servico>` para o conteúdo do `VERSION` correspondente.
 */
export function problemasDeImagem(imagem: string, versoes: Map<string, string>): string[] {
  const problemas: string[] = [];
  const ultimo = imagem.slice(imagem.lastIndexOf("/") + 1);
  const dois = ultimo.indexOf(":");
  const nome = dois === -1 ? imagem : imagem.slice(0, imagem.length - ultimo.length + dois);
  const tag = dois === -1 ? "" : ultimo.slice(dois + 1);

  if (!tag) problemas.push(`${imagem}: sem tag`);
  else if (tag === "latest") problemas.push(`${imagem}: tag latest não é permitida`);

  if (nome.startsWith(PREFIXO_GHCR)) {
    const chave = nome.slice(PREFIXO_GHCR.length);
    const versao = versoes.get(chave);
    if (versao === undefined) problemas.push(`${imagem}: sem pasta correspondente em laboratorios/`);
    else if (tag && tag !== versao.trim()) {
      problemas.push(`${imagem}: tag difere do VERSION (${versao.trim()})`);
    }
  }
  return problemas;
}
