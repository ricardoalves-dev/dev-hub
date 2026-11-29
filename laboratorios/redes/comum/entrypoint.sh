#!/bin/sh
# Entrypoint do servidor comum dos cenários.
#
# Se /etc/lab/firewall.rules existir e não estiver vazio, aplica as regras com
# iptables-restore antes de iniciar o servidor. Para isso o serviço precisa de
# `cap_add: [NET_ADMIN]` no compose; sem essa permissão o iptables-restore falha
# e o contêiner não sobe.
set -e

REGRAS=/etc/lab/firewall.rules

if [ -s "$REGRAS" ]; then
  echo "aplicando regras de firewall de $REGRAS"
  iptables-restore < "$REGRAS"
fi

exec node /app/servidor.js
