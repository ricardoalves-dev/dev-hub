# Etapa 7: nginx que termina TLS para api.interno.lab com certificados emitidos pela CA do laboratório
# (laboratorios/redes/etapa-7/pki, gerados uma vez e versionados; a mesma CA vai no ferramentas).
# O defeito: a config usa o certificado emitido para legado.interno.lab; o de api.interno.lab
# também está em /etc/nginx/certs. Correção sem mexer na imagem: montar uma config que aponte
# para api.interno.lab.crt/.key (ver ../correcao-referencia.yaml).
FROM nginx:1.28.0-alpine
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

COPY etapa-7/pki/legado.crt /etc/nginx/certs/legado.interno.lab.crt
COPY etapa-7/pki/legado.key /etc/nginx/certs/legado.interno.lab.key
COPY etapa-7/pki/api.crt    /etc/nginx/certs/api.interno.lab.crt
COPY etapa-7/pki/api.key    /etc/nginx/certs/api.interno.lab.key
COPY etapa-7/proxy/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 443
