// Servidor comum dos cenários do laboratório de Redes. Só módulos nativos do Node.
//
// Variáveis lidas:
//   HOST          endereço de escuta (o padrão de cada etapa vem do ENV do Dockerfile)
//   PORT          porta de escuta
//   CORS_ORIGENS  origens aceitas, separadas por vírgula (ex.: http://localhost:8081)
//   LOG_LEVEL     debug | info | warn | error
//   MODO          comportamento extra da etapa; definido só no Dockerfile, nunca no compose.
//                 Valores: "forcar-https" (redireciona 301 para https:// quando o
//                 cabeçalho X-Forwarded-Proto não é "https"). Outros valores: nada muda.
//
// Rotas: GET /health -> {"status":"ok"}; GET /tarefas -> lista fixa.

"use strict";

const http = require("node:http");

const HOST = process.env.HOST || "0.0.0.0";
const PORT = Number(process.env.PORT || 8080);
const MODO = (process.env.MODO || "").trim();
const CORS_ORIGENS = (process.env.CORS_ORIGENS || "")
  .split(",")
  .map((o) => o.trim())
  .filter(Boolean);

const NIVEIS = { debug: 10, info: 20, warn: 30, error: 40 };
const nivelAtual = NIVEIS[(process.env.LOG_LEVEL || "info").toLowerCase()] ?? NIVEIS.info;

function log(nivel, mensagem) {
  if (NIVEIS[nivel] < nivelAtual) return;
  const linha = `${new Date().toISOString()} [${nivel}] ${mensagem}`;
  if (NIVEIS[nivel] >= NIVEIS.warn) console.error(linha);
  else console.log(linha);
}

const TAREFAS = [
  { id: 1, titulo: "Revisar o pedido de compra", concluida: false },
  { id: 2, titulo: "Atualizar o cadastro de clientes", concluida: true },
  { id: 3, titulo: "Enviar o relatório semanal", concluida: false },
];

function responderJson(res, status, corpo, extras = {}) {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(texto),
    ...extras,
  });
  res.end(texto);
}

// Cabeçalhos CORS para a origem do pedido, se ela estiver na lista.
function cabecalhosCors(req) {
  const origem = req.headers.origin;
  if (!origem || !CORS_ORIGENS.includes(origem)) return {};
  return {
    "Access-Control-Allow-Origin": origem,
    Vary: "Origin",
  };
}

const servidor = http.createServer((req, res) => {
  const caminho = (req.url || "/").split("?")[0];
  res.on("finish", () => log("info", `${req.method} ${req.url} -> ${res.statusCode}`));
  log("debug", `cabeçalhos: ${JSON.stringify(req.headers)}`);

  if (MODO === "forcar-https" && req.headers["x-forwarded-proto"] !== "https") {
    const host = req.headers.host || "localhost";
    res.writeHead(301, { Location: `https://${host}${req.url || "/"}`, "Content-Length": 0 });
    res.end();
    return;
  }

  const cors = cabecalhosCors(req);

  if (req.method === "OPTIONS") {
    const extras = { ...cors, "Content-Length": 0 };
    if (cors["Access-Control-Allow-Origin"]) {
      extras["Access-Control-Allow-Methods"] = "GET, OPTIONS";
      extras["Access-Control-Allow-Headers"] =
        req.headers["access-control-request-headers"] || "Content-Type";
      extras["Access-Control-Max-Age"] = "600";
    } else if (req.headers.origin) {
      log("warn", `CORS: origem não permitida: ${req.headers.origin}`);
    }
    res.writeHead(204, extras);
    res.end();
    return;
  }

  if (req.method === "GET" && caminho === "/health") {
    responderJson(res, 200, { status: "ok" }, cors);
    return;
  }
  if (req.method === "GET" && caminho === "/tarefas") {
    responderJson(res, 200, TAREFAS, cors);
    return;
  }
  responderJson(res, 404, { erro: "rota não encontrada" }, cors);
});

servidor.on("error", (erro) => {
  log("error", `não foi possível escutar em ${HOST}:${PORT}: ${erro.message}`);
  process.exit(1);
});

servidor.listen(PORT, HOST, () => {
  log("info", `escutando em ${HOST}:${PORT}`);
  if (CORS_ORIGENS.length) log("info", `CORS liberado para: ${CORS_ORIGENS.join(", ")}`);
});

// Como processo 1 do contêiner, o Node não encerra sozinho com SIGTERM/SIGINT.
for (const sinal of ["SIGTERM", "SIGINT"]) {
  process.on(sinal, () => {
    log("info", `${sinal} recebido, encerrando`);
    servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
