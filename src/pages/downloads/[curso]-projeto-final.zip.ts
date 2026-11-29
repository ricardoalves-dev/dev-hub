// Gera no build /dev-hub/downloads/<curso>-projeto-final.zip para cada pasta em projetos/
// que tenha README.md (mesmo critério da página do projeto: temProjeto).
// O zip contém a pasta <curso>-projeto-final/ com tudo o que está em projetos/<curso>/: README.md,
// CLAUDE.md, .claude/ e, nos projetos em formato de laboratório, cenarios/ e diagnosticos/.
import { readdirSync } from "node:fs";
import path from "node:path";
import type { APIRoute, GetStaticPaths } from "astro";
import { temProjeto } from "../../lib/paginas";
import { montarZipProjeto } from "../../lib/zip-projeto";

const PASTA_PROJETOS = path.join(process.cwd(), "projetos");

export const getStaticPaths = (() => {
  let pastas: string[] = [];
  try {
    pastas = readdirSync(PASTA_PROJETOS, { withFileTypes: true })
      .filter((e) => e.isDirectory())
      .map((e) => e.name)
      .filter((curso) => temProjeto(curso));
  } catch {
    // Sem a pasta projetos/: nenhum zip a gerar.
  }
  return pastas.map((curso) => ({ params: { curso } }));
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) => {
  const curso = params.curso!;
  const bytes = await montarZipProjeto(path.join(PASTA_PROJETOS, curso), `${curso}-projeto-final`);
  return new Response(bytes, { headers: { "Content-Type": "application/zip" } });
};
