// Verifica se todo href/src interno do build resolve para um arquivo do dist.
// Uso: node scripts/check-links.mjs [distDir] [base]   (padrão: dist e /dev-hub)
// Sai com código 1 se encontrar algum link quebrado.

import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ATRIBUTO = /\s(?:href|src)\s*=\s*(?:"([^"]*)"|'([^']*)')/gi;
const EXTERNO = /^(?:[a-z][a-z0-9+.-]*:|\/\/)/i; // https:, mailto:, data:, //cdn…

async function listarHtml(dir) {
  const saida = [];
  for (const entrada of await readdir(dir, { withFileTypes: true })) {
    const completo = path.join(dir, entrada.name);
    if (entrada.isDirectory()) saida.push(...(await listarHtml(completo)));
    else if (entrada.name.endsWith(".html")) saida.push(completo);
  }
  return saida;
}

async function existeArquivo(caminho) {
  try {
    return (await stat(caminho)).isFile();
  } catch {
    return false;
  }
}

function decodificar(texto) {
  const semEntidades = texto
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"');
  try {
    return decodeURIComponent(semEntidades);
  } catch {
    return semEntidades;
  }
}

/** Resolve um caminho relativo ao dist (ex.: "cursos/docker/") testando x, x/index.html e x.html. */
async function resolve(distDir, relativo) {
  const alvo = path.join(distDir, relativo);
  if (path.relative(distDir, alvo).startsWith("..")) return false; // saiu do dist
  const candidatos = relativo === "" || relativo.endsWith("/")
    ? [path.join(alvo, "index.html")]
    : [alvo, path.join(alvo, "index.html"), `${alvo}.html`];
  for (const c of candidatos) if (await existeArquivo(c)) return true;
  return false;
}

/**
 * @param {string} distDir pasta do build
 * @param {string} base base do site, ex.: "/dev-hub"
 * @returns {Promise<{ arquivo: string; link: string }[]>}
 */
export async function encontrarLinksQuebrados(distDir, base) {
  const prefixo = `/${base}/`.replace(/\/{2,}/g, "/"); // "/dev-hub/"
  const quebrados = [];
  for (const arquivo of await listarHtml(distDir)) {
    const html = await readFile(arquivo, "utf8");
    const relArquivo = path.relative(distDir, arquivo);
    const vistos = new Set();
    for (const m of html.matchAll(ATRIBUTO)) {
      const link = (m[1] ?? m[2] ?? "").trim();
      if (link === "" || link.startsWith("#") || EXTERNO.test(link) || vistos.has(link)) continue;
      vistos.add(link);

      const caminho = decodificar(link.split("#")[0].split("?")[0]);
      let relativo;
      if (caminho.startsWith("/")) {
        // Link absoluto: precisa começar com o base, senão quebra no GitHub Pages.
        if (`${caminho}/`.startsWith(prefixo)) relativo = caminho.slice(prefixo.length);
      } else {
        const dirDoArquivo = path.posix.dirname(relArquivo.split(path.sep).join("/"));
        relativo = path.posix.join(dirDoArquivo, caminho) + (caminho.endsWith("/") ? "/" : "");
        if (relativo.startsWith("./")) relativo = relativo.slice(2);
        if (relativo === ".") relativo = "";
      }

      if (relativo === undefined || !(await resolve(distDir, relativo))) {
        quebrados.push({ arquivo: relArquivo, link });
      }
    }
  }
  return quebrados;
}

const executadoDireto =
  process.argv[1] && pathToFileURL(path.resolve(process.argv[1])).href === import.meta.url;

if (executadoDireto) {
  const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
  const distDir = path.resolve(process.argv[2] ?? path.join(raiz, "dist"));
  const base = process.argv[3] ?? "/dev-hub";
  const quebrados = await encontrarLinksQuebrados(distDir, base);
  if (quebrados.length === 0) {
    console.log("Nenhum link interno quebrado.");
  } else {
    console.error(`${quebrados.length} link(s) interno(s) quebrado(s):`);
    for (const q of quebrados) console.error(`  ${q.arquivo} → ${q.link}`);
    process.exit(1);
  }
}
