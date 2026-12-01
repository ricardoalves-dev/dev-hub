# Etapa 2: nginx que termina TLS para app.interno.lab (e localhost, para o navegador do aluno)
# com certificado emitido pela CA do laboratório (laboratorios/autenticacao/etapa-2/pki, gerado
# uma vez e versionado; a mesma CA vai no ferramentas). /auth e /api seguem para a api.
FROM nginx:1.28.0-alpine
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

COPY etapa-2/pki/app.crt /etc/nginx/certs/app.crt
COPY etapa-2/pki/app.key /etc/nginx/certs/app.key
COPY etapa-2/proxy/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 443
