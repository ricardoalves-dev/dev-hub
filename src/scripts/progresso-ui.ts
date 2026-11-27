// Única ponte entre as páginas e o localStorage. Lê os atributos data-* do HTML
// gerado no build e os preenche com o progresso salvo no navegador.
//
//   data-barra-progresso='["id1","id2"]'  barra + texto "N de M aulas"
//   data-aula-status="<id>"               classe `concluida`
//   data-aula-atual="<id>"                registrarVisita ao carregar
//   data-botao-concluir="<id>"            alterna "Concluir aula" / "✓ Concluída (desfazer)"
//   data-retomada='[{id,titulo,url,curso}]'  card "Continuar de onde parei"
//   data-status-curso='["ids…"]'          "Não iniciado" / "Em andamento" / "Concluído"
//   data-nota-media="<curso>"             média das melhores notas dos quizzes do curso (ou "—")
//   data-exportar / data-importar (input file) / data-zerar   página /progresso
//   data-mensagem-progresso               região aria-live com o resultado dessas ações
//
// Sem storage (aba anônima, cookies bloqueados) tudo continua funcionando na sessão,
// só não persiste. Nada aqui pode lançar exceção para a página.

import {
  CHAVE,
  carregar,
  concluirAula,
  desmarcarAula,
  estatisticas,
  exportar,
  pontoDeRetomada,
  progressoVazio,
  registrarVisita,
  salvar,
  validarImportacao,
  type Progresso,
  type StorageLike,
} from "../lib/progresso";

/** Evento disparado no `document` quando o progresso muda (ex.: pela página /progresso). */
export const EVENTO_PROGRESSO = "devhub:progresso";

interface ItemRetomada {
  id: string;
  titulo: string;
  url: string;
  curso: string;
}

function obterStorage(): StorageLike | null {
  try {
    return window.localStorage ?? null;
  } catch {
    return null;
  }
}

function lerJson<T>(texto: string | undefined, padrao: T): T {
  if (!texto) return padrao;
  try {
    return JSON.parse(texto) as T;
  } catch {
    return padrao;
  }
}

let estado: Progresso = carregar(obterStorage());

/** Relê o storage (ex.: depois de importar ou zerar o progresso). */
export function recarregar(): Progresso {
  estado = carregar(obterStorage());
  return estado;
}

/**
 * Antes de alterar, relê o storage: outro script (ex.: o Quiz) pode ter gravado
 * depois do carregamento. Se a leitura falhar, segue com o estado em memória.
 */
function sincronizar(): void {
  const st = obterStorage();
  if (!st) return;
  try {
    st.getItem(CHAVE);
  } catch {
    return;
  }
  estado = carregar(st);
}

function persistir(alterar: (p: Progresso) => Progresso): boolean {
  sincronizar();
  estado = alterar(estado);
  return salvar(estado, obterStorage());
}

const ROTULO_STATUS = {
  "nao-iniciado": "Não iniciado",
  "em-andamento": "Em andamento",
  concluido: "Concluído",
} as const;

function statusDe(ids: string[]): keyof typeof ROTULO_STATUS {
  const { concluidas, total } = estatisticas(estado, ids);
  if (total > 0 && concluidas === total) return "concluido";
  return concluidas > 0 ? "em-andamento" : "nao-iniciado";
}

function atualizarBarras(): void {
  document.querySelectorAll<HTMLElement>("[data-barra-progresso]").forEach((el) => {
    const ids = lerJson<string[]>(el.dataset.barraProgresso, []);
    const { concluidas, total, percentual } = estatisticas(estado, ids);
    el.style.setProperty("--pct", `${percentual}%`);
    el.dataset.estado = statusDe(ids);
    const trilho = el.querySelector<HTMLElement>("[role='progressbar']");
    if (trilho) {
      trilho.setAttribute("aria-valuenow", String(percentual));
      trilho.setAttribute("aria-valuetext", `${percentual}% (${concluidas} de ${total} aulas)`);
    }
    const texto = el.querySelector<HTMLElement>("[data-barra-texto]");
    if (texto) texto.textContent = `${concluidas} de ${total} ${total === 1 ? "aula" : "aulas"}`;
    const pct = el.querySelector<HTMLElement>("[data-barra-pct]");
    if (pct) pct.textContent = `${percentual}%`;
  });
}

