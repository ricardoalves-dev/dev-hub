# Etapa 3: a api é a mesma da etapa 2 já corrigida (HOST=0.0.0.0, PORT=8080). O defeito está na
# zona do CoreDNS (imagem dns), que aponta api.interno.lab para o serviço legado.
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/

ENV HOST=0.0.0.0 \
    PORT=8080 \
    LOG_LEVEL=info

EXPOSE 8080
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
