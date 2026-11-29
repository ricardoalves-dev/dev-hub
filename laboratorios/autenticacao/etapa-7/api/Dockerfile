# Etapa 7: o segredo é forte e fixo, mas a imagem aceita, além de HS256, tokens sem assinatura
# (JWT_ALGORITMOS=HS256,none). Qualquer um monta um token de admin sem conhecer o segredo.
# Ajuste que conserta sem mexer na imagem: JWT_ALGORITMOS só com HS256 (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=completo \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_SEGREDO=e1b94c07d3a85f26907bc4d1fa3e68527c0d9b41a6f8e35d72c109b4ae6f3d85 \
    JWT_ALGORITMOS=HS256,none

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
