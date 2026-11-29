import { existsSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listarArquivos } from "../src/lib/zip-projeto";
import { PALAVRAS_PROIBIDAS, imagensDoCompose, problemasDeImagem } from "../src/lib/laboratorio";

const raiz = path.resolve(__dirname, "..");
const dirRedes = path.join(raiz, "projetos", "redes");
const dirCenarios = path.join(dirRedes, "cenarios");
const workflow = path.join(raiz, ".github", "workflows", "laboratorios.yml");
const temProjeto = existsSync(dirRedes);

const GHCR = "ghcr.io/ricardoalves-dev/dev-hub-lab-redes-etapa-1-web";
const versoes = new Map([["dev-hub-lab-redes-etapa-1-web", "1.0.0"]]);

describe("imagensDoCompose", () => {
  it("extrai valores de image: com e sem aspas, ignorando comentários", () => {
    const texto = [
      "services:",
      "  a:",
      "    image: nginx:1.27",
      '    image: "alpine:3.20"',
      "    image: 'busybox:1.36'",
      "  # image: comentada:1",
      "  b:",
      "    image: ghcr.io/x/y:2.0.0 # comentário no fim",
    ].join("\n");
    expect(imagensDoCompose(texto)).toEqual([
      "nginx:1.27",
      "alpine:3.20",
      "busybox:1.36",
      "ghcr.io/x/y:2.0.0",
    ]);
  });
});

describe("problemasDeImagem", () => {
  it("acusa imagem sem tag", () => {
    expect(problemasDeImagem("nginx", versoes)).not.toEqual([]);
  });
  it("acusa tag latest", () => {
    expect(problemasDeImagem("nginx:latest", versoes)).not.toEqual([]);
  });
  it("acusa imagem do GHCR sem pasta em laboratorios/", () => {
    expect(
      problemasDeImagem("ghcr.io/ricardoalves-dev/dev-hub-lab-redes-etapa-1-dns:1.0.0", versoes),
    ).not.toEqual([]);
  });
  it("acusa tag diferente do VERSION", () => {
    expect(problemasDeImagem(`${GHCR}:0.9.0`, versoes)).not.toEqual([]);
  });
  it("aceita imagem do GHCR com a tag do VERSION", () => {
    expect(problemasDeImagem(`${GHCR}:1.0.0`, versoes)).toEqual([]);
  });
  it("aceita imagem externa com tag fixa", () => {
    expect(problemasDeImagem("nicolaka/netshoot:v0.13", versoes)).toEqual([]);
  });
});

describe.skipIf(!temProjeto)("projetos/redes", () => {
  async function etapas(): Promise<string[]> {
    const entradas = await readdir(dirCenarios, { withFileTypes: true });
    return entradas.filter((e) => e.isDirectory() && /^etapa-\d+$/.test(e.name)).map((e) => e.name);
  }

  async function versoesDoRepo(): Promise<Map<string, string>> {
    const mapa = new Map<string, string>();
    const base = path.join(raiz, "laboratorios");
    if (!existsSync(base)) return mapa;
    for (const arquivo of await listarArquivos(base)) {
      const m = /^([^/]+)\/(etapa-\d+)\/([^/]+)\/VERSION$/.exec(arquivo);
      if (!m) continue;
      const conteudo = await readFile(path.join(base, arquivo), "utf8");
      mapa.set(`dev-hub-lab-${m[1]}-${m[2]}-${m[3]}`, conteudo.trim());
    }
    return mapa;
  }

  it("toda etapa tem compose.yaml, CHAMADO.md, verificar.sh e verificar.ps1", async () => {
    for (const etapa of await etapas()) {
      for (const arquivo of ["compose.yaml", "CHAMADO.md", "verificar.sh", "verificar.ps1"]) {
        expect(existsSync(path.join(dirCenarios, etapa, arquivo)), `${etapa}/${arquivo}`).toBe(true);
      }
    }
  });

  it("nenhuma imagem dos compose tem problema", async () => {
    const versoes = await versoesDoRepo();
    for (const etapa of await etapas()) {
      const texto = await readFile(path.join(dirCenarios, etapa, "compose.yaml"), "utf8");
      for (const imagem of imagensDoCompose(texto)) {
        expect(problemasDeImagem(imagem, versoes), `${etapa}: ${imagem}`).toEqual([]);
      }
    }
  });

  it("nenhum arquivo vaza o defeito ou a resposta", async () => {
    const padroes = PALAVRAS_PROIBIDAS.map((p) => new RegExp(p, "i"));
    for (const arquivo of await listarArquivos(dirRedes)) {
      const nome = path.posix.basename(arquivo);
      if (nome === "README.md" || nome === "SKILL.md") continue;
      const texto = await readFile(path.join(dirRedes, arquivo), "utf8");
      for (const padrao of padroes) {
        expect(padrao.test(texto), `${arquivo} contém ${padrao}`).toBe(false);
      }
    }
  });
});

describe.skipIf(!existsSync(workflow))("workflow dos laboratórios", () => {
  it("publica imagens multi-arquitetura", async () => {
    expect(await readFile(workflow, "utf8")).toContain("linux/amd64,linux/arm64");
  });
});

describe("PALAVRAS_PROIBIDAS", () => {
  const padroes = PALAVRAS_PROIBIDAS.map((p) => new RegExp(p, "i"));
  const casa = (t: string) => padroes.some((p) => p.test(t));

  it("casa 'bug' como palavra e o IP de loopback", () => {
    expect(casa("há um bug aqui")).toBe(true);
    expect(casa("127.0.0.1")).toBe(true);
  });
  it("não casa 'debug' nem IP com pontos trocados", () => {
    expect(casa("debug")).toBe(false);
    expect(casa("127a0b0c1")).toBe(false);
  });
});
