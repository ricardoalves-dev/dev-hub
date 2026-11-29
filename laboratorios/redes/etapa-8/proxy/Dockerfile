# Etapa 8: nginx em HTTP simples na porta 80, repassando para a api.
# O defeito: a config aponta o upstream para api:3000, mas a api escuta em 8080; o nginx
# responde 502 Bad Gateway. Mudar a porta da api conserta o sintoma, mas quebra quem chama a
# api direto em 8080; o certo é corrigir o proxy.
# Correção sem mexer na imagem: montar uma config com `proxy_pass http://api:8080;` em
# /etc/nginx/conf.d/default.conf (ver ../correcao-referencia.yaml).
FROM nginx:1.28.0-alpine
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

COPY etapa-8/proxy/default.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
