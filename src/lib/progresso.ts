export const CHAVE = "devhub:progress:v1";

export interface Progresso {
  version: 1;
  aulas: Record<string, string>;
  quizzes: Record<string, number>;
  ultimaAula: string | null;
}

export type StorageLike = Pick<Storage, "getItem" | "setItem" | "removeItem">;

export function progressoVazio(): Progresso {
  return { version: 1, aulas: {}, quizzes: {}, ultimaAula: null };
}

export function carregar(storage: StorageLike | null): Progresso {
  if (!storage) return progressoVazio();
  try {
    const bruto = storage.getItem(CHAVE);
    if (bruto === null) return progressoVazio();
    const r = validarImportacao(bruto);
    return r.ok ? r.progresso : progressoVazio();
  } catch {
    return progressoVazio();
  }
}

export function salvar(p: Progresso, storage: StorageLike | null): boolean {
  if (!storage) return false;
  try {
    storage.setItem(CHAVE, JSON.stringify(p));
    return true;
  } catch {
    return false;
  }
}

export function concluirAula(p: Progresso, id: string, agora: Date = new Date()): Progresso {
  return { ...p, aulas: { ...p.aulas, [id]: agora.toISOString() }, quizzes: { ...p.quizzes } };
}

export function desmarcarAula(p: Progresso, id: string): Progresso {
  const aulas = { ...p.aulas };
  delete aulas[id];
  return { ...p, aulas, quizzes: { ...p.quizzes } };
}

/**
 * Guarda a melhor nota do quiz (entre 0 e 1). Uma nota não finita é ignorada e uma
 * fora do intervalo é limitada a ele: um valor inválido no storage faria o próximo
 * `carregar` descartar todo o progresso.
 */
export function registrarQuiz(p: Progresso, quizId: string, nota: number): Progresso {
  if (!Number.isFinite(nota)) return { ...p, aulas: { ...p.aulas }, quizzes: { ...p.quizzes } };
  const limitada = Math.min(1, Math.max(0, nota));
  const anterior = p.quizzes[quizId];
  const melhor = anterior === undefined ? limitada : Math.max(anterior, limitada);
  return { ...p, aulas: { ...p.aulas }, quizzes: { ...p.quizzes, [quizId]: melhor } };
}

export function registrarVisita(p: Progresso, id: string): Progresso {
  return { ...p, aulas: { ...p.aulas }, quizzes: { ...p.quizzes }, ultimaAula: id };
}

export function exportar(p: Progresso): string {
  return JSON.stringify(p, null, 2);
}

function ehObjeto(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

export function validarImportacao(
  texto: string,
): { ok: true; progresso: Progresso } | { ok: false; erro: string } {
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return { ok: false, erro: "O arquivo não é um JSON válido." };
  }
  if (!ehObjeto(dados)) {
    return { ok: false, erro: "O arquivo não contém dados de progresso do Dev Hub." };
  }
  if (!("version" in dados)) {
    return { ok: false, erro: "O arquivo não parece ser um progresso do Dev Hub." };
  }
  if (dados.version !== 1) {
    return {
      ok: false,
      erro: `Versão do arquivo não suportada (${String(dados.version)}). Esperado: versão 1.`,
    };
  }
  const { aulas, quizzes, ultimaAula } = dados;
  if (!ehObjeto(aulas) || !Object.values(aulas).every((v) => typeof v === "string")) {
    return { ok: false, erro: "Campo \"aulas\" inválido: esperado um objeto com datas em texto." };
  }
  if (
    !ehObjeto(quizzes) ||
    !Object.values(quizzes).every((v) => typeof v === "number" && Number.isFinite(v) && v >= 0 && v <= 1)
  ) {
    return { ok: false, erro: "Campo \"quizzes\" inválido: esperado um objeto com notas entre 0 e 1." };
  }
  if (ultimaAula !== null && typeof ultimaAula !== "string") {
    return { ok: false, erro: "Campo \"ultimaAula\" inválido: esperado texto ou nulo." };
  }
  return {
    ok: true,
    progresso: {
      version: 1,
      aulas: { ...(aulas as Record<string, string>) },
      quizzes: { ...(quizzes as Record<string, number>) },
      ultimaAula,
    },
  };
}

export function estatisticas(
  p: Progresso,
  ids: string[],
): { concluidas: number; total: number; percentual: number } {
  const total = ids.length;
  const concluidas = ids.filter((id) => Object.hasOwn(p.aulas, id)).length;
  const percentual = total === 0 ? 0 : Math.round((concluidas / total) * 100);
  return { concluidas, total, percentual };
}

export function pontoDeRetomada(p: Progresso, idsOrdenados: string[]): string | null {
  const feita = (id: string) => Object.hasOwn(p.aulas, id);
  if (p.ultimaAula !== null && idsOrdenados.includes(p.ultimaAula) && !feita(p.ultimaAula)) {
    return p.ultimaAula;
  }
  let ultimaConcluida = -1;
  idsOrdenados.forEach((id, i) => {
    if (feita(id)) ultimaConcluida = i;
  });
  const depois = idsOrdenados.slice(ultimaConcluida + 1).find((id) => !feita(id));
  if (depois !== undefined) return depois;
  return idsOrdenados.find((id) => !feita(id)) ?? null;
}
