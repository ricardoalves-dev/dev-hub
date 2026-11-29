# Etapa 3: nginx que distribui as chamadas entre api-1 e api-2 em rodízio (round-robin simples).
FROM nginx:1.28.0-alpine
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

COPY etapa-3/proxy/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
