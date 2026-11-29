# Etapa 2: a api escuta na porta 3000 (PORT=3000), mas o compose publica e os clientes usam 8080.
# O contêiner fica "Up" e a API responde, só que em outra porta.
# Ajuste que conserta sem mexer na imagem: PORT=8080 (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

# iptables em todas as apis do laboratório (o entrypoint comum aplica /etc/lab/firewall.rules
# quando existir), para a presença dele não servir de pista em nenhuma etapa.
RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/

ENV HOST=0.0.0.0 \
    PORT=3000\
    LOG_LEVEL=info

EXPOSE 3000
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
