# Etapa 3: CoreDNS com a zona interno.lab embutida. O defeito: o registro A de api.interno.lab
# aponta para o IP do serviço legado (172.28.0.30) em vez do da api (172.28.0.20).
# Correção sem mexer na imagem: montar uma zona corrigida em /etc/coredns/interno.lab.db
# (ver ../correcao-referencia.yaml). A imagem do CoreDNS é scratch: não tem shell.
FROM coredns/coredns:1.12.4
LABEL org.opencontainers.image.source="https://github.com/ricardoalves-dev/dev-hub"

COPY etapa-3/dns/Corefile /etc/coredns/Corefile
COPY etapa-3/dns/interno.lab.db /etc/coredns/interno.lab.db

EXPOSE 53/udp 53/tcp
ENTRYPOINT ["/coredns"]
CMD ["-conf", "/etc/coredns/Corefile"]
