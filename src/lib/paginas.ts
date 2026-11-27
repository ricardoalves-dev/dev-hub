// Helpers usados só no build (páginas .astro). Não importe em scripts de cliente:
// usa node:fs e astro:content.

import { existsSync } from "node:fs";
import path from "node:path";
import { getCollection } from "astro:content";
import { getCatalogo, idDaAula, infoDoCaminho, url, type Catalogo, type CursoCatalogo } from "./catalogo";

/**
 * O curso tem projeto final publicado? Verdadeiro quando existe
 * `projetos/<curso>/README.md` na raiz do repositório. É o único ponto que decide
 * se o card "Projeto final" e o link da última aula aparecem.
 */
export function temProjeto(curso: string): boolean {
  return existsSync(path.join(process.cwd(), "projetos", curso, "README.md"));
}

/** URL da página do projeto final, ex.: "/dev-hub/cursos/docker/projeto/". */
export function urlDoProjeto(curso: string): string {
  return url(`/cursos/${curso}/projeto/`);
}

/** Resumo e duração de cada aula, indexados pelo ID estável (ex.: "docker/basico/x"). */
export async function detalhesDasAulas(): Promise<Map<string, { resumo: string; duracao: string }>> {
  const aulas = await getCollection("aulas");
  return new Map(
    aulas.map((a) => [idDaAula(infoDoCaminho(a.id)), { resumo: a.data.resumo, duracao: a.data.duracao }]),
  );
}

/**
 * Cursos na ordem de estudo: primeiro os das trilhas (na ordem de cada trilha),
 * depois os demais por título. Falha o build se uma trilha citar um curso inexistente.
 */
export function cursosEmOrdem(catalogo: Catalogo): CursoCatalogo[] {
  const porId = new Map(catalogo.cursos.map((c) => [c.id, c]));
  const ordem: CursoCatalogo[] = [];
  for (const trilha of catalogo.trilhas) {
    for (const id of trilha.cursos) {
      const curso = porId.get(id);
      if (!curso) throw new Error(`A trilha "${trilha.id}" cita o curso "${id}", que não existe.`);
      if (!ordem.includes(curso)) ordem.push(curso);
    }
  }
  const resto = catalogo.cursos
    .filter((c) => !ordem.includes(c))
    .sort((a, b) => a.titulo.localeCompare(b.titulo, "pt-BR"));
  return [...ordem, ...resto];
}

export async function catalogoOrdenado(): Promise<Catalogo> {
  const catalogo = await getCatalogo();
  return { ...catalogo, cursos: cursosEmOrdem(catalogo) };
}

/** IDs das aulas de um curso, na ordem. */
export function idsDoCurso(curso: CursoCatalogo): string[] {
  return curso.aulas.map((a) => a.id);
}
