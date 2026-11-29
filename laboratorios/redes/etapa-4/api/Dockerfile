# Etapa 4: /etc/lab/firewall.rules traz um DROP para a porta 8080; o entrypoint comum o aplica ao subir.
# Os pacotes que chegam na 8080 são descartados em silêncio: o cliente fica esperando até dar timeout.
# Ajuste que conserta sem mexer na imagem: montar outro firewall.rules (ver ../correcao-referencia.yaml).
FROM node:24.22.2-alpine3.24
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

# iptables em todas as apis do laboratório (o entrypoint comum aplica /etc/lab/firewall.rules
# quando existir), para a presença dele não servir de pista em nenhuma etapa.
RUN apk add --no-cache iptables

WORKDIR /app
COPY comum/servidor.js comum/entrypoint.sh /app/
COPY etapa-4/api/firewall.rules /etc/lab/firewall.rules

ENV HOST=0.0.0.0 \
    PORT=8080 \
    LOG_LEVEL=info

EXPOSE 8080
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
