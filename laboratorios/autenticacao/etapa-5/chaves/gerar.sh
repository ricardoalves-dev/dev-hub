#!/bin/sh
# Gera os pares de chaves RS256 da etapa 5: a "antiga" (kid 2026-05) e a "nova" (kid 2026-11),
# cada uma com <nome>.pem (privada), <nome>.pem.kid e jwks-<nome>.json (só a chave pública).
#
# A privada da "antiga" é descartada logo após gerar o JWKS: nenhuma imagem a usa (só a pública
# entra no jwks.json do relatorios), então antiga.pem não fica no repositório.
#
# As chaves ficam versionadas de propósito: são só deste laboratório e não protegem nada real.
# Este script RECUSA sobrescrever arquivos existentes. Para regerar, apague antes os arquivos
# desta pasta (exceto este script) e reconstrua as imagens da etapa 5 (login e relatorios),
# publicando uma versão nova.
#
# Uso (POSIX sh, requer openssl e node): sh gerar.sh
set -eu

cd "$(dirname "$0")"
gerar() {
  nome=$1
  kid=$2
  for f in "$nome.pem" "$nome.pem.kid" "jwks-$nome.json"; do
    if [ -e "$f" ]; then
      echo "recusado: $f já existe; apague os arquivos das chaves antes de regerar" >&2
      exit 1
    fi
  done
  openssl genpkey -algorithm RSA -pkeyopt rsa_keygen_bits:2048 -out "$nome.pem"
  printf '%s\n' "$kid" > "$nome.pem.kid"
  node -e '
    const { createPublicKey } = require("node:crypto");
    const { readFileSync, writeFileSync } = require("node:fs");
    const [nome, kid] = process.argv.slice(1);
    const jwk = createPublicKey(readFileSync(nome + ".pem")).export({ format: "jwk" });
    const chave = { kty: jwk.kty, n: jwk.n, e: jwk.e, kid, alg: "RS256", use: "sig" };
    writeFileSync("jwks-" + nome + ".json", JSON.stringify({ keys: [chave] }, null, 2) + "\n");
  ' "$nome" "$kid"
  if [ "$nome" = antiga ]; then rm -f "$nome.pem"; fi
}

gerar antiga 2026-05
gerar nova 2026-11
echo "Chaves geradas em $(pwd)"
