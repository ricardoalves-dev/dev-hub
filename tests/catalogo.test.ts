import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  NIVEIS,
  ROTULO_NIVEL,
  idDaAula,
  infoDoCaminho,
  ordenarAulas,
  posicaoNoNivel,
  vizinhos,
  url,
  urlDaAula,
  type AulaInfo,
} from "../src/lib/catalogo";

describe("infoDoCaminho", () => {
  it("extrai curso, nível, slug e ordem de uma aula com prefixo", () => {
    expect(infoDoCaminho("docker/aulas/medio/02-networks")).toEqual({
      curso: "docker",
      nivel: "medio",
      slug: "networks",
      ordem: 2,
    });
  });

  it("reconhece a ambientação na raiz de aulas/", () => {
    expect(infoDoCaminho("docker/aulas/ambientacao")).toEqual({
      curso: "docker",
      nivel: "ambientacao",
      slug: "",
      ordem: 0,
    });
  });

  it("mantém hífens do slug no básico", () => {
    expect(infoDoCaminho("docker/aulas/basico/01-imagens-containers-registry")).toEqual({
      curso: "docker",
      nivel: "basico",
      slug: "imagens-containers-registry",
      ordem: 1,
    });
  });

  it("aceita caminho com extensão .mdx", () => {
    expect(infoDoCaminho("docker/aulas/avancado/03-multi-stage-build.mdx")).toEqual({
      curso: "docker",
      nivel: "avancado",
      slug: "multi-stage-build",
      ordem: 3,
    });
  });

  it("rejeita nível desconhecido", () => {
    expect(() => infoDoCaminho("docker/aulas/expert/01-x")).toThrow();
  });
});

describe("idDaAula", () => {
  it("monta <curso>/<nivel>/<slug>", () => {
    expect(idDaAula({ curso: "docker", nivel: "medio", slug: "networks" })).toBe("docker/medio/networks");
  });
  it("usa <curso>/ambientacao para a ambientação", () => {
    expect(idDaAula({ curso: "docker", nivel: "ambientacao", slug: "" })).toBe("docker/ambientacao");
  });
});

describe("url e urlDaAula", () => {
  beforeEach(() => {
    vi.stubEnv("BASE_URL", "/dev-hub/");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("prefixa o base e normaliza barras", () => {
    expect(url("/progresso/")).toBe("/dev-hub/progresso/");
    expect(url("progresso/")).toBe("/dev-hub/progresso/");
    expect(url("//cursos//docker/")).toBe("/dev-hub/cursos/docker/");
    expect(url("/")).toBe("/dev-hub/");
    expect(url("")).toBe("/dev-hub/");
  });

  it("funciona com BASE_URL sem barra final", () => {
    vi.stubEnv("BASE_URL", "/dev-hub");
    expect(url("/progresso/")).toBe("/dev-hub/progresso/");
  });

  it("gera a URL de uma aula de nível", () => {
    expect(urlDaAula("docker/medio/networks")).toBe("/dev-hub/cursos/docker/medio/networks/");
  });

  it("gera a URL da ambientação", () => {
    expect(urlDaAula("docker/ambientacao")).toBe("/dev-hub/cursos/docker/ambientacao/");
  });
});

describe("NIVEIS e ROTULO_NIVEL", () => {
  it("ordena os níveis e rotula em pt-BR", () => {
    expect(NIVEIS).toEqual(["ambientacao", "basico", "medio", "avancado"]);
    expect(ROTULO_NIVEL).toEqual({
      ambientacao: "Ambientação",
      basico: "Básico",
      medio: "Médio",
      avancado: "Avançado",
    });
  });
});

describe("ordenarAulas", () => {
  const aula = (nivel: AulaInfo["nivel"], slug: string, ordem: number): AulaInfo => {
    const id = idDaAula({ curso: "docker", nivel, slug });
    return { id, curso: "docker", nivel, slug, ordem, titulo: id, url: `/x/${id}/` };
  };

  it("ordena por nível e depois por ordem, sem mutar a entrada", () => {
    const entrada = [
      aula("avancado", "multi-stage-build", 3),
      aula("basico", "primeiros-comandos", 2),
      aula("ambientacao", "", 0),
      aula("avancado", "imagens-enxutas-e-tags", 1),
      aula("medio", "volumes", 1),
      aula("basico", "imagens-containers-registry", 1),
    ];
    const copia = [...entrada];
    expect(ordenarAulas(entrada).map((a) => a.id)).toEqual([
      "docker/ambientacao",
      "docker/basico/imagens-containers-registry",
      "docker/basico/primeiros-comandos",
      "docker/medio/volumes",
      "docker/avancado/imagens-enxutas-e-tags",
      "docker/avancado/multi-stage-build",
    ]);
    expect(entrada).toEqual(copia);
  });
});

describe("vizinhos e posicaoNoNivel", () => {
  const aula = (nivel: AulaInfo["nivel"], slug: string, ordem: number): AulaInfo => {
    const id = idDaAula({ curso: "docker", nivel, slug });
    return { id, curso: "docker", nivel, slug, ordem, titulo: id, url: `/x/${id}/` };
  };
  const aulas = [
    aula("ambientacao", "", 0),
    aula("basico", "a", 1),
    aula("basico", "b", 2),
    aula("medio", "c", 1),
  ];

  it("cruza níveis e devolve null nas pontas", () => {
    expect(vizinhos(aulas, "docker/ambientacao")).toEqual({ anterior: null, proxima: aulas[1] });
    expect(vizinhos(aulas, "docker/basico/b")).toEqual({ anterior: aulas[1], proxima: aulas[3] });
    expect(vizinhos(aulas, "docker/medio/c")).toEqual({ anterior: aulas[2], proxima: null });
    expect(vizinhos(aulas, "docker/nao-existe")).toEqual({ anterior: null, proxima: null });
  });

  it("numera a aula dentro do próprio nível", () => {
    expect(posicaoNoNivel(aulas, "docker/basico/b")).toEqual({ numero: 2, total: 2, nivel: "basico" });
    expect(posicaoNoNivel(aulas, "docker/medio/c")).toEqual({ numero: 1, total: 1, nivel: "medio" });
    expect(posicaoNoNivel(aulas, "docker/nao-existe")).toBeNull();
  });
});