function atualizarStatusDasAulas(): void {
  document.querySelectorAll<HTMLElement>("[data-aula-status]").forEach((el) => {
    const feita = Object.hasOwn(estado.aulas, el.dataset.aulaStatus ?? "");
    el.classList.toggle("concluida", feita);
  });
}

function atualizarStatusDosCursos(): void {
  document.querySelectorAll<HTMLElement>("[data-status-curso]").forEach((el) => {
    const s = statusDe(lerJson<string[]>(el.dataset.statusCurso, []));
    el.dataset.estado = s;
    el.textContent = ROTULO_STATUS[s];
  });
}

function atualizarBotoes(): void {
  document.querySelectorAll<HTMLButtonElement>("[data-botao-concluir]").forEach((btn) => {
    const feita = Object.hasOwn(estado.aulas, btn.dataset.botaoConcluir ?? "");
    btn.setAttribute("aria-pressed", String(feita));
    btn.classList.toggle("concluida", feita);
    const rotulo = btn.querySelector<HTMLElement>("[data-rotulo]") ?? btn;
    rotulo.textContent = feita ? "✓ Concluída (desfazer)" : "Concluir aula";
  });
}

function atualizarRetomada(): void {
  document.querySelectorAll<HTMLElement>("[data-retomada]").forEach((el) => {
    const itens = lerJson<ItemRetomada[]>(el.dataset.retomada, []);
    const vazio = Object.keys(estado.aulas).length === 0 && estado.ultimaAula === null;
    const idRetomada = vazio ? null : pontoDeRetomada(estado, itens.map((i) => i.id));
    const item = itens.find((i) => i.id === idRetomada);

    // Estados: "novo" (nunca começou), "retomar" (card visível) ou "completo" (nada pendente).
    el.dataset.estado = vazio ? "novo" : item ? "retomar" : "completo";
    if (!item) return;
    const link = el.querySelector<HTMLAnchorElement>("[data-retomada-link]");
    if (link) link.href = item.url;
    const titulo = el.querySelector<HTMLElement>("[data-retomada-titulo]");
    if (titulo) titulo.textContent = item.titulo;
    const curso = el.querySelector<HTMLElement>("[data-retomada-curso]");
    if (curso) curso.textContent = item.curso;
  });
}

function atualizarNotas(): void {
  document.querySelectorAll<HTMLElement>("[data-nota-media]").forEach((el) => {
    const prefixo = `${el.dataset.notaMedia ?? ""}/`;
    const notas = Object.entries(estado.quizzes)
      .filter(([id]) => id.startsWith(prefixo))
      .map(([, nota]) => nota);
    el.textContent = notas.length
      ? `${Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 100)}%`
      : "—";
  });
}

/** Repinta todos os elementos data-* da página a partir do estado atual. */
export function atualizarInterface(): void {
  try {
    atualizarBarras();
    atualizarStatusDasAulas();
    atualizarStatusDosCursos();
    atualizarBotoes();
    atualizarRetomada();
    atualizarNotas();
  } catch (e) {
    console.warn("Dev Hub: não foi possível atualizar o progresso na tela.", e);
  }
}

function registrarVisitaAtual(): void {
  const el = document.querySelector<HTMLElement>("[data-aula-atual]");
  const id = el?.dataset.aulaAtual;
  if (id && estado.ultimaAula !== id) persistir((p) => registrarVisita(p, id));
}

