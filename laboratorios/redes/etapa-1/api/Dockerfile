# Etapa 1: a api escuta só na interface de loopback do contêiner (HOST=127.0.0.1).
# O processo sobe, o contêiner fica "Up", mas nada de fora do contêiner alcança a porta.
# Ajuste que conserta sem mexer na imagem: HOST=0.0.0.0 (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

# iptables em todas as apis do laboratório (o entrypoint comum aplica /etc/lab/firewall.rules
# quando existir), para a presença dele não servir de pista em nenhuma etapa.
RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/

ENV HOST=127.0.0.1 \
    PORT=8080 \
    LOG_LEVEL=info

EXPOSE 8080
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
