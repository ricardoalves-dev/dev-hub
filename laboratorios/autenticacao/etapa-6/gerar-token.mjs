// Gera, uma única vez, o token do ex-funcionário colado no CHAMADO da etapa 6 e no verificar.
// Uso: node laboratorios/autenticacao/etapa-6/gerar-token.mjs
// Assina HS256 com o mesmo JWT_SEGREDO da imagem api (ver api/Dockerfile). O token já expirou:
// sub carlos, papel usuario, iat em 2026-06-01 e exp em 2026-08-31 (23:59:59 UTC).
import { createHmac } from "node:crypto";

const SEGREDO = "7630f989b0c07462a6a0cf58f5fc32f76e2964773ca601f50e64ef595ea438dd";
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const corpo = {
  sub: "carlos",
  papel: "usuario",
  iat: Math.floor(Date.parse("2026-06-01T00:00:00Z") / 1000),
  exp: Math.floor(Date.parse("2026-08-31T23:59:59Z") / 1000),
};
const entrada = `${b64({ alg: "HS256", typ: "JWT" })}.${b64(corpo)}`;
const assinatura = createHmac("sha256", SEGREDO).update(entrada).digest("base64url");
console.log(`${entrada}.${assinatura}`);
