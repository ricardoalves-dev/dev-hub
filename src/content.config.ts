import { defineCollection, z } from "astro:content";
import { glob } from "astro/loaders";

const cursos = defineCollection({
  // id = nome da pasta do curso (ex.: "docker").
  loader: glob({
    base: "./src/content/cursos",
    pattern: "*/curso.yaml",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({
    titulo: z.string(),
    icone: z.string().min(1),
    cor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "cor deve ser um hex #RRGGBB"),
    resumo: z.string(),
    esforco: z.string(),
    docOficial: z.object({ titulo: z.string(), url: z.string().url() }).optional(),
    prerequisitos: z.object({
      cursos: z.array(z.string()),
      conhecimentos: z.array(z.string()),
    }),
  }),
});

const aulas = defineCollection({
  // id = caminho relativo a src/content/cursos sem extensão
  // (ex.: "docker/aulas/medio/02-networks"); nível e ordem saem dele via infoDoCaminho().
  loader: glob({ base: "./src/content/cursos", pattern: "*/aulas/**/*.mdx" }),
  schema: z.object({
    titulo: z.string(),
    resumo: z.string(),
    duracao: z.string(),
  }),
});

const trilhas = defineCollection({
  loader: glob({ base: "./src/content/trilhas", pattern: "*.yaml" }),
  schema: z.object({
    titulo: z.string(),
    resumo: z.string(),
    cursos: z.array(z.string()).min(1),
  }),
});

const projetos = defineCollection({
  // README do projeto final de cada curso (projetos/<curso>/README.md), renderizado na
  // página /cursos/<curso>/projeto/. id = nome da pasta do curso (ex.: "docker").
  // O mesmo arquivo vai no .zip do projeto (src/pages/downloads/[curso]-projeto-final.zip.ts).
  loader: glob({
    base: "./projetos",
    pattern: "*/README.md",
    generateId: ({ entry }) => entry.split("/")[0],
  }),
  schema: z.object({}),
});

export const collections = { cursos, aulas, trilhas, projetos };
