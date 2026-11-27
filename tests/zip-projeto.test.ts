import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import JSZip from "jszip";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { listarArquivos, montarZipProjeto } from "../src/lib/zip-projeto";

let dir: string;

const README = "# Projeto\n\n- [ ] Etapa 1\n";
const SKILL = "---\nname: x\n---\n\nConteúdo da skill com acentuação: ação, não.\n";

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "zip-projeto-"));
  await writeFile(path.join(dir, "README.md"), README);
  await mkdir(path.join(dir, ".claude", "skills", "x"), { recursive: true });
  await writeFile(path.join(dir, ".claude", "skills", "x", "SKILL.md"), SKILL);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe("listarArquivos", () => {
  it("lista os arquivos com caminhos relativos usando '/', incluindo dotfolders", async () => {
    expect(await listarArquivos(dir)).toEqual([".claude/skills/x/SKILL.md", "README.md"]);
  });

  it("não lista diretórios vazios", async () => {
    await mkdir(path.join(dir, "vazio"));
    expect(await listarArquivos(dir)).toEqual([".claude/skills/x/SKILL.md", "README.md"]);
  });
});

describe("montarZipProjeto", () => {
  it("gera um zip com os arquivos sob a pasta raiz e conteúdo idêntico", async () => {
    const bytes = await montarZipProjeto(dir, "raiz");
    expect(bytes).toBeInstanceOf(Uint8Array);

    const zip = await JSZip.loadAsync(bytes);
    const arquivos = Object.values(zip.files)
      .filter((f) => !f.dir)
      .map((f) => f.name)
      .sort();
    expect(arquivos).toEqual(["raiz/.claude/skills/x/SKILL.md", "raiz/README.md"]);

    expect(await zip.file("raiz/README.md")!.async("string")).toBe(README);
    expect(await zip.file("raiz/.claude/skills/x/SKILL.md")!.async("string")).toBe(SKILL);
  });

  it("gera bytes idênticos em builds repetidos (datas fixas)", async () => {
    const a = await montarZipProjeto(dir, "raiz");
    const b = await montarZipProjeto(dir, "raiz");
    expect(Buffer.from(a).equals(Buffer.from(b))).toBe(true);
  });

  it("falha se a pasta não tiver nenhum arquivo", async () => {
    const vazia = await mkdtemp(path.join(tmpdir(), "zip-vazio-"));
    try {
      await expect(montarZipProjeto(vazia, "raiz")).rejects.toThrow(/nenhum arquivo/i);
    } finally {
      await rm(vazia, { recursive: true, force: true });
    }
  });
});
