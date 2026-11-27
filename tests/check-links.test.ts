import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { encontrarLinksQuebrados } from "../scripts/check-links.mjs";

const fixture = fileURLToPath(new URL("./fixtures/dist/", import.meta.url));

describe("encontrarLinksQuebrados", () => {
  it("retorna só os links internos que não existem no dist", async () => {
    const quebrados = await encontrarLinksQuebrados(fixture, "/dev-hub");
    expect(quebrados.map((q: { link: string }) => q.link)).toEqual(["/dev-hub/faltando/"]);
  });

  it("informa o arquivo onde o link quebrado aparece e aceita base com barra final", async () => {
    const [q] = await encontrarLinksQuebrados(fixture, "/dev-hub/");
    expect(q.arquivo.split("\\").join("/")).toBe("index.html");
  });
});
