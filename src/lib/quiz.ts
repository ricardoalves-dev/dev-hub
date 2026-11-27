export interface Alternativa {
  texto: string;
  correta?: boolean;
  explicacao: string;
}
export interface Pergunta {
  enunciado: string;
  alternativas: Alternativa[];
}

export function pontuar(
  perguntas: Pergunta[],
  respostas: (number | null)[],
): { acertos: number; total: number; nota: number } {
  const total = perguntas.length;
  let acertos = 0;
  perguntas.forEach((q, i) => {
    const r = respostas[i];
    if (typeof r === "number" && q.alternativas[r]?.correta === true) acertos++;
  });
  return { acertos, total, nota: total === 0 ? 0 : acertos / total };
}

export function validarPerguntas(perguntas: Pergunta[]): string[] {
  const erros: string[] = [];
  perguntas.forEach((q, i) => {
    const n = i + 1;
    const corretas = q.alternativas.filter((a) => a.correta === true).length;
    if (corretas !== 1) erros.push(`Pergunta ${n}: precisa de exatamente 1 alternativa correta (tem ${corretas}).`);
    q.alternativas.forEach((a, j) => {
      if (!a.explicacao || a.explicacao.trim() === "") {
        erros.push(`Pergunta ${n}, alternativa ${j + 1}: falta a explicação.`);
      }
    });
  });
  return erros;
}
