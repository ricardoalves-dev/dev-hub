# Etapa 8: o segredo é fixo, mas é uma palavra comum, igual às da lista de senhas do kit.
# Ajuste que conserta sem mexer na imagem: JWT_SEGREDO forte, com bytes aleatórios (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=completo \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_SEGREDO=praia12

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
