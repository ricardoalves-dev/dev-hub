import { describe, it, expect } from "vitest";
import {
  CHAVE,
  progressoVazio,
  carregar,
  salvar,
  concluirAula,
  desmarcarAula,
  registrarQuiz,
  registrarVisita,
  exportar,
  validarImportacao,
  estatisticas,
  pontoDeRetomada,
  type Progresso,
  type StorageLike,
} from "../src/lib/progresso";

function memoria(inicial?: string): StorageLike & { dados: Map<string, string> } {
  const dados = new Map<string, string>();
  if (inicial !== undefined) dados.set(CHAVE, inicial);
  return {
    dados,
    getItem: (k) => dados.get(k) ?? null,
    setItem: (k, v) => void dados.set(k, v),
    removeItem: (k) => void dados.delete(k),
  };
}

const quebrado: StorageLike = {
  getItem() {
    throw new Error("bloqueado");
  },
  setItem() {
    throw new Error("bloqueado");
  },
  removeItem() {
    throw new Error("bloqueado");
  },
};

function com(parcial: Partial<Progresso>): Progresso {
  return { ...progressoVazio(), ...parcial };
}

describe("carregar e salvar", () => {
  it("chave correta", () => {
    expect(CHAVE).toBe("devhub:progress:v1");
  });
  it("storage null ou que lança retorna vazio", () => {
    expect(carregar(null)).toEqual(progressoVazio());
    expect(carregar(quebrado)).toEqual(progressoVazio());
  });
  it("JSON inválido ou version 2 retorna vazio", () => {
    expect(carregar(memoria("{"))).toEqual(progressoVazio());
    expect(carregar(memoria(JSON.stringify({ ...progressoVazio(), version: 2 })))).toEqual(progressoVazio());
  });
  it("round-trip", () => {
    const s = memoria();
    const p = concluirAula(progressoVazio(), "a", new Date("2026-01-01T00:00:00Z"));
    expect(salvar(p, s)).toBe(true);
    expect(carregar(s)).toEqual(p);
  });
  it("salvar retorna false se falhar ou sem storage", () => {
    expect(salvar(progressoVazio(), quebrado)).toBe(false);
    expect(salvar(progressoVazio(), null)).toBe(false);
  });
});

describe("mutações imutáveis", () => {
  it("concluirAula grava data ISO e desmarcarAula remove", () => {
    const p0 = progressoVazio();
    const p1 = concluirAula(p0, "a", new Date("2026-03-04T05:06:07.000Z"));
    expect(p1.aulas.a).toBe("2026-03-04T05:06:07.000Z");
    expect(p0.aulas).toEqual({});
    const p2 = desmarcarAula(p1, "a");
    expect(p2.aulas).toEqual({});
    expect(p1.aulas.a).toBeDefined();
  });
  it("registrarQuiz guarda o máximo", () => {
    const a = registrarQuiz(progressoVazio(), "q", 0.8);
    const b = registrarQuiz(a, "q", 0.5);
    expect(b.quizzes.q).toBe(0.8);
    expect(registrarQuiz(b, "q", 1).quizzes.q).toBe(1);
    expect(a.quizzes.q).toBe(0.8);
  });
  it("registrarQuiz ignora nota não finita", () => {
    expect(registrarQuiz(progressoVazio(), "q", Number.NaN).quizzes).toEqual({});
    expect(registrarQuiz(progressoVazio(), "q", Infinity).quizzes).toEqual({});
    const a = registrarQuiz(progressoVazio(), "q", 0.6);
    expect(registrarQuiz(a, "q", Number.NaN).quizzes.q).toBe(0.6);
  });
  it("registrarQuiz limita a nota a [0, 1]", () => {
    expect(registrarQuiz(progressoVazio(), "q", 1.5).quizzes.q).toBe(1);
    expect(registrarQuiz(progressoVazio(), "q", -1).quizzes.q).toBe(0);
  });
  it("registrarQuiz com nota limitada continua válido para validarImportacao", () => {
    const p = registrarQuiz(progressoVazio(), "q", 1.5);
    expect(validarImportacao(exportar(p)).ok).toBe(true);
  });
  it("registrarVisita define ultimaAula", () => {
    const p0 = progressoVazio();
    expect(registrarVisita(p0, "x").ultimaAula).toBe("x");
    expect(p0.ultimaAula).toBeNull();
  });
});

