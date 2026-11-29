# Etapa 6: CORS_ORIGENS traz só a origem http://localhost:3000. O front desta etapa é servido em
# http://localhost:8081, então o navegador bloqueia a resposta (o curl, que não aplica CORS, funciona).
# Ajuste que conserta sem mexer na imagem: definir CORS_ORIGENS (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

# iptables em todas as apis do laboratório (o entrypoint comum aplica /etc/lab/firewall.rules
# quando existir), para a presença dele não servir de pista em nenhuma etapa.
RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/

ENV HOST=0.0.0.0 \
    PORT=8080 \
    LOG_LEVEL=info \
    CORS_ORIGENS=http://localhost:3000

EXPOSE 8080
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
