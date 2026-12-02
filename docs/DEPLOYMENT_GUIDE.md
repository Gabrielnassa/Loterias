# Guia de implantação

Dois caminhos, com as mesmas imagens Docker publicadas no GitHub (`ghcr.io/gabrielnassa/radar-web`,
`radar-worker`, `radar-migrate`, refeitas a cada push e testadas no CI). Os dois precisam rodar **no Brasil**: a
CAIXA recusa acesso de fora do país.

| | Servidor (VPS) | Computador da lotérica (uso próprio) |
| --- | --- | --- |
| Para quem | Várias lotéricas, site público, acesso de qualquer lugar | Só as suas lojas, sem pagar hospedagem |
| Kit | [`deploy/hostinger-vps/LEIAME.md`](../deploy/hostinger-vps/LEIAME.md) | [`deploy/computador/LEIAME.md`](../deploy/computador/LEIAME.md) (`radar-no-computador.zip` na release "pacotes") |
| Instalação | `instalar.sh` num Ubuntu 24.04 (SSH) ou Docker Manager da Hostinger (sem SSH, variáveis em `VARIAVEIS.md`) | Docker Desktop + dois cliques no `Radar.bat` |
| HTTPS | Caddy com Let's Encrypt (domínio e domínios próprios dos sites) | Não precisa; no celular, Tailscale |
| Backup | Serviço `backup` (pg_dump diário, 14 dias) + `backup.sh`/`restaurar.sh` | Pasta `backups` (diário ao meio-dia) + menu do `Radar.bat` |
| Testado | Ubuntu 24.04 limpo (22/11/2026) e a cada push no CI (job `teste`) | Docker real aqui e a cada push no CI (job `teste-computador`, com o e2e) |

## Ordem para colocar no ar

1. Escolher o caminho e instalar com dados de demonstração (`FONTE=simulada`, `SEED_DEMO=true`).
2. Criar a conta do responsável em `/cadastro` (sem SMTP, o link sai no log: `docker compose logs web` ou a opção 2
   do `Radar.bat`).
3. Opcional no servidor: e-mail (SMTP), `RADAR_ADMINS` (aprovação de lotéricas e mural), Asaas sandbox. Checklist
   completo em [`producao.md`](producao.md).
4. Dados reais: **só depois** de ler os termos de uso do portal ([`collector/FEASIBILITY.md`](collector/FEASIBILITY.md)).
   Uma pessoa prepara a sessão da conta dedicada e o coletor passa para `FONTE=caixa-navegador`; os dados fictícios
   são apagados sozinhos. Operação do dia a dia: [`collector/OPERATIONS.md`](collector/OPERATIONS.md).
5. Conferir `/status` (leituras e buracos) e, na 1ª abertura real, gravar com `pnpm observar-abertura`.

## Atualizar e voltar atrás

- Servidor: `atualizar.sh` (backup, baixa a versão nova, sobe). Versão fixa: `RADAR_VERSAO=<sha>` no `.env`.
- Computador: opção 4 do `Radar.bat` (ou `./radar.sh atualizar`).
- Migrações rodam sozinhas no container `migrate` antes de web e worker; são só para a frente. Para voltar uma
  versão com migração nova, restaure o backup feito antes de atualizar.

## Variáveis principais

`FONTE`, `SEED_DEMO`, `CAIXA_CONTA_DEDICADA`, `CAIXA_SESSAO_JSON`, `CAIXA_MODALIDADES`, `CAIXA_ESCOPOS`,
`RADAR_AUTH`, `RADAR_ADMINS`, `RADAR_PLANOS`, `RADAR_LIMITES_ZERAR`, `RADAR_EMAIL`/`SMTP_URL`, `ASAAS_*` (só sandbox),
`VAPID_*` (geradas pelo `migrate` se vazias). Lista completa com padrão e exemplo: `deploy/hostinger-vps/VARIAVEIS.md`.
Segredos só no `.env` do servidor ou do computador, nunca no git.
