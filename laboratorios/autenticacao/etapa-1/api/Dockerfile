# Etapa 1: os tokens emitidos pela api valem só 20 segundos (JWT_VALIDADE=20).
# O login funciona, mas o token expira antes de o usuário fazer qualquer coisa.
# Ajuste que conserta sem mexer na imagem: JWT_VALIDADE maior (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=completo \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_VALIDADE=20

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
