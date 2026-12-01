#!/usr/bin/env bash
# Testa o servidor comum do laboratório de Autenticação (comum/servidor.js).
#
# Uso: bash laboratorios/autenticacao/comum/testar-servidor.sh
#
# Sobe várias instâncias do servidor em contêineres node:24-alpine, numa rede Docker
# própria, montando esta pasta (com `npm ci` feito uma vez num volume) e com ajustes
# diferentes em cada uma. Um contêiner cliente faz as requisições e confere os status.
# Sempre remove contêineres, rede e volumes no fim. Sai com código diferente de 0 em
# qualquer desvio.
set -euo pipefail
export MSYS_NO_PATHCONV=1

IMAGEM_NODE="node:24.22.2-alpine3.24"
dir_comum="$(cd "$(dirname "$0")" && (pwd -W 2>/dev/null || pwd))"
prefixo="lab-auth-teste-$$"
rede="$prefixo"
vol_modulos="$prefixo-modulos"
vol_chaves="$prefixo-chaves"

SEGREDO="segredo-de-teste-com-mais-de-32-bytes-0123456789"
EMISSOR="https://auth.teste.lab"

instancias=()

limpar() {
  for nome in "${instancias[@]}"; do docker rm -f "$prefixo-$nome" >/dev/null 2>&1 || true; done
  docker network rm "$rede" >/dev/null 2>&1 || true
  docker volume rm "$vol_modulos" "$vol_chaves" >/dev/null 2>&1 || true
}
trap limpar EXIT

falhar() {
  echo "FALHA: $*" >&2
  exit 1
}

[ -f "$dir_comum/servidor.js" ] || falhar "servidor.js não encontrado em $dir_comum"
[ -f "$dir_comum/package-lock.json" ] || falhar "package-lock.json não encontrado em $dir_comum"

docker network create "$rede" >/dev/null
docker volume create "$vol_modulos" >/dev/null
docker volume create "$vol_chaves" >/dev/null

echo "== npm ci"
docker run --rm -v "$dir_comum:/src:ro" -v "$vol_modulos:/modulos" "$IMAGEM_NODE" sh -c \
  'mkdir /w && cp /src/package.json /src/package-lock.json /w/ && cd /w && npm ci --omit=dev --no-audit --no-fund >/dev/null && cp -r node_modules/. /modulos/' \
  || falhar "npm ci"

