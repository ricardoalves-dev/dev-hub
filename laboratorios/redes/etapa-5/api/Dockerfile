# Etapa 5: MODO=forcar-https faz o servidor comum responder 301 para https:// quando o cabeçalho
# X-Forwarded-Proto não chega como "https". O proxy da etapa não envia esse cabeçalho, então o
# redirecionamento volta sempre para a mesma URL (laço).
# Ajuste que conserta sem mexer na imagem: montar uma config do nginx que envie o cabeçalho
# (ver ../correcao-referencia.yaml).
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
    MODO=forcar-https

EXPOSE 8080
ENTRYPOINT ["sh", "/app/entrypoint.sh"]