function ligarBotoes(): void {
  document.addEventListener("click", (ev) => {
    const alvo = ev.target instanceof Element ? ev.target : null;
    const btn = alvo?.closest<HTMLButtonElement>("[data-botao-concluir]");
    const id = btn?.dataset.botaoConcluir;
    if (!btn || !id) return;
    // Decide pelo que o estudante está vendo no botão.
    const feita = btn.getAttribute("aria-pressed") === "true";
    const salvo = persistir((p) => (feita ? desmarcarAula(p, id) : concluirAula(p, id)));
    const aviso = document.querySelector<HTMLElement>("[data-aviso-storage]");
    if (aviso) aviso.hidden = salvo;
    atualizarInterface();
  });
}

function mostrarMensagem(texto: string, erro = false): void {
  const el = document.querySelector<HTMLElement>("[data-mensagem-progresso]");
  if (!el) return;
  el.textContent = texto;
  el.dataset.tipo = erro ? "erro" : "ok";
}

/** Aplica um progresso novo (importado ou vazio) e repinta a página. */
function substituir(novo: Progresso, mensagem: string): void {
  estado = novo;
  const salvo = salvar(estado, obterStorage());
  const aviso = document.querySelector<HTMLElement>("[data-aviso-storage]");
  if (aviso) aviso.hidden = salvo;
  atualizarInterface();
  mostrarMensagem(
    salvo ? mensagem : `${mensagem} Atenção: o navegador não permitiu salvar, então isso vale só até fechar esta página.`,
  );
}

function dataLocal(): string {
  const d = new Date();
  const dois = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}`;
}

function exportarProgresso(): void {
  try {
    sincronizar();
    const blob = new Blob([exportar(estado)], { type: "application/json" });
    const href = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = href;
    a.download = `dev-hub-progresso-${dataLocal()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    mostrarMensagem("Arquivo de progresso gerado. Guarde-o para restaurar depois.");
  } catch {
    mostrarMensagem("Não foi possível gerar o arquivo de progresso neste navegador.", true);
  }
}

async function importarArquivo(input: HTMLInputElement): Promise<void> {
  const arquivo = input.files?.[0];
  if (!arquivo) return;
  try {
    let texto: string;
    try {
      texto = await arquivo.text();
    } catch {
      mostrarMensagem("Não foi possível ler o arquivo escolhido.", true);
      return;
    }
    const r = validarImportacao(texto);
    if (!r.ok) {
      mostrarMensagem(r.erro, true);
      return;
    }
    if (!confirm("Isso vai substituir seu progresso atual. Continuar?")) {
      mostrarMensagem("Importação cancelada. Seu progresso não foi alterado.");
      return;
    }
    substituir(r.progresso, "Progresso importado com sucesso.");
  } catch (e) {
    console.warn("Dev Hub: falha ao importar o progresso.", e);
    mostrarMensagem("Não foi possível importar o arquivo.", true);
  } finally {
    input.value = ""; // permite escolher o mesmo arquivo de novo
  }
}

function ligarPaginaProgresso(): void {
  document.querySelector("[data-exportar]")?.addEventListener("click", exportarProgresso);
  document.querySelector<HTMLInputElement>("[data-importar]")?.addEventListener("change", (ev) => {
    if (ev.target instanceof HTMLInputElement) void importarArquivo(ev.target);
  });
  document.querySelector("[data-zerar]")?.addEventListener("click", () => {
    if (!confirm("Isso apaga todo o seu progresso neste navegador. Continuar?")) return;
    substituir(progressoVazio(), "Progresso zerado.");
  });
}

function iniciar(): void {
  ligarPaginaProgresso();
  registrarVisitaAtual();
  ligarBotoes();
  atualizarInterface();

  // Outra aba mudou o progresso, ou a página voltou do cache (botão voltar).
  window.addEventListener("storage", (ev) => {
    if (ev.key === null || ev.key === CHAVE) {
      recarregar();
      atualizarInterface();
    }
  });
  window.addEventListener("pageshow", (ev) => {
    if (ev.persisted) {
      recarregar();
      atualizarInterface();
    }
  });
  document.addEventListener(EVENTO_PROGRESSO, () => {
    recarregar();
    atualizarInterface();
  });
}

try {
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar);
  else iniciar();
} catch (e) {
  console.warn("Dev Hub: progresso indisponível nesta página.", e);
}
