# Serviço antigo da etapa 3: o mesmo servidor comum, mas escutando na porta 3000, não na 8080.
# Quem for parar nele pela 8080 recebe conexão recusada.
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/

ENV HOST=0.0.0.0 \
    PORT=3000 \
    LOG_LEVEL=info

EXPOSE 3000
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
