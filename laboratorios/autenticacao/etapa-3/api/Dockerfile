# Etapa 3: nenhuma das duas réplicas recebe JWT_SEGREDO, então cada instância gera um segredo
# aleatório ao iniciar. Um token assinado por uma réplica só é aceito por ela mesma.
# Ajuste que conserta sem mexer na imagem: o mesmo JWT_SEGREDO forte nas duas réplicas
# (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=completo \
    PORT=8080 \
    LOG_LEVEL=info

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
