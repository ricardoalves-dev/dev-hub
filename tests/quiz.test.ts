import { describe, it, expect } from "vitest";
import { pontuar, validarPerguntas, type Pergunta } from "../src/lib/quiz";

const alt = (correta: boolean, explicacao = "porque sim") => ({ texto: "x", correta, explicacao });
const p = (): Pergunta => ({ enunciado: "?", alternativas: [alt(true), alt(false), alt(false)] });

describe("pontuar", () => {
  it("conta acertos e trata null como erro", () => {
    expect(pontuar([p(), p(), p()], [0, 0, null])).toEqual({ acertos: 2, total: 3, nota: 2 / 3 });
  });
  it("resposta errada não pontua", () => {
    expect(pontuar([p()], [1]).acertos).toBe(0);
  });
  it("sem perguntas dá nota 0 finita", () => {
    expect(pontuar([], [])).toEqual({ acertos: 0, total: 0, nota: 0 });
  });
});

describe("validarPerguntas", () => {
  it("lista válida não tem erros", () => {
    expect(validarPerguntas([p(), p()])).toEqual([]);
  });
  it("acusa pergunta sem correta", () => {
    const q: Pergunta = { enunciado: "a", alternativas: [alt(false), alt(false)] };
    expect(validarPerguntas([q]).length).toBe(1);
  });
  it("acusa pergunta com duas corretas", () => {
    const q: Pergunta = { enunciado: "a", alternativas: [alt(true), alt(true)] };
    expect(validarPerguntas([q]).length).toBe(1);
  });
  it("acusa alternativa sem explicação", () => {
    const q: Pergunta = { enunciado: "a", alternativas: [alt(true, ""), alt(false)] };
    expect(validarPerguntas([q]).length).toBe(1);
  });
});
