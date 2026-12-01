#!/usr/bin/env bash
# Roda DENTRO do container do coletor (o radar.bat / radar.sh manda este arquivo): abre um Chromium numa tela
# virtual e mostra essa tela no navegador do seu computador (noVNC em http://localhost:6080, só neste
# computador). Uma PESSOA responde a pergunta de idade e faz o login da conta dedicada; o robô nunca faz isso.
set -e
echo "Preparando o navegador (1 a 2 minutos)..."
apt-get update -qq >/dev/null
DEBIAN_FRONTEND=noninteractive apt-get install -y -qq x11vnc fluxbox novnc python3-websockify >/dev/null 2>&1
Xvfb :99 -screen 0 1366x900x24 >/dev/null 2>&1 &
export DISPLAY=:99
sleep 1
fluxbox >/dev/null 2>&1 &
x11vnc -display :99 -forever -shared -quiet -localhost -passwd "$SENHA_VNC" -rfbport 5900 >/dev/null 2>&1 &
websockify --web /usr/share/novnc 6080 127.0.0.1:5900 >/dev/null 2>&1 &
chown pwuser /sessao
su pwuser -c "cd /app && DISPLAY=:99 PLAYWRIGHT_BROWSERS_PATH=/ms-playwright pnpm --silent --filter @radar/worker caixa:preparar-sessao /sessao/estado.json"
chmod 600 /sessao/estado.json
