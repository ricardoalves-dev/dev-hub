# Etapa 4 (relatorios): exige iss com barra final, que o login nao emite.
# Ajuste que conserta sem mexer na imagem: ver ../correcao-referencia.yaml.
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

WORKDIR /app
COPY comum/package.json comum/package-lock.json ./
RUN npm ci --omit=dev
COPY comum/servidor.js ./

ENV MODO=validador \
    PORT=8080 \
    LOG_LEVEL=info \
    JWT_SEGREDO=pT7nVq2LxZ9wMd4RcK8yHb1sGfJ6uAeN3iOtXzW5BvQmC0hSlDaPjYgEoU2rF9kT \
    JWT_EMISSOR=https://auth.interno.lab/

EXPOSE 8080
CMD ["node", "/app/servidor.js"]
