# Kit de ferramentas do laboratório de Autenticação: netshoot (curl, dig, tcpdump, openssl...)
# com Node 24 e a lista /lab/senhas-comuns.txt. O Dockerfile do serviço `ferramentas` de cada
# etapa repete este conteúdo (contexto de build: laboratorios/autenticacao), para o kit ser o
# mesmo em todas as etapas. Etapas que precisarem acrescentam só COPY etapa-N/pki/ca.crt /lab/ca.crt.
FROM node:24.22.2-alpine3.24 AS node

FROM nicolaka/netshoot:v0.16
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

# O netshoot v0.16 é Alpine 3.24, como a imagem do Node: libstdc++ e libgcc já estão nele.
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY comum/ferramentas/senhas-comuns.txt /lab/senhas-comuns.txt

RUN node --version

# Única diferença em relação ao Dockerfile.base: a CA do laboratório em /lab/ca.crt (fora do
# repositório de certificados confiáveis do sistema: use --cacert /lab/ca.crt).
COPY etapa-2/pki/ca.crt /lab/ca.crt
