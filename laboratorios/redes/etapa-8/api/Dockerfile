# Etapa 8: a api é a comum (escuta em 8080, como em todo o laboratório). O defeito desta etapa
# está no proxy; a api só precisa existir e estar saudável.
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

# iptables em todas as apis do laboratório (o entrypoint comum aplica /etc/lab/firewall.rules
# quando existir), para a presença dele não servir de pista em nenhuma etapa.
RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/

ENV HOST=0.0.0.0 \
    PORT=8080 \
    LOG_LEVEL=info

EXPOSE 8080
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
