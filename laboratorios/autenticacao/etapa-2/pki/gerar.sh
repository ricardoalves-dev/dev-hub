#!/bin/sh
# Gera a PKI da etapa 2: a CA do laboratório e o certificado do proxy, válido para
# app.interno.lab e localhost (para o navegador do aluno acessar https://localhost:9090).
#
# As chaves ficam versionadas de propósito: são só deste laboratório e não protegem nada real.
# Este script RECUSA sobrescrever arquivos existentes. Para regerar, apague antes os arquivos
# (ca.crt, app.crt, app.key) e reconstrua as imagens da etapa 2 (proxy e ferramentas), publicando
# uma versão nova.
#
# A chave da CA é descartada ao final (fica só num diretório temporário apagado).
#
# Uso (POSIX sh, requer openssl): sh gerar.sh
# No Git Bash do Windows: MSYS_NO_PATHCONV=1 sh gerar.sh
set -eu

cd "$(dirname "$0")"
for f in ca.crt app.crt app.key; do
  if [ -e "$f" ]; then
    echo "recusado: $f já existe; apague os arquivos da PKI antes de regerar" >&2
    exit 1
  fi
done

dias=3650
tmp=.tmp-gerar
rm -rf "$tmp"
mkdir "$tmp"
trap 'rm -rf "$tmp"' EXIT

openssl req -x509 -nodes -newkey rsa:2048 -days "$dias" \
  -keyout "$tmp/ca.key" -out ca.crt \
  -subj "/CN=Lab Interno CA" \
  -addext "keyUsage=critical,keyCertSign,cRLSign"

openssl req -new -nodes -newkey rsa:2048 \
  -keyout app.key -out "$tmp/app.csr" -subj "/CN=app.interno.lab"
printf 'basicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:app.interno.lab,DNS:localhost\n' > "$tmp/app.ext"
openssl x509 -req -in "$tmp/app.csr" -CA ca.crt -CAkey "$tmp/ca.key" -CAcreateserial \
  -CAserial "$tmp/ca.srl" -days "$dias" -sha256 -extfile "$tmp/app.ext" -out app.crt

echo "PKI gerada em $(pwd): ca.crt, app.crt, app.key"
