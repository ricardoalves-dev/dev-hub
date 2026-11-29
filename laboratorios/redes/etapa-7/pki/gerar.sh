#!/bin/sh
# Regera a PKI da etapa 7: a CA do laboratório e os certificados de api.interno.lab e
# legado.interno.lab, com os mesmos nomes (subject/SAN) e a mesma validade (3650 dias).
#
# Quando rodar: só se os certificados versionados (*.crt, *.key) expirarem ou se perderem.
# Depois de rodar, reconstrua as imagens da etapa 7 (proxy e ferramentas) e publique uma versão nova.
#
# A chave da CA é descartada ao final (fica só num diretório temporário apagado): a CA existe
# apenas para assinar estes dois certificados. Para emitir outro, gere a CA de novo.
#
# Uso (POSIX sh, requer openssl): sh gerar.sh
set -eu

cd "$(dirname "$0")"
dias=3650
tmp=.tmp-gerar
rm -rf "$tmp"
mkdir "$tmp"
trap 'rm -rf "$tmp"' EXIT

# CA do laboratório
openssl req -x509 -nodes -newkey rsa:2048 -days "$dias" \
  -keyout "$tmp/ca.key" -out ca.crt \
  -subj "/CN=Lab Interno CA" \
  -addext "keyUsage=critical,keyCertSign,cRLSign"

# Certificado de folha: emitir <arquivo> <nome DNS>
emitir() {
  openssl req -new -nodes -newkey rsa:2048 \
    -keyout "$1.key" -out "$tmp/$1.csr" -subj "/CN=$2"
  printf 'basicConstraints=CA:FALSE\nkeyUsage=digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:%s\n' "$2" > "$tmp/$1.ext"
  openssl x509 -req -in "$tmp/$1.csr" -CA ca.crt -CAkey "$tmp/ca.key" -CAcreateserial \
    -CAserial "$tmp/ca.srl" -days "$dias" -sha256 -extfile "$tmp/$1.ext" -out "$1.crt"
}

emitir api api.interno.lab
emitir legado legado.interno.lab

echo "PKI regerada em $(pwd): ca.crt, api.crt/.key, legado.crt/.key"
