# Etapa 5 (login): assina os tokens com a chave nova (kid 2026-11) e publica o JWKS.
# A chave privada e so deste laboratorio (chaves/gerar.sh) e nao protege nada real.
# Ajuste que conserta sem mexer na imagem: ver ../correcao-referencia.yaml.
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./
COPY etapa-5/chaves/nova.pem /etc/lab/chave.pem
COPY etapa-5/chaves/nova.pem.kid /etc/lab/chave.pem.kid

ENV MODO=emissor \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_CHAVE_PRIVADA=/etc/lab/chave.pem

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