describe("validarImportacao", () => {
  it("rejeita JSON quebrado", () => {
    const r = validarImportacao("{");
    expect(r.ok).toBe(false);
  });
  it("rejeita JSON de outro site", () => {
    expect(validarImportacao('{"foo":1}').ok).toBe(false);
  });
  it("rejeita version 2 mencionando versão", () => {
    const r = validarImportacao(JSON.stringify({ ...progressoVazio(), version: 2 }));
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erro.toLowerCase()).toContain("versão");
  });
  it("rejeita aulas como array", () => {
    expect(validarImportacao(JSON.stringify({ ...progressoVazio(), aulas: [] })).ok).toBe(false);
  });
  it("rejeita tipos errados", () => {
    const v = progressoVazio();
    expect(validarImportacao(JSON.stringify({ ...v, aulas: { a: 1 } })).ok).toBe(false);
    expect(validarImportacao(JSON.stringify({ ...v, quizzes: { q: 1.5 } })).ok).toBe(false);
    expect(validarImportacao(JSON.stringify({ ...v, quizzes: { q: "1" } })).ok).toBe(false);
    expect(validarImportacao(JSON.stringify({ ...v, ultimaAula: 3 })).ok).toBe(false);
    expect(validarImportacao("null").ok).toBe(false);
    expect(validarImportacao("[]").ok).toBe(false);
  });
  it("round-trip com exportar", () => {
    let p = concluirAula(progressoVazio(), "a", new Date("2026-01-01T00:00:00Z"));
    p = registrarQuiz(registrarVisita(p, "b"), "q", 0.7);
    expect(exportar(p)).toContain("\n");
    const r = validarImportacao(exportar(p));
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.progresso).toEqual(p);
  });
});

describe("estatisticas", () => {
  it("ignora ids removidos", () => {
    const p = com({ aulas: { a: "d", "x-removida": "d" } });
    expect(estatisticas(p, ["a", "b"])).toEqual({ concluidas: 1, total: 2, percentual: 50 });
  });
  it("lista vazia dá 0%", () => {
    expect(estatisticas(progressoVazio(), []).percentual).toBe(0);
  });
  it("arredonda e nunca passa de 100", () => {
    const p = com({ aulas: { a: "d", b: "d", c: "d", z: "d" } });
    expect(estatisticas(p, ["a", "b", "c"]).percentual).toBe(100);
    expect(estatisticas(com({ aulas: { a: "d" } }), ["a", "b", "c"]).percentual).toBe(33);
  });
});

describe("pontoDeRetomada", () => {
  const ids = ["a", "b", "c", "d"];
  it("ultimaAula não concluída retorna ela mesma", () => {
    expect(pontoDeRetomada(com({ aulas: { a: "d" }, ultimaAula: "c" }), ids)).toBe("c");
  });
  it("ultimaAula concluída: primeira não concluída após a última concluída", () => {
    expect(pontoDeRetomada(com({ aulas: { a: "d", c: "d" }, ultimaAula: "c" }), ids)).toBe("d");
    expect(pontoDeRetomada(com({ aulas: { b: "d" }, ultimaAula: "b" }), ids)).toBe("c");
  });
  it("pula concluídas seguintes", () => {
    expect(pontoDeRetomada(com({ aulas: { a: "d", b: "d" }, ultimaAula: "a" }), ids)).toBe("c");
  });
  it("tudo concluído retorna null", () => {
    const aulas = { a: "d", b: "d", c: "d", d: "d" };
    expect(pontoDeRetomada(com({ aulas, ultimaAula: "d" }), ids)).toBeNull();
  });
  it("vazio retorna primeiro id", () => {
    expect(pontoDeRetomada(progressoVazio(), ids)).toBe("a");
  });
  it("lista vazia retorna null", () => {
    expect(pontoDeRetomada(progressoVazio(), [])).toBeNull();
  });
  it("ultimaAula fora da lista cai na próxima não concluída", () => {
    expect(pontoDeRetomada(com({ aulas: { a: "d" }, ultimaAula: "sumiu" }), ids)).toBe("b");
  });
});
