#!/usr/bin/env bash
# Radar Lotérico no seu computador (Linux, ou Mac com processador Intel), com o Docker instalado.
#   ./radar.sh               sobe tudo e abre o painel (na 1ª vez cria o .env com a senha do banco)
#   ./radar.sh link          abre o último link de acesso (cadastro e "receber link" sem e-mail configurado)
#   ./radar.sh sessao        uma PESSOA prepara a sessão da CAIXA num navegador que abre aqui (dados reais)
#   ./radar.sh atualizar     backup, baixa a versão nova e sobe de novo
#   ./radar.sh backup        backup na hora, na pasta backups
#   ./radar.sh restaurar ARQ volta um backup da pasta backups (substitui os dados atuais)
#   ./radar.sh parar         para tudo (os dados ficam guardados)
#   ./radar.sh estado        mostra como estão os serviços
# Passo a passo: LEIAME.md. RADAR_SEM_NAVEGADOR=1 não abre o navegador (servidor sem tela, testes).
set -euo pipefail
cd "$(dirname "$0")"

falha() { echo -e "\n$*" >&2; exit 1; }
valor_env() { [ -f .env ] && sed -n "s/^$1=//p" .env | tail -1 | tr -d '\r' || true; }
definir_env() { # definir_env CHAVE VALOR: troca a linha (ou acrescenta), sem depender do sed do Mac
  local tmp; tmp=$(mktemp)
  awk -v k="$1" -v v="$2" 'BEGIN{f=0} $0 ~ "^"k"=" {print k"="v; f=1; next} {print} END{if(!f) print k"="v}' .env > "$tmp"
  cat "$tmp" > .env && rm -f "$tmp"
}
abrir() {
  [ -n "${RADAR_SEM_NAVEGADOR:-}" ] && return 0
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$1" >/dev/null 2>&1 || true
  elif command -v open >/dev/null 2>&1; then open "$1" || true
  fi
}
porta() { local p; p=$(valor_env RADAR_PORTA); echo "${p:-3000}"; }
dc() { docker compose "$@"; }

verificar_docker() {
  command -v docker >/dev/null 2>&1 || falha "Docker não encontrado. Instale o Docker (docs.docker.com/get-docker) e rode de novo."
  docker info >/dev/null 2>&1 || falha "O Docker não está rodando. Abra o Docker Desktop (Mac) ou rode: sudo systemctl start docker"
}

criar_env() {
  [ -f .env ] && return 0
  cp .env.exemplo .env
  chmod 600 .env
  definir_env POSTGRES_PASSWORD "$(od -An -tx1 -N18 /dev/urandom | tr -d ' \n')"
  echo "Arquivo .env criado (senha do banco gerada; ela fica só neste computador)."
}

esperar_painel() {
  local url="http://127.0.0.1:$(porta)/entrar"
  echo -n "Esperando o painel responder"
  for _ in $(seq 1 72); do
    if curl -sf -o /dev/null "$url"; then echo " ok"; return 0; fi
    echo -n "."; sleep 5
  done
  echo; dc ps -a; falha "O painel não respondeu em 6 minutos. Veja o motivo com: docker compose logs web migrate"
}

iniciar() {
  verificar_docker
  mkdir -p backups
  criar_env
  echo "Subindo o Radar (na 1ª vez baixa as imagens: alguns minutos)..."
  dc up -d
  esperar_painel
  local url="http://localhost:$(porta)"
  echo
  echo "Radar no ar: $url"
  echo "1ª vez? Crie o seu acesso em $url/cadastro e depois rode: ./radar.sh link"
  abrir "$url/"
}

link() {
  verificar_docker
  local l
  l=$(dc logs --no-color web 2>/dev/null | grep -oE 'https?://[^ ]*/api/auth/link[^ ]*' | tail -1 || true)
  [ -n "$l" ] || falha "Nenhum link no log ainda. Faça o cadastro em http://localhost:$(porta)/cadastro (ou peça \"receber link\" em /entrar) e rode de novo."
  echo "Último link de acesso (vale 15 minutos e uma vez só):"
  echo "$l"
  abrir "$l"
}

