import { existsSync, readdirSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { listarArquivos } from "../src/lib/zip-projeto";
import { PALAVRAS_PROIBIDAS, imagensDoCompose, problemasDeImagem } from "../src/lib/laboratorio";

const raiz = path.resolve(__dirname, "..");
const workflow = path.join(raiz, ".github", "workflows", "laboratorios.yml");

/** Cursos com projeto em formato de laboratório: `projetos/<curso>/cenarios/` existe. */
function cursosComLaboratorio(): string[] {
  const base = path.join(raiz, "projetos");
  if (!existsSync(base)) return [];
  return readdirSync(base, { withFileTypes: true })
    .filter((e) => e.isDirectory() && existsSync(path.join(base, e.name, "cenarios")))
    .map((e) => e.name);
}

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

describe.each(cursosComLaboratorio())("projetos/%s", (curso) => {
  const dirCurso = path.join(raiz, "projetos", curso);
  const dirCenarios = path.join(dirCurso, "cenarios");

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
    for (const arquivo of await listarArquivos(dirCurso)) {
      const nome = path.posix.basename(arquivo);
      if (nome === "README.md" || nome === "SKILL.md") continue;
      const texto = await readFile(path.join(dirCurso, arquivo), "utf8");
      for (const padrao of padroes) {
        expect(padrao.test(texto), `${arquivo} contém ${padrao}`).toBe(false);
      }
    }
  });

  it("todo CHAMADO.md contém o texto de chamado-ajustes.md do curso", async () => {
    const comum = path.join(raiz, "laboratorios", curso, "comum", "chamado-ajustes.md");
    if (!existsSync(comum)) return;
    const normalizar = (t: string) => t.replace(/\r\n/g, "\n").trim();
    const ajustes = normalizar(await readFile(comum, "utf8"));
    for (const etapa of await etapas()) {
      const chamado = normalizar(await readFile(path.join(dirCenarios, etapa, "CHAMADO.md"), "utf8"));
      expect(chamado.includes(ajustes), `${etapa}/CHAMADO.md`).toBe(true);
    }
  });
});

describe.skipIf(!existsSync(workflow))("workflow dos laboratórios", () => {
  it("publica imagens multi-arquitetura", async () => {
    expect(await readFile(workflow, "utf8")).toContain("linux/amd64,linux/arm64");
  });
  it("não está preso a um curso e descobre as etapas de qualquer um", async () => {
    const texto = await readFile(workflow, "utf8");
    expect(texto).not.toContain("laboratorios/redes");
    expect(texto).not.toContain("dev-hub-lab-redes");
    expect(texto).toContain("laboratorios/*/etapa-*");
  });
});

/** Remove as linhas de comentário (`#`) de um Dockerfile. */
const semComentarios = (texto: string) =>
  texto
    .split(/\r?\n/)
    .filter((l) => !l.trimStart().startsWith("#"))
    .join("\n");

describe("autenticacao etapa 1", () => {
  it("a imagem da api emite tokens de validade curta (JWT_VALIDADE <= 30)", async () => {
    const texto = await readFile(path.join(raiz, "laboratorios", "autenticacao", "etapa-1", "api", "Dockerfile"), "utf8");
    const m = /JWT_VALIDADE[=\s]+(\d+)/.exec(semComentarios(texto));
    expect(m, "JWT_VALIDADE no Dockerfile").not.toBeNull();
    expect(Number(m![1])).toBeLessThanOrEqual(30);
  });
});

describe("autenticacao etapa 6", () => {
  it("o token do ex-funcionário do CHAMADO já venceu e a imagem tolera vencimento de anos", async () => {
    const chamado = await readFile(path.join(raiz, "projetos", "autenticacao", "cenarios", "etapa-6", "CHAMADO.md"), "utf8");
    const m = /eyJ[\w-]+\.(eyJ[\w-]+)\.[\w-]+/.exec(chamado);
    expect(m, "token no CHAMADO").not.toBeNull();
    const payload = JSON.parse(Buffer.from(m![1], "base64url").toString("utf8"));
    expect(payload.sub).toBe("carlos");
    expect(payload.exp * 1000).toBeLessThan(Date.now());

    const docker = await readFile(path.join(raiz, "laboratorios", "autenticacao", "etapa-6", "api", "Dockerfile"), "utf8");
    const t = /JWT_TOLERANCIA[=\s]+(\d+)/.exec(semComentarios(docker));
    expect(t, "JWT_TOLERANCIA no Dockerfile").not.toBeNull();
    expect(Number(t![1])).toBeGreaterThanOrEqual(315360000);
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
  it("casa 'fraco' e 'none' como palavras", () => {
    expect(casa("segredo fraco")).toBe(true);
    expect(casa("alg none")).toBe(true);
  });
  it("não casa 'fracasso' nem 'nonexistent'", () => {
    expect(casa("fracasso")).toBe(false);
    expect(casa("nonexistent")).toBe(false);
  });
});
