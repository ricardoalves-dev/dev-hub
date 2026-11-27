// Catálogo de cursos, aulas e trilhas.
// As funções puras (ids, urls, ordenação) não dependem do Astro e são testadas em
// tests/catalogo.test.ts. Só getCatalogo() usa `astro:content`, carregado sob demanda
// para que este módulo possa ser importado no vitest.

export type Nivel = "ambientacao" | "basico" | "medio" | "avancado";

export const NIVEIS: Nivel[] = ["ambientacao", "basico", "medio", "avancado"];

export const ROTULO_NIVEL: Record<Nivel, string> = {
  ambientacao: "Ambientação",
  basico: "Básico",
  medio: "Médio",
  avancado: "Avançado",
};

export interface AulaInfo {
  id: string;
  curso: string;
  nivel: Nivel;
  slug: string;
  ordem: number;
  titulo: string;
  url: string;
}

function ehNivel(valor: string): valor is Nivel {
  return (NIVEIS as string[]).includes(valor);
}

/**
 * Lê curso, nível, slug e ordem a partir do id/caminho da entrada da collection `aulas`
 * (relativo a src/content/cursos), ex.: "docker/aulas/medio/02-networks" ou
 * "docker/aulas/ambientacao". Aceita a extensão .mdx e barras invertidas.
 */
export function infoDoCaminho(entryId: string): { curso: string; nivel: Nivel; slug: string; ordem: number } {
  const partes = entryId
    .replace(/\\/g, "/")
    .replace(/\.mdx?$/, "")
    .split("/")
    .filter(Boolean);

  const [curso, pasta, ...resto] = partes;
  if (!curso || pasta !== "aulas" || resto.length === 0) {
    throw new Error(`Caminho de aula inválido: "${entryId}"`);
  }

  if (resto.length === 1 && resto[0] === "ambientacao") {
    return { curso, nivel: "ambientacao", slug: "", ordem: 0 };
  }

  const [nivel, arquivo] = resto;
  if (resto.length !== 2 || !ehNivel(nivel) || nivel === "ambientacao") {
    throw new Error(`Nível de aula inválido em "${entryId}"`);
  }

  const m = /^(\d+)-(.+)$/.exec(arquivo);
  if (!m) {
    throw new Error(`Aula sem prefixo de ordem "NN-" em "${entryId}"`);
  }
  return { curso, nivel, slug: m[2], ordem: Number(m[1]) };
}

/** ID estável da aula: "<curso>/<nivel>/<slug>" ou "<curso>/ambientacao". */
export function idDaAula(i: { curso: string; nivel: Nivel; slug: string }): string {
  return i.nivel === "ambientacao" ? `${i.curso}/ambientacao` : `${i.curso}/${i.nivel}/${i.slug}`;
}

/**
 * Prefixa o caminho com import.meta.env.BASE_URL (ex.: "/dev-hub/") e normaliza barras.
 * No vitest, BASE_URL é definido com vi.stubEnv("BASE_URL", "/dev-hub/").
 */
export function url(caminho: string): string {
  const base = import.meta.env.BASE_URL ?? "/";
  return `/${base}/${caminho}`.replace(/\/{2,}/g, "/");
}

/** URL da página da aula, ex.: "/dev-hub/cursos/docker/medio/networks/". */
export function urlDaAula(id: string): string {
  return url(`/cursos/${id}/`);
}

/** Ordena por nível (ordem de NIVEIS) e depois por ordem. Não altera a entrada. */
export function ordenarAulas(aulas: AulaInfo[]): AulaInfo[] {
  return [...aulas].sort(
    (a, b) => NIVEIS.indexOf(a.nivel) - NIVEIS.indexOf(b.nivel) || a.ordem - b.ordem,
  );
}

/** Aula anterior e próxima na lista ordenada do curso (cruzando níveis). */
export function vizinhos(
  aulas: AulaInfo[],
  id: string,
): { anterior: AulaInfo | null; proxima: AulaInfo | null } {
  const i = aulas.findIndex((a) => a.id === id);
  if (i === -1) return { anterior: null, proxima: null };
  return { anterior: aulas[i - 1] ?? null, proxima: aulas[i + 1] ?? null };
}

/** Posição da aula dentro do próprio nível, para o indicador "Aula N de M · Nível". */
export function posicaoNoNivel(
  aulas: AulaInfo[],
  id: string,
): { numero: number; total: number; nivel: Nivel } | null {
  const aula = aulas.find((a) => a.id === id);
  if (!aula) return null;
  const doNivel = aulas.filter((a) => a.nivel === aula.nivel);
  return { numero: doNivel.indexOf(aula) + 1, total: doNivel.length, nivel: aula.nivel };
}

// ---------------------------------------------------------------------------
// Wrapper sobre astro:content (coberto pelo build, sem teste unitário).

export interface CursoCatalogo {
  id: string;
  titulo: string;
  icone: string;
  cor: string;
  resumo: string;
  esforco: string;
  docOficial?: { titulo: string; url: string };
  prerequisitos: { cursos: string[]; conhecimentos: string[] };
  url: string;
  aulas: AulaInfo[];
}

export interface TrilhaCatalogo {
  id: string;
  titulo: string;
  resumo: string;
  cursos: string[];
  url: string;
}

export interface Catalogo {
  cursos: CursoCatalogo[];
  trilhas: TrilhaCatalogo[];
}

export async function getCatalogo(): Promise<Catalogo> {
  const { getCollection } = await import("astro:content");
  const [cursos, aulas, trilhas] = await Promise.all([
    getCollection("cursos"),
    getCollection("aulas"),
    getCollection("trilhas"),
  ]);

  const infos: AulaInfo[] = aulas.map((entrada) => {
    const info = infoDoCaminho(entrada.id);
    const id = idDaAula(info);
    return { id, ...info, titulo: entrada.data.titulo, url: urlDaAula(id) };
  });

  return {
    cursos: cursos.map((c) => ({
      id: c.id,
      ...c.data,
      url: url(`/cursos/${c.id}/`),
      aulas: ordenarAulas(infos.filter((a) => a.curso === c.id)),
    })),
    trilhas: trilhas.map((t) => ({
      id: t.id,
      ...t.data,
      url: url(`/trilhas/${t.id}/`),
    })),
  };
}