sessao() {
  verificar_docker
  criar_env
  cat <<'TXT'

Preparar a sessão da CAIXA (dados reais)
- Um navegador vai abrir numa aba (http://localhost:6080). É lá que VOCÊ responde a pergunta de idade e,
  se for usar a lista completa, faz o login com a conta DEDICADA ao Radar (nunca a conta pessoal de alguém).
- Depois abra a área de bolões, confira que a lista aparece e volte a ESTA janela para teclar Enter.
- O Radar nunca responde a pergunta de idade nem faz login sozinho.
TXT
  local senha url
  senha=$(od -An -tx1 -N4 /dev/urandom | tr -d ' \n')
  url="http://localhost:6080/vnc.html?autoconnect=1&resize=scale&password=${senha}"
  ( for _ in $(seq 1 120); do
      if curl -sf -o /dev/null http://127.0.0.1:6080/vnc.html; then abrir "$url"; break; fi
      sleep 2
    done ) &
  echo "Se a aba não abrir sozinha, abra: $url"
  # o script vai em base64 numa variável (sem aspas na linha de comando) e roda com o terminal ligado ao Enter
  dc run --rm --no-deps -p 127.0.0.1:6080:6080 --user root -e SENHA_VNC="$senha" \
    -e SCRIPT_B64="$(base64 < sessao-navegador.sh | tr -d '\n')" worker \
    bash -c 'printf %s $SCRIPT_B64 | base64 -d > /tmp/sessao.sh && bash /tmp/sessao.sh'
  echo
  local r codigos
  read -r -p "Você fez login com uma conta DEDICADA ao Radar (não a conta pessoal de ninguém)? [s/N] " r
  if [[ "$r" =~ ^[sS] ]]; then
    definir_env FONTE caixa-navegador
    definir_env CAIXA_CONTA_DEDICADA true
    echo "Ok: lista completa da vitrine (FONTE=caixa-navegador)."
  else
    echo "Sem login a CAIXA só mostra o link público de cada lotérica."
    read -r -p "Códigos das lotéricas para acompanhar (a sua e as vizinhas, separados por vírgula; vazio = cancelar): " codigos
    codigos=$(echo "$codigos" | tr -cd '0-9,')
    [ -n "$codigos" ] || { echo "Nada mudou: o Radar continua com os dados simulados."; return 0; }
    definir_env FONTE caixa-links
    definir_env CAIXA_CONTA_DEDICADA false
    definir_env CAIXA_LOTERICAS "$codigos"
    echo "Ok: links públicos das lotéricas $codigos (FONTE=caixa-links)."
  fi
  echo "Subindo de novo (os dados simulados são apagados sozinhos)..."
  dc up -d
  echo "Pronto. Acompanhe a coleta em http://localhost:$(porta)/status"
}

backup() {
  verificar_docker
  dc exec -T backup sh -c 'arq=/backups/radar-$(date -u +%Y%m%d-%H%M%S).dump; pg_dump -Fc -f "$arq" && echo "backup gravado: backups/$(basename "$arq") ($(du -h "$arq" | cut -f1))"'
}

restaurar() {
  verificar_docker
  local arq="${1:-}"
  [ -n "$arq" ] || falha "Informe o arquivo: ./radar.sh restaurar backups/radar-AAAAMMDD-HHMMSS.dump"
  arq=$(basename "$arq")
  [ -f "backups/$arq" ] || falha "Não achei backups/$arq (o arquivo precisa estar na pasta backups)."
  local ok
  read -r -p "Isso SUBSTITUI os dados atuais pelos de $arq. Digite RESTAURAR para continuar: " ok
  [ "$ok" = "RESTAURAR" ] || { echo "cancelado"; return 1; }
  dc stop web worker
  # recria o banco vazio (o --clean do pg_restore não lida com as partições de snapshots_bolao)
  dc exec -T postgres psql -U radar -d postgres -v ON_ERROR_STOP=1 \
    -c "drop database if exists radar with (force)" -c "create database radar owner radar"
  dc exec -T backup pg_restore -d radar --no-owner --exit-on-error "/backups/$arq"
  dc up -d
  echo "Restaurado de $arq"
}

atualizar() {
  verificar_docker
  criar_env
  echo "Backup antes de atualizar..."
  backup || echo "(sem backup agora: o Radar ainda não estava no ar)"
  dc pull
  dc up -d
  docker image prune -f >/dev/null 2>&1 || true
  esperar_painel
  echo "Atualizado."
}

case "${1:-iniciar}" in
  iniciar) iniciar ;;
  link) link ;;
  sessao) sessao ;;
  atualizar) atualizar ;;
  backup) backup ;;
  restaurar) restaurar "${2:-}" ;;
  parar) verificar_docker; dc stop; echo "Parado. Para voltar: ./radar.sh" ;;
  estado) verificar_docker; dc ps -a ;;
  *) sed -n '2,11p' "$0"; exit 1 ;;
esac
