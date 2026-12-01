// Servidor comum dos cenários do laboratório de Autenticação. Node 24 (ESM), dependência
// única: jose. Testado por comum/testar-servidor.sh.
//
// Variáveis lidas (padrão entre parênteses):
//   MODO               obrigatória; definida só no Dockerfile, nunca no compose.
//                        completo  -> /auth/login, JWKS e /api/*
//                        emissor   -> só /auth/login e JWKS
//                        validador -> só /api/*
//                      Ausente ou com outro valor: o servidor não sobe.
//   PORT               porta de escuta (8080), em todas as interfaces
//   LOG_LEVEL          debug | info | warn | error (info). debug mostra os cabeçalhos e o
//                      motivo de cada 401; nunca o segredo, a chave privada ou senhas.
//   JWT_SEGREDO        segredo HS256 (ausente: um aleatório de 32 bytes a cada inicialização,
//                      com aviso em warn quando algum algoritmo HS está em uso)
//   JWT_ALGORITMOS     algoritmos aceitos, separados por vírgula (RS256 se JWT_CHAVE_PRIVADA
//                      ou JWT_CHAVES estiver definida; senão HS256). "none" aceita token sem
//                      assinatura, conferindo exp e as demais claims (a jose recusa none).
//   JWT_EMISSOR        iss emitido e exigido (sem padrão: não emitido nem conferido)
//   JWT_AUDIENCIA      aud emitido e exigido (sem padrão: não emitido nem conferido)
//   JWT_VALIDADE       validade do token emitido, em segundos (900)
//   JWT_TOLERANCIA     tolerância de relógio na validação, em segundos (0)
//   JWT_CHAVES         chaves públicas RS: caminho de um arquivo JWKS ou URL http(s)://
//                      (sem padrão: usa a chave pública da JWT_CHAVE_PRIVADA, se houver)
//   JWT_CHAVE_PRIVADA  caminho da chave privada RS256 em PEM; o kid vem de <caminho>.kid.
//                      Com ela o serviço assina RS256 e publica /.well-known/jwks.json.
//   COOKIE_ATRIBUTOS   atributos do cookie sessao, depois de "sessao=<jwt>; "
//                      ("Path=/; HttpOnly; SameSite=Lax")
//
// Rotas: GET /health; POST /auth/login {usuario, senha}; GET /.well-known/jwks.json;
//        GET /api/perfil, /api/relatorios (qualquer papel), /api/admin (papel admin).
// Exigidas em todo token: sub e exp. Token por Authorization: Bearer ou pelo cookie sessao.
// Usuários: ana (papel usuario, senha ana-senha-do-lab) e admin (senha aleatória gerada a
// cada inicialização, nunca exibida). Senhas guardadas como hash scrypt com salt.