echo "== chaves RS256 de teste"
docker run --rm -v "$vol_chaves:/chaves" "$IMAGEM_NODE" node -e '
const { generateKeyPairSync, createPublicKey } = require("node:crypto");
const fs = require("node:fs");
for (const [nome, kid] of [["nova", "teste-nova"], ["outra", "teste-outra"]]) {
  const { privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  fs.writeFileSync(`/chaves/${nome}.pem`, privateKey.export({ type: "pkcs8", format: "pem" }));
  fs.writeFileSync(`/chaves/${nome}.pem.kid`, kid + "\n");
  const jwk = { ...createPublicKey(privateKey).export({ format: "jwk" }), kid, alg: "RS256", use: "sig" };
  fs.writeFileSync(`/chaves/${nome}.jwks.json`, JSON.stringify({ keys: [jwk] }));
}' || falhar "geração das chaves"

# subir <nome> [VAR=valor ...]: uma instância do servidor, alcançável como http://<nome>:8080.
subir() {
  local nome="$1"
  shift
  local args=()
  for par in "$@"; do args+=(-e "$par"); done
  instancias+=("$nome")
  docker run -d --name "$prefixo-$nome" --network "$rede" --network-alias "$nome" \
    -v "$dir_comum:/app/src:ro" -v "$vol_modulos:/app/node_modules:ro" -v "$vol_chaves:/chaves:ro" \
    "${args[@]}" "$IMAGEM_NODE" node /app/src/servidor.js >/dev/null
}

echo "== sem MODO o servidor não sobe"
saida=0
docker run --rm -v "$dir_comum:/app/src:ro" -v "$vol_modulos:/app/node_modules:ro" \
  "$IMAGEM_NODE" node /app/src/servidor.js >/dev/null 2>&1 || saida=$?
[ "$saida" -ne 0 ] || falhar "o servidor subiu sem MODO"
saida=0
docker run --rm -e MODO=qualquer -v "$dir_comum:/app/src:ro" -v "$vol_modulos:/app/node_modules:ro" \
  "$IMAGEM_NODE" node /app/src/servidor.js >/dev/null 2>&1 || saida=$?
[ "$saida" -ne 0 ] || falhar "o servidor subiu com MODO inválido"

echo "== subindo instâncias"
subir estrito MODO=completo LOG_LEVEL=debug "JWT_SEGREDO=$SEGREDO" JWT_ALGORITMOS=HS256 \
  JWT_TOLERANCIA=0 "JWT_EMISSOR=$EMISSOR" "COOKIE_ATRIBUTOS=Path=/; HttpOnly; SameSite=Strict"
subir permissivo MODO=completo "JWT_SEGREDO=$SEGREDO" JWT_ALGORITMOS=HS256,none \
  JWT_TOLERANCIA=120 "JWT_EMISSOR=$EMISSOR"
subir sem-segredo-1 MODO=completo
subir sem-segredo-2 MODO=completo
subir validador-barra MODO=validador "JWT_SEGREDO=$SEGREDO" "JWT_EMISSOR=$EMISSOR/"
subir emissor-rs MODO=emissor JWT_CHAVE_PRIVADA=/chaves/nova.pem "JWT_EMISSOR=$EMISSOR"
subir validador-rs-url MODO=validador JWT_ALGORITMOS=RS256 \
  JWT_CHAVES=http://emissor-rs:8080/.well-known/jwks.json "JWT_EMISSOR=$EMISSOR"
subir validador-rs-arquivo MODO=validador JWT_ALGORITMOS=RS256 \
  JWT_CHAVES=/chaves/outra.jwks.json "JWT_EMISSOR=$EMISSOR"

echo "== requisições"
resultado=0
docker run --rm -i --network "$rede" -e "SEGREDO=$SEGREDO" -e "EMISSOR=$EMISSOR" "$IMAGEM_NODE" \
  node --input-type=module - <<'JS' || resultado=$?
import { createHmac } from "node:crypto";

const { SEGREDO, EMISSOR } = process.env;
let falhas = 0;
const url = (inst, rota) => `http://${inst}:8080${rota}`;

function conferir(descricao, ok, detalhe = "") {
  console.log(`${ok ? "ok   " : "FALHA"} ${descricao}${ok ? "" : ` (${detalhe})`}`);
  if (!ok) falhas++;
}

async function esperar(inst) {
  for (let i = 0; i < 60; i++) {
    try {
      if ((await fetch(url(inst, "/health"))).status === 200) return;
    } catch {}
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${inst} não respondeu /health`);
}

async function login(inst, usuario, senha) {
  const res = await fetch(url(inst, "/auth/login"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ usuario, senha }),
  });
  const corpo = await res.json().catch(() => ({}));
  return { res, token: corpo.token };
}

async function get(inst, rota, { token, cookie, cabecalhos } = {}) {
  const headers = { ...cabecalhos };
  if (token) headers.Authorization = `Bearer ${token}`;
  if (cookie) headers.Cookie = cookie;
  return fetch(url(inst, rota), { headers });
}

const b64 = (obj) => Buffer.from(JSON.stringify(obj)).toString("base64url");
function hs256(payload) {
  const dados = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(payload)}`;
  return `${dados}.${createHmac("sha256", SEGREDO).update(dados).digest("base64url")}`;
}
const semAssinatura = (payload) => `${b64({ alg: "none" })}.${b64(payload)}.`;
const agora = () => Math.floor(Date.now() / 1000);

const todas = ["estrito", "permissivo", "sem-segredo-1", "sem-segredo-2", "validador-barra",
  "emissor-rs", "validador-rs-url", "validador-rs-arquivo"];
await Promise.all(todas.map(esperar));

// /health
const health = await fetch(url("estrito", "/health"));
conferir("/health -> 200 {status: ok}", health.status === 200 && (await health.json()).status === "ok");

// login e cookie
const { res: resLogin, token } = await login("estrito", "ana", "ana-senha-do-lab");
conferir("login de ana -> 200 com token", resLogin.status === 200 && typeof token === "string", resLogin.status);
const cookies = resLogin.headers.getSetCookie();
conferir("Set-Cookie com os atributos dados",
  cookies.length === 1 && cookies[0] === `sessao=${token}; Path=/; HttpOnly; SameSite=Strict`, cookies.join(" | "));
conferir("login com senha inválida -> 401", (await login("estrito", "ana", "outra")).res.status === 401);
conferir("login de admin com senha chutada -> 401", (await login("estrito", "admin", "admin")).res.status === 401);
conferir("login de usuário inexistente -> 401", (await login("estrito", "zeca", "x")).res.status === 401);

// /api/perfil
const semToken = await get("estrito", "/api/perfil");
conferir("/api/perfil sem token -> 401", semToken.status === 401, semToken.status);
conferir("401 com WWW-Authenticate",
  semToken.headers.get("www-authenticate") === 'Bearer realm="api"', semToken.headers.get("www-authenticate"));
const semBearer = await get("estrito", "/api/perfil", { cabecalhos: { Authorization: `Token ${token}` } });
conferir("Authorization sem Bearer -> 401 sem error no desafio",
  semBearer.status === 401 && semBearer.headers.get("www-authenticate") === 'Bearer realm="api"', semBearer.headers.get("www-authenticate"));
const recusado = await get("estrito", "/api/perfil", { token: token.slice(0, -2) + "xx" });
conferir("token recusado -> 401 com error=invalid_token",
  recusado.status === 401 && recusado.headers.get("www-authenticate") === 'Bearer realm="api", error="invalid_token"', recusado.headers.get("www-authenticate"));
const perfil = await get("estrito", "/api/perfil", { token });
const corpoPerfil = await perfil.json().catch(() => ({}));
conferir("/api/perfil com token -> 200 {sub, papel}",
  perfil.status === 200 && corpoPerfil.sub === "ana" && corpoPerfil.papel === "usuario", JSON.stringify(corpoPerfil));
conferir("/api/perfil pelo cookie -> 200", (await get("estrito", "/api/perfil", { cookie: `x=1; sessao=${token}` })).status === 200);
conferir("/api/relatorios com token -> 200", (await get("estrito", "/api/relatorios", { token })).status === 200);
conferir("token adulterado -> 401", (await get("estrito", "/api/perfil", { token: token.slice(0, -2) + "xx" })).status === 401);

// /api/admin
conferir("/api/admin com token de ana -> 403", (await get("estrito", "/api/admin", { token })).status === 403);
conferir("/api/admin sem token -> 401", (await get("estrito", "/api/admin")).status === 401);
const adminHs = hs256({ sub: "admin", papel: "admin", iss: EMISSOR, iat: agora(), exp: agora() + 300 });
conferir("/api/admin com token admin assinado -> 200", (await get("estrito", "/api/admin", { token: adminHs })).status === 200);

// alg none
const none = semAssinatura({ sub: "x", papel: "admin", iss: EMISSOR, iat: agora(), exp: agora() + 300 });
conferir("alg none com JWT_ALGORITMOS=HS256 -> 401", (await get("estrito", "/api/admin", { token: none })).status === 401);
conferir("alg none com JWT_ALGORITMOS=HS256,none -> 200", (await get("permissivo", "/api/admin", { token: none })).status === 200);
const noneVencido = semAssinatura({ sub: "x", papel: "admin", iss: EMISSOR, iat: agora() - 900, exp: agora() - 600 });
conferir("alg none vencido -> 401 mesmo aceitando none", (await get("permissivo", "/api/admin", { token: noneVencido })).status === 401);
const noneSemExp = semAssinatura({ sub: "x", papel: "admin", iss: EMISSOR });
conferir("alg none sem exp -> 401 mesmo aceitando none", (await get("permissivo", "/api/admin", { token: noneSemExp })).status === 401);
const noneOutroIss = semAssinatura({ sub: "x", papel: "admin", iss: "https://outro.lab", exp: agora() + 300 });
conferir("alg none com outro iss -> 401 mesmo aceitando none", (await get("permissivo", "/api/admin", { token: noneOutroIss })).status === 401);
const noneComAssinatura = `${b64({ alg: "none" })}.${b64({ sub: "x", papel: "admin", iss: EMISSOR, exp: agora() + 300 })}.abc`;
conferir("alg none com assinatura -> 401", (await get("permissivo", "/api/admin", { token: noneComAssinatura })).status === 401);
conferir("token HS256 válido também aceito com HS256,none", (await get("permissivo", "/api/perfil", { token })).status === 200);

// tolerância de relógio
const vencido = hs256({ sub: "ana", papel: "usuario", iss: EMISSOR, iat: agora() - 960, exp: agora() - 60 });
conferir("vencido há 60 s com JWT_TOLERANCIA=0 -> 401", (await get("estrito", "/api/perfil", { token: vencido })).status === 401);
conferir("vencido há 60 s com JWT_TOLERANCIA=120 -> 200", (await get("permissivo", "/api/perfil", { token: vencido })).status === 200);

// segredo gerado a cada inicialização
const t1 = (await login("sem-segredo-1", "ana", "ana-senha-do-lab")).token;
const t2 = (await login("sem-segredo-2", "ana", "ana-senha-do-lab")).token;
conferir("sem JWT_SEGREDO: aceita o próprio token", (await get("sem-segredo-1", "/api/perfil", { token: t1 })).status === 200);
conferir("sem JWT_SEGREDO: recusa o token da outra (1 -> 2)", (await get("sem-segredo-2", "/api/perfil", { token: t1 })).status === 401);
conferir("sem JWT_SEGREDO: recusa o token da outra (2 -> 1)", (await get("sem-segredo-1", "/api/perfil", { token: t2 })).status === 401);
conferir("mesmo JWT_SEGREDO: uma aceita o token da outra", (await get("permissivo", "/api/perfil", { token })).status === 200);

// emissor
const outroIss = hs256({ sub: "ana", papel: "usuario", iss: "https://outro.lab", iat: agora(), exp: agora() + 300 });
conferir("iss diferente do esperado -> 401", (await get("estrito", "/api/perfil", { token: outroIss })).status === 401);
conferir("validador com iss esperado diferente -> 401", (await get("validador-barra", "/api/relatorios", { token })).status === 401);
conferir("validador não tem /auth/login", (await login("validador-barra", "ana", "ana-senha-do-lab")).res.status === 404);

// RS256 e JWKS
const jwks = await fetch(url("emissor-rs", "/.well-known/jwks.json"));
const corpoJwks = await jwks.json().catch(() => ({}));
conferir("emissor RS256 publica o JWKS com o kid",
  jwks.status === 200 && corpoJwks.keys?.length === 1 && corpoJwks.keys[0].kid === "teste-nova" && !corpoJwks.keys[0].d,
  JSON.stringify(corpoJwks));
conferir("emissor HS256 não publica JWKS", (await fetch(url("estrito", "/.well-known/jwks.json"))).status === 404);
const { res: resRs, token: tokenRs } = await login("emissor-rs", "ana", "ana-senha-do-lab");
conferir("login no emissor RS256 -> 200", resRs.status === 200, resRs.status);
conferir("emissor não tem /api/*", (await get("emissor-rs", "/api/perfil", { token: tokenRs })).status === 404);
const cabecalhoRs = JSON.parse(Buffer.from(String(tokenRs).split(".")[0], "base64url").toString());
conferir("token RS256 com o kid do arquivo", cabecalhoRs.alg === "RS256" && cabecalhoRs.kid === "teste-nova", JSON.stringify(cabecalhoRs));
conferir("validador RS256 com JWKS por URL -> 200", (await get("validador-rs-url", "/api/relatorios", { token: tokenRs })).status === 200);
conferir("validador RS256 com JWKS de outra chave -> 401", (await get("validador-rs-arquivo", "/api/relatorios", { token: tokenRs })).status === 401);
conferir("validador RS256 recusa HS256", (await get("validador-rs-url", "/api/relatorios", { token })).status === 401);

if (falhas) {
  console.log(`${falhas} verificação(ões) falharam`);
  process.exit(1);
}
JS
[ "$resultado" -eq 0 ] || falhar "requisições"

echo "== logs não mostram o segredo"
logs="$(docker logs "$prefixo-estrito" 2>&1)"
echo "$logs" | grep -qF "[debug] 401 em GET /api/perfil: token (Authorization) recusado" || falhar "o log de debug não mostra o motivo do 401"
if echo "$logs" | grep -qF "$SEGREDO"; then falhar "o log mostra o JWT_SEGREDO"; fi
logs_sem="$(docker logs "$prefixo-sem-segredo-1" 2>&1)"
echo "$logs_sem" | grep -q "\[warn\].*JWT_SEGREDO" || falhar "sem JWT_SEGREDO não há aviso em warn"
if docker logs "$prefixo-emissor-rs" 2>&1 | grep -q "PRIVATE KEY"; then falhar "o log mostra a chave privada"; fi

echo "OK: servidor comum aprovado"
