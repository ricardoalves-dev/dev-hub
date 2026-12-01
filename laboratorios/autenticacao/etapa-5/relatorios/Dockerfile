# Etapa 5 (relatorios): confere as assinaturas com um JWKS em arquivo, que so tem a chave antiga.
# Ajuste que conserta sem mexer na imagem: ver ../correcao-referencia.yaml.
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./
COPY etapa-5/chaves/jwks-antiga.json /etc/lab/jwks.json

ENV MODO=validador \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_ALGORITMOS=RS256 \
    JWT_CHAVES=/etc/lab/jwks.json

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