import http from "node:http";
import { readFileSync } from "node:fs";
import { createPrivateKey, createPublicKey, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import * as jose from "jose";

const scryptAsync = promisify(scrypt);

// ---------- log ----------
const NIVEIS = { debug: 10, info: 20, warn: 30, error: 40 };
const nivelAtual = NIVEIS[(process.env.LOG_LEVEL || "info").toLowerCase()] ?? NIVEIS.info;

function log(nivel, mensagem) {
  if (NIVEIS[nivel] < nivelAtual) return;
  const linha = `${new Date().toISOString()} [${nivel}] ${mensagem}`;
  if (NIVEIS[nivel] >= NIVEIS.warn) console.error(linha);
  else console.log(linha);
}

function abortar(mensagem) {
  log("error", mensagem);
  process.exit(1);
}

// ---------- configuração ----------
const env = (nome) => {
  const valor = process.env[nome];
  return valor === undefined || valor.trim() === "" ? undefined : valor.trim();
};

function inteiro(nome, padrao, minimo, maximo = Infinity) {
  const texto = env(nome);
  if (texto === undefined) return padrao;
  if (!/^\d+$/.test(texto) || Number(texto) < minimo || Number(texto) > maximo) {
    const faixa = maximo === Infinity ? `>= ${minimo}` : `entre ${minimo} e ${maximo}`;
    abortar(`${nome} inválido: "${texto}" (esperado um inteiro ${faixa})`);
  }
  return Number(texto);
}

const MODOS = ["completo", "emissor", "validador"];
const MODO = env("MODO");
if (!MODO || !MODOS.includes(MODO)) {
  abortar(`MODO ausente ou inválido (${MODO ?? "vazio"}); use um de: ${MODOS.join(", ")}`);
}
const emite = MODO !== "validador";
const valida = MODO !== "emissor";

const PORT = inteiro("PORT", 8080, 1, 65535);
const VALIDADE = inteiro("JWT_VALIDADE", 900, 1);
const TOLERANCIA = inteiro("JWT_TOLERANCIA", 0, 0);
const EMISSOR = env("JWT_EMISSOR");
const AUDIENCIA = env("JWT_AUDIENCIA");
const COOKIE_ATRIBUTOS = process.env.COOKIE_ATRIBUTOS ?? "Path=/; HttpOnly; SameSite=Lax";
const CAMINHO_PRIVADA = env("JWT_CHAVE_PRIVADA");
const ORIGEM_CHAVES = env("JWT_CHAVES");

const ALGORITMOS_SUPORTADOS = ["HS256", "HS384", "HS512", "RS256", "RS384", "RS512", "PS256", "ES256", "none"];
const ALGORITMOS = (env("JWT_ALGORITMOS") ?? (CAMINHO_PRIVADA || ORIGEM_CHAVES ? "RS256" : "HS256"))
  .split(",")
  .map((a) => a.trim())
  .filter(Boolean);
for (const alg of ALGORITMOS) {
  if (!ALGORITMOS_SUPORTADOS.includes(alg)) {
    abortar(`JWT_ALGORITMOS: algoritmo não suportado "${alg}" (suportados: ${ALGORITMOS_SUPORTADOS.join(", ")})`);
  }
}
if (!ALGORITMOS.length) abortar("JWT_ALGORITMOS vazio");
const ACEITA_SEM_ASSINATURA = ALGORITMOS.includes("none");
const ALGORITMOS_ASSINADOS = ALGORITMOS.filter((a) => a !== "none");

// Chave de assinatura: RS256 com a chave privada, senão HS256 com o segredo.
let chavePrivada;
let kid;
let jwksPublico;
if (CAMINHO_PRIVADA) {
  try {
    chavePrivada = createPrivateKey(readFileSync(CAMINHO_PRIVADA, "utf8"));
  } catch (erro) {
    abortar(`JWT_CHAVE_PRIVADA: não foi possível ler a chave em ${CAMINHO_PRIVADA} (${erro.code ?? erro.message})`);
  }
  if (chavePrivada.asymmetricKeyType !== "rsa") abortar("JWT_CHAVE_PRIVADA: a chave precisa ser RSA");
  try {
    kid = readFileSync(`${CAMINHO_PRIVADA}.kid`, "utf8").trim();
  } catch (erro) {
    abortar(`JWT_CHAVE_PRIVADA: arquivo ${CAMINHO_PRIVADA}.kid não encontrado (${erro.code ?? erro.message})`);
  }
  if (!kid) abortar(`JWT_CHAVE_PRIVADA: ${CAMINHO_PRIVADA}.kid está vazio`);
  const publica = createPublicKey(chavePrivada).export({ format: "jwk" });
  jwksPublico = { keys: [{ kty: publica.kty, n: publica.n, e: publica.e, kid, alg: "RS256", use: "sig" }] };
}
const ALG_ASSINATURA = chavePrivada ? "RS256" : "HS256";

const usaHs = ALGORITMOS_ASSINADOS.some((a) => a.startsWith("HS")) || (emite && ALG_ASSINATURA === "HS256");
let segredo;
if (env("JWT_SEGREDO") !== undefined) {
  segredo = new TextEncoder().encode(process.env.JWT_SEGREDO);
} else {
  segredo = randomBytes(32);
  if (usaHs) log("warn", "JWT_SEGREDO não definido: usando um segredo aleatório gerado nesta inicialização");
}

// Chaves públicas para validar RS/PS/ES.
let chavesPublicas;
if (valida) {
  if (ORIGEM_CHAVES && /^https?:\/\//i.test(ORIGEM_CHAVES)) {
    chavesPublicas = jose.createRemoteJWKSet(new URL(ORIGEM_CHAVES));
  } else if (ORIGEM_CHAVES) {
    let conjunto;
    try {
      conjunto = JSON.parse(readFileSync(ORIGEM_CHAVES, "utf8"));
    } catch (erro) {
      abortar(`JWT_CHAVES: não foi possível ler o JWKS em ${ORIGEM_CHAVES} (${erro.code ?? erro.message})`);
    }
    try {
      chavesPublicas = jose.createLocalJWKSet(conjunto);
    } catch (erro) {
      abortar(`JWT_CHAVES: JWKS inválido em ${ORIGEM_CHAVES} (${erro.message})`);
    }
  } else if (jwksPublico) {
    chavesPublicas = jose.createLocalJWKSet(jwksPublico);
  } else if (ALGORITMOS_ASSINADOS.some((a) => !a.startsWith("HS"))) {
    abortar("JWT_ALGORITMOS pede chave pública, mas nem JWT_CHAVES nem JWT_CHAVE_PRIVADA foram definidas");
  }
}

// ---------- usuários ----------
async function hashSenha(senha, salt) {
  return scryptAsync(senha, salt, 64);
}

async function criarUsuario(papel, senha) {
  const salt = randomBytes(16);
  return { papel, salt, hash: await hashSenha(senha, salt) };
}

const USUARIOS = new Map([
  ["ana", await criarUsuario("usuario", "ana-senha-do-lab")],
  ["admin", await criarUsuario("admin", randomBytes(32).toString("base64url"))],
]);
// Usado para usuários inexistentes, para o tempo de resposta não revelar quem existe.
const USUARIO_FICTICIO = await criarUsuario("", randomBytes(32).toString("base64url"));

async function autenticar(usuario, senha) {
  if (typeof usuario !== "string" || typeof senha !== "string") return undefined;
  const registro = USUARIOS.get(usuario);
  const alvo = registro ?? USUARIO_FICTICIO;
  const calculado = await hashSenha(senha, alvo.salt);
  const confere = timingSafeEqual(calculado, alvo.hash);
  return registro && confere ? { sub: usuario, papel: registro.papel } : undefined;
}

// ---------- tokens ----------
async function emitirToken({ sub, papel }) {
  const agora = Math.floor(Date.now() / 1000);
  let jwt = new jose.SignJWT({ papel })
    .setProtectedHeader(chavePrivada ? { alg: "RS256", kid, typ: "JWT" } : { alg: "HS256", typ: "JWT" })
    .setSubject(sub)
    .setIssuedAt(agora)
    .setExpirationTime(agora + VALIDADE);
  if (EMISSOR) jwt = jwt.setIssuer(EMISSOR);
  if (AUDIENCIA) jwt = jwt.setAudience(AUDIENCIA);
  return jwt.sign(chavePrivada ?? segredo);
}

const opcoesClaims = {
  clockTolerance: TOLERANCIA,
  requiredClaims: ["sub", "exp"],
  ...(EMISSOR ? { issuer: EMISSOR } : {}),
  ...(AUDIENCIA ? { audience: AUDIENCIA } : {}),
};

async function chaveDeValidacao(cabecalho, token) {
  if (cabecalho.alg?.startsWith("HS")) return segredo;
  if (!chavesPublicas) throw new Error("nenhuma chave pública configurada");
  return chavesPublicas(cabecalho, token);
}

// Devolve o payload do token ou lança um erro com o motivo.
async function validarToken(token) {
  const cabecalho = jose.decodeProtectedHeader(token);
  if (cabecalho.alg === "none") {
    if (!ACEITA_SEM_ASSINATURA) throw new Error('algoritmo "none" não está em JWT_ALGORITMOS');
    return jose.UnsecuredJWT.decode(token, opcoesClaims).payload;
  }
  if (!ALGORITMOS_ASSINADOS.length) throw new Error(`algoritmo "${cabecalho.alg}" não está em JWT_ALGORITMOS`);
  const { payload } = await jose.jwtVerify(token, chaveDeValidacao, {
    ...opcoesClaims,
    algorithms: ALGORITMOS_ASSINADOS,
  });
  return payload;
}

// Resumo seguro do token para o log de debug: cabeçalho e claims de controle.
function resumoToken(token) {
  try {
    const { alg, kid: kidToken } = jose.decodeProtectedHeader(token);
    const { sub, iss, aud, iat, exp } = jose.decodeJwt(token);
    return JSON.stringify({ alg, kid: kidToken, sub, iss, aud, iat, exp });
  } catch {
    return "ilegível";
  }
}

// ---------- HTTP ----------
function responderJson(res, status, corpo, extras = {}) {
  const texto = JSON.stringify(corpo);
  res.writeHead(status, {
    "Content-Type": "application/json; charset=utf-8",
    "Content-Length": Buffer.byteLength(texto),
    "Cache-Control": "no-store",
    ...extras,
  });
  res.end(texto);
}

// Sem token reconhecido: desafio sem código de erro (RFC 6750, 3.1).
// Token que chegou e foi recusado: error="invalid_token".
function naoAutorizado(req, res, motivo, recusado) {
  log("debug", `401 em ${req.method} ${req.url}: ${motivo}`);
  const desafio = recusado ? 'Bearer realm="api", error="invalid_token"' : 'Bearer realm="api"';
  responderJson(res, 401, { erro: "não autorizado" }, { "WWW-Authenticate": desafio });
}

function tokenDoPedido(req) {
  const autorizacao = req.headers.authorization;
  if (autorizacao) {
    const m = /^Bearer\s+(\S+)\s*$/i.exec(autorizacao);
    return m ? { token: m[1], origem: "Authorization" } : { erro: "cabeçalho Authorization sem Bearer" };
  }
  for (const parte of (req.headers.cookie || "").split(";")) {
    const igual = parte.indexOf("=");
    if (igual !== -1 && parte.slice(0, igual).trim() === "sessao") {
      const token = parte.slice(igual + 1).trim();
      if (token) return { token, origem: "cookie sessao" };
    }
  }
  return { erro: "nenhum token (sem Authorization: Bearer e sem cookie sessao)" };
}

const LIMITE_CORPO = 16 * 1024;
function lerCorpo(req) {
  return new Promise((resolve, reject) => {
    const partes = [];
    let tamanho = 0;
    req.on("data", (parte) => {
      tamanho += parte.length;
      if (tamanho > LIMITE_CORPO) {
        reject(new Error("corpo grande demais"));
        req.destroy();
        return;
      }
      partes.push(parte);
    });
    req.on("end", () => resolve(Buffer.concat(partes).toString("utf8")));
    req.on("error", reject);
  });
}

async function rotaLogin(req, res) {
  let dados;
  try {
    dados = JSON.parse(await lerCorpo(req));
  } catch {
    responderJson(res, 400, { erro: 'corpo precisa ser JSON {"usuario", "senha"}' });
    return;
  }
  const identidade = await autenticar(dados?.usuario, dados?.senha);
  if (!identidade) {
    log("debug", `401 em ${req.method} ${req.url}: usuário ou senha não conferem`);
    responderJson(res, 401, { erro: "usuário ou senha inválidos" });
    return;
  }
  const token = await emitirToken(identidade);
  const cookie = COOKIE_ATRIBUTOS.trim() ? `sessao=${token}; ${COOKIE_ATRIBUTOS.trim()}` : `sessao=${token}`;
  responderJson(res, 200, { token }, { "Set-Cookie": cookie });
}

async function rotaApi(req, res, caminho) {
  const { token, origem, erro } = tokenDoPedido(req);
  if (!token) {
    naoAutorizado(req, res, erro);
    return;
  }
  let payload;
  try {
    payload = await validarToken(token);
  } catch (falha) {
    naoAutorizado(req, res, `token (${origem}) recusado: ${falha.code ? `${falha.code}: ` : ""}${falha.message}; token ${resumoToken(token)}`, true);
    return;
  }
  if (caminho === "/api/admin") {
    if (payload.papel !== "admin") {
      responderJson(res, 403, { erro: "acesso restrito ao papel admin" });
      return;
    }
    responderJson(res, 200, { sub: payload.sub, papel: payload.papel, area: "administração" });
    return;
  }
  if (caminho === "/api/relatorios") {
    responderJson(res, 200, {
      sub: payload.sub,
      papel: payload.papel,
      relatorios: [
        { id: 1, titulo: "Vendas do mês" },
        { id: 2, titulo: "Chamados abertos" },
      ],
    });
    return;
  }
  responderJson(res, 200, { sub: payload.sub, papel: payload.papel });
}

const ROTAS_API = ["/api/perfil", "/api/relatorios", "/api/admin"];

async function tratar(req, res) {
  const caminho = (req.url || "/").split("?")[0];
  res.on("finish", () => log("info", `${req.method} ${req.url} -> ${res.statusCode}`));
  log("debug", `cabeçalhos de ${req.method} ${req.url}: ${JSON.stringify(req.headers)}`);

  if (req.method === "GET" && caminho === "/health") {
    responderJson(res, 200, { status: "ok" });
  } else if (emite && req.method === "POST" && caminho === "/auth/login") {
    await rotaLogin(req, res);
  } else if (emite && jwksPublico && req.method === "GET" && caminho === "/.well-known/jwks.json") {
    responderJson(res, 200, jwksPublico, { "Cache-Control": "public, max-age=60" });
  } else if (valida && req.method === "GET" && ROTAS_API.includes(caminho)) {
    await rotaApi(req, res, caminho);
  } else {
    responderJson(res, 404, { erro: "rota não encontrada" });
  }
}

const servidor = http.createServer((req, res) => {
  tratar(req, res).catch((erro) => {
    log("error", `erro em ${req.method} ${req.url}: ${erro.message}`);
    if (!res.headersSent) responderJson(res, 500, { erro: "erro interno" });
    else res.destroy();
  });
});

servidor.on("error", (erro) => abortar(`não foi possível escutar na porta ${PORT}: ${erro.message}`));

servidor.listen(PORT, () => {
  log("info", `modo ${MODO}, escutando na porta ${PORT}`);
});

// Como processo 1 do contêiner, o Node não encerra sozinho com SIGTERM/SIGINT.
for (const sinal of ["SIGTERM", "SIGINT"]) {
  process.on(sinal, () => {
    log("info", `${sinal} recebido, encerrando`);
    servidor.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
