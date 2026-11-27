// Monta o .zip do projeto final de um curso a partir de projetos/<curso>/.
// Usado no build pelo endpoint src/pages/downloads/[curso]-projeto-final.zip.ts e testado em
// tests/zip-projeto.test.ts. Não depende do Astro.

import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import JSZip from "jszip";

/** Data fixa nas entradas do zip, para que builds repetidos gerem bytes idênticos. */
const DATA_FIXA = new Date(Date.UTC(2026, 0, 1, 0, 0, 0));

/**
 * Lista recursivamente os arquivos de `dir`, com caminhos relativos separados por "/"
 * e em ordem alfabética. Inclui dotfiles e dotfolders (ex.: `.claude/`).
 */
export async function listarArquivos(dir: string): Promise<string[]> {
  const saida: string[] = [];
  async function visitar(atual: string, prefixo: string): Promise<void> {
    const entradas = await readdir(atual, { withFileTypes: true });
    for (const entrada of entradas) {
      const relativo = prefixo ? `${prefixo}/${entrada.name}` : entrada.name;
      if (entrada.isDirectory()) await visitar(path.join(atual, entrada.name), relativo);
      else if (entrada.isFile()) saida.push(relativo);
    }
  }
  await visitar(dir, "");
  return saida.sort();
}

/**
 * Gera o zip com todos os arquivos de `dir` dentro da pasta `pastaRaiz/`
 * (ex.: "docker-projeto-final/README.md"). Falha se `dir` não tiver arquivos.
 */
export async function montarZipProjeto(dir: string, pastaRaiz: string): Promise<Uint8Array> {
  const arquivos = await listarArquivos(dir);
  if (arquivos.length === 0) {
    throw new Error(`Projeto sem nenhum arquivo em "${dir}".`);
  }
  const zip = new JSZip();
  const raiz = zip.folder(pastaRaiz)!;
  for (const relativo of arquivos) {
    const conteudo = await readFile(path.join(dir, ...relativo.split("/")));
    raiz.file(relativo, conteudo, { date: DATA_FIXA, createFolders: false });
  }
  return zip.generateAsync({
    type: "uint8array",
    compression: "DEFLATE",
    compressionOptions: { level: 9 },
    platform: "UNIX",
  });
}
