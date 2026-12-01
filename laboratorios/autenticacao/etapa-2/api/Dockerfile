# Etapa 2: o cookie de sessão sai com Path=/auth, então o navegador (ou o curl) só o reenvia
# para caminhos sob /auth e a chamada seguinte a /api/perfil chega sem credencial.
# Ajuste que conserta sem mexer na imagem: COOKIE_ATRIBUTOS com outro Path, mantendo os demais
# atributos de segurança (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=completo \
    PORT=8080 \
    LOG_LEVEL=info \
    COOKIE_ATRIBUTOS="Path=/auth; HttpOnly; Secure; SameSite=Lax"

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
