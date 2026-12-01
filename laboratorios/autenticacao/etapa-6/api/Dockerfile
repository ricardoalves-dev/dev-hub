# Etapa 6: o segredo é forte e fixo, mas a imagem aceita tokens vencidos há até dez anos
# (JWT_TOLERANCIA=315360000). Um token de ex-funcionário, vencido há meses, continua valendo.
# O segredo é o mesmo de gerar-token.mjs, que produziu o token colado no CHAMADO.
# Ajuste que conserta sem mexer na imagem: JWT_TOLERANCIA pequena (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=completo \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_SEGREDO=7630f989b0c07462a6a0cf58f5fc32f76e2964773ca601f50e64ef595ea438dd \
    JWT_TOLERANCIA=315360000

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
