# Etapa 5: nginx que termina TLS (certificado autoassinado gerado no build) e repassa para a api.
# O defeito: a config não envia X-Forwarded-Proto; a api (MODO=forcar-https) então redireciona
# toda requisição para https://, em laço. TLS em si não é o tema desta etapa.
# Correção sem mexer na imagem: montar uma config com `proxy_set_header X-Forwarded-Proto $scheme;`
# em /etc/nginx/conf.d/default.conf (ver ../correcao-referencia.yaml).
FROM nginx:1.28.0-alpine
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

RUN apk add --no-cache openssl \
 && mkdir -p /etc/nginx/certs \
 && openssl req -x509 -nodes -newkey rsa:2048 -days 3650 \
      -keyout /etc/nginx/certs/proxy.key -out /etc/nginx/certs/proxy.crt \
      -subj "/CN=proxy" -addext "subjectAltName=DNS:proxy" \
 && apk del openssl

COPY etapa-5/proxy/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80 443
