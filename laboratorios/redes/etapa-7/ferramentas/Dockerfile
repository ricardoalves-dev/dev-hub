# Etapa 7: netshoot com a CA interna do laboratório em /lab/ca.crt (fora do repositório de
# certificados confiáveis do sistema: quem quiser confiar nela precisa apontá-la, ex. --cacert).
FROM nicolaka/netshoot:v0.16
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

COPY etapa-7/pki/ca.crt /lab/ca.crt
