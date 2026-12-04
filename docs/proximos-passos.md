# Próximos passos (ponto de retomada)

Arquivo de passagem de bastão: se a sessão for interrompida (limite de uso), a próxima retoma daqui.

## Estado em 21/11/2026 (sessão 2)

Feito e com testes:
- Contrato bruto da CAIXA + `normalizarBolao` + fixtures (`packages/core/fonte/adaptadores/caixa-bruto.ts`, `fonte/fixtures/caixa/`).
- Fila observada (`index`) + calculada; migração `0002_fila_observada.sql`.
- Adaptador `caixa-navegador` (Playwright) em `apps/worker/src/fontes/caixa-navegador.ts`, portal falso em `apps/worker/test/portal-falso.ts`,
  sessão preparada por pessoa (`pnpm --filter @radar/worker caixa:preparar-sessao`). Teste ao vivo: para na pergunta de idade (correto).
- Job de fim de janela da abertura (grava `aberturas`/`abertura_participacoes`; recalcula no encerramento).
- Histórico simulado (800 lotéricas, 13 semanas) em `packages/core/simulacao/historico.ts`.
- `apps/web` (Next.js 15): telas 1 a 5, API, busca, CSV/Excel, SSE ao vivo. `next build` passa; testes em `apps/web/test/web.test.ts`.

Sessão 2 concluída (commit e push feitos). Itens que ficam para depois:

1. Decisão do dono do produto sobre a fonte real: conta DEDICADA da empresa, só links públicos das
   lotéricas monitoradas, ou não coletar a lista geral (ver `docs/fonte-caixa.md`).
2. Uma pessoa rodar `pnpm caixa:preparar-sessao` num computador com tela e testar
   `FONTE=caixa-navegador pnpm poc:fonte`; observar uma abertura real às 21:45 (ritmo, fila dinâmica, esgotados).
3. Estratégia de leitura na abertura com navegador (a meta de 5 s não cabe lendo todas as páginas).
4. Fonte Postgres para a web (ler `aberturas`/`abertura_participacoes`), watchlist e alertas (dependem de contas, Fase 6).
5. Testar as imagens Docker num ambiente com Docker (aqui não há daemon).

## Sessão 3 (21/11/2026, tarde) — respostas do Gabriel + etapas A a D

- [x] A. Respostas aplicadas: conta dedicada (sessão expirada para e avisa; volta sozinha quando a
      sessão é renovada) + modo `caixa-links`; break-even em cotas e % (`breakEvenGrupo`); 5 s até
      T0 + 30 min e leitura da borda da 1ª fila; balcão gera tarifa; estornado não conta na franquia
      (dúvida aberta); T0 por concurso (`regras_abertura`, `preverAbertura`, `ajustarT0`). Migração 0003.
- [x] B. Web lendo do Postgres (`lib/dados-postgres.ts`) + seed (`pnpm db:seed`); teste prova que dá o mesmo que a simulação.
- [x] C. `pnpm observar-abertura` (apps/worker/src/observador.ts): JSONL com cada página, cada leitura e um resumo.
- [x] D. Fase 3 (Minha lotérica) em `/minha`: Bolões MKP, Financeiro MKP, Conferência MKP (resultado oficial da
      CAIXA, migração 0004), Posição na abertura; CSV/Excel; estorno manual. Seed com jogos, balcão e resultados simulados.

Pendências conhecidas para depois: multi-loja e contas (Fase 6), watchlist e alertas, arte do premiado (Fase 5),
observar uma abertura real e calibrar a estratégia, testar as imagens Docker.

## Sessão 4 (21/11/2026, noite)

- [x] Código da lotérica em qualquer forma (`normalizarCodigoLoterica`) e várias lojas em
      `RADAR_MINHA_LOTERICA` (Coli Loterias = 2894, franquia R$ 8.000). Seletor de loja na `/minha`.
- [x] Conferência das 10 modalidades (`core/conferencia/premios.ts`), com resultado REAL da CAIXA de 9 delas em
      `packages/core/fonte/fixtures/resultados/` (Super Sete sintético: a API deu erro 500). Migração 0005 (marcações
      extras no jogo e no resultado). Corrigido: Dupla Sena real não diz o sorteio na faixa; JSON bruto com `\u0000`
      quebrava o jsonb ao gravar o resultado.
- Próximo sem depender do Gabriel: trocar a fixture do Super Sete por uma real quando a API voltar
  (`pnpm resultados -- --modalidade super-sete --concurso N`).

## Sessão 5 (21/11/2026, noite) — lote grande, nesta ordem

Retomar do primeiro item sem [x]. Commit e push a cada item.

- [x] 1. Conferência com as regras oficiais (páginas loterias.caixa.gov.br, 21/11/2026): teste de cada faixa de
      cada modalidade com o rateio real, tabelas oficiais de probabilidade (10 modalidades) e de quantidade de
      prêmios (Dia de Sorte, Loteca), regras do volante do Super Sete, limites de números; calendário oficial
      em `modalidades.ts` (Mega, Quina, Timemania e Dia de Sorte com domingo); `probabilidade.ts`.
- [x] 2. Fase 4 Mercado: `/mercado` (cartões ao vivo por modalidade, abas minuto a minuto, hora a hora, páginas e
      R$, filtro por UF, Retrato de data e hora), `/mercado/filas` (por fila, faixa de preço, maiores, novos por dia),
      `/estatisticas` (panorama), `/estatisticas/lotericas` (busca, Top 10, ficha completa), `/mega-da-virada`
      (contagem regressiva, filas, dia a dia). APIs com CSV/Excel. Simulação e Postgres (snapshots_bolao).
      Corrigido: gerador simulado travava com mais de ~330 lotéricas (nomes esgotados em São Paulo).
- [x] 3. Previsão de fechamento por concursos parecidos (`core/mercado/previsao.ts`): sobra de cotas, bolões e R$
      com faixa de 80%, pico, mínimo para zerar x ritmo atual, sobra por faixa de preço, os parecidos e o backtest
      dos últimos 16 ao lado (Monitoramento e `/api/mercado/previsao`). Testes com o histórico simulado.
- [x] 4. Sugestões (`/minha/sugestoes`, `core/sugestoes/otimizador.ts`): divisão da franquia de amanhã entre as
      loterias (procura da UF no mesmo dia da semana, concorrência, prêmio quando houver, lucro por R$) e otimizador
      de formato, cota e nº de cotas com lucro esperado, chance de prejuízo e P10/P90. No simulado quase tudo tem
      risco alto (vendem ~70%, perto do break-even de 67,7%): a tela avisa.
- [x] 5. Simulador de posição (`/minha/simulador`, `/api/minha/simulador`) pela curva de chegada das aberturas do
      mesmo dia da semana; Cronômetro (`/minha/cronometro`) com contagem regressiva, alerta às 21:43 (som e
      notificação), fila de bolões pré-montados no aparelho e placar ao vivo.
- [x] 6. Fase 5: site público `/{slug}` (SSR, título/descrição/OpenGraph/JSON-LD de loja local, sitemap e robots,
      filtros, jogos de cada bolão, chance do prêmio, carrinho que manda o pedido no WhatsApp, link da CAIXA, 3 temas,
      métricas anônimas em `site_eventos`), `/minha/site` (config + métricas) e `/minha/midias` com as 4 artes em PNG
      (Satori + resvg). Painel movido para o grupo `app/(painel)`. Migração 0006.
      Pendente para depois: domínio próprio por lotérica, QR code, pixel, upload de logo e foto do bilhete (OCR).
- [x] 7. `/calendario` (sorteios do mês pelo calendário oficial), `/simulador` (custo, cota com e sem tarifa, margem,
      lucro esperado, break-even, com e sem franquia, limites oficiais do bolão de 9 loterias) e `/loteca` (chance de
      cada jogo por odds sem margem ou modelo Elo + mando + forma; melhor marcação exata para as 38 combinações do
      volante). APIs `/api/calendario`, `/api/simulador`, `/api/loteca`.

Lote da sessão 5 concluído. Pendências conhecidas para depois:
- ~~Dados reais da vitrine (cidade de São Paulo)~~: chegaram na sessão 6 (resumo em `docs/observacoes/`).
- Super Sete: trocar a fixture sintética de resultado por uma real; limites de bolão da Lotomania (a página não publica).
- Site: domínio próprio, QR code, pixel, upload de logo; Mídias: foto do bilhete (OCR), vídeos, agendamento de posts.
- Notificações (Web Push), contas/equipe/planos (Fase 6), gestão da loja física.
- ~~A simulação vende ~70% em média~~: calibrada com a foto real na sessão 6.
- Pendentes com o Gabriel: sessão da conta dedicada, observar uma abertura real.

## Sessão 6 (21-22/11/2026) — demonstração, README, dados reais e Fase 6

Retomar do primeiro item sem [x]. Commit e push a cada item; manter a demonstração do GitHub Pages atualizada
(cada tela nova do painel ganha uma rota em `apps/demo/demo/rotas.ts` + `apps/demo/app/...` + o menu da demo).

- [x] 1. Demonstração estática (`apps/demo`, `.github/workflows/pages.yml`): https://gabrielnassa.github.io/Loterias/
      Depende do Gabriel: Settings › Pages › Source = "GitHub Actions" (depois, rodar o workflow "Pages" uma vez).
- [x] 2. README com o estado real, o link da demo e como rodar local.
- [x] 3. Dados reais da vitrine de SP (resumo em `docs/observacoes/2026-11-21-vitrine-sp.md`, amostra anonimizada
      em `fonte/fixtures/vitrine-sp-2026-11-21-amostra.json`): escopos cidade → estado → Brasil (`fonte/escopos.ts`,
      `CAIXA_ESCOPOS`), ordem dentro da fila como hipótese plugável (`regras/ordem-vitrine.ts`, `VITRINE_ORDEM`,
      `pnpm analisar-abertura`), simulação e Sugestões calibradas (`mercado/referencias.ts`, coluna "Real SP*"),
      listas Elite e Top (`raio-x/elite.ts`, `/elite`).
      Depende do Gabriel: gravar a abertura de hoje 21:45 (ou domingo 11:45) e rodar `pnpm analisar-abertura`.
- [x] 4. Fase 6, Contas: login (link mágico ou senha, scrypt), contas com várias lotéricas (franquia por loja), equipe
      com papéis (responsável, sócio, colaborador), permissão por tela e por loja, convites (e-mail ou link para copiar).
      `core/contas/permissoes.ts`, migração 0007, `apps/web/lib/contas/`, `middleware.ts` (Node), telas `/entrar`,
      `/cadastro`, `/convite/[token]`, `/conta`, `/equipe`, `/sem-permissao`. Na demo: Equipe e Conta gravam no localStorage.
      Depende do Gabriel: SMTP (RADAR_EMAIL=smtp, SMTP_URL) e como verificar a titularidade da lotérica.
- [x] 5. Monitoradas + alertas (entrou na abertura; resumo semanal segunda 08:00; vendas; encerramento; previsão de zerar
      mantida 45 min; resultados; prêmios). Regras puras em `core/notificacoes/alertas.ts`; pacote `@radar/avisos`
      (repositório, despacho, Web Push VAPID, gerador do worker a cada 20 s); migração 0008; PWA (manifest, `public/sw.js`,
      ícones); telas `/monitoradas` e `/notificacoes` (preferências por aparelho). Na demo: tudo no localStorage, push desligado.
      Depende do Gabriel: gerar as chaves VAPID (`pnpm --filter @radar/avisos vapid`) e testar o push num celular de verdade
      (aqui o navegador headless não tem serviço de push).
- [x] 6. Planos e cobrança via Asaas (só sandbox; URL de produção não existe no código e chave `$aact_prod_` é recusada):
      `core/planos/planos.ts` (telas e limites por plano, teste de 14 dias com tudo, tolerância de 5 dias, eventos),
      migração 0009, `lib/planos/asaas.ts` (sandbox + simulado), `lib/planos/cobranca.ts`, `/planos`, `/api/planos`,
      `/api/webhooks/asaas` (token `asaas-access-token`, idempotente), bloqueio no middleware (402 na API) e limites de
      lojas, pessoas e monitoradas. Na demo: cobrança simulada no navegador.
      Depende do Gabriel: preços dos planos; conta no sandbox do Asaas, ASAAS_API_KEY e ASAAS_WEBHOOK_TOKEN no .env,
      cadastrar o webhook; decidir quando liberar produção.
- [x] 7. Gestão da loja física: `core/gestao/gestao.ts` (fechamento e quebra, cofre e carro-forte, fluxo de caixa,
      despesas fixas do mês, fiados e cobrança do dia com WhatsApp, DRE por loja e consolidado), migração 0010
      (`gestao_registros`, jsonb por tipo), `lib/gestao/*`, telas `/gestao/caixas`, `/gestao/fiados`, `/gestao`,
      `/gestao/dre` (CSV em `/api/gestao/dre`). Na demo: 2 lojas com 12 dias de exemplo fictícios no localStorage.

Lote da sessão 6 concluído. Depende do Gabriel:
- GitHub: Settings › Pages › Source = "GitHub Actions" (e rodar o workflow "Pages" uma vez) para a demo sair em
  https://gabrielnassa.github.io/Loterias/.
- Gravar uma abertura real (`pnpm observar-abertura`) e rodar `pnpm analisar-abertura` (ordem dentro da fila).
- SMTP para os e-mails (link de acesso, convites); chaves VAPID e um teste de push num celular de verdade.
- Asaas: conta no sandbox, `ASAAS_API_KEY` e `ASAAS_WEBHOOK_TOKEN` no .env, cadastrar o webhook; preços dos planos;
  quando liberar produção.
- Verificar a titularidade das lotéricas cadastradas.
- Respondido em 22/11/2026: estornado NÃO conta na franquia (regra confirmada); Legal Loterias saiu das pendências.

Ideias para depois: push diário "fiados a cobrar hoje"; importar o relatório do TFL no fechamento; puxar as tarifas
de bolão do Financeiro MKP para o DRE automaticamente; conciliação bancária.

## Sessão 7 (22/11/2026) — respostas do Gabriel e produção

- [x] Respostas: estornado NÃO conta na franquia (regra confirmada, sem opção); Legal Loterias fora das pendências.
- [x] 1. Kit de produção `deploy/hostinger-vps` (compose, Caddy, .env.exemplo, instalar.sh, backup/restaurar/atualizar,
      preparar-sessao-vnc.sh, LEIAME com a saída esperada). Testado aqui com Docker de verdade: build das imagens,
      instalador do zero num Ubuntu 24.04 (modo --teste), HTTPS pelo Caddy, migrações, seed, cadastro e login, API
      pública, backup como o usuário radar e restauração. API pública v1 com chaves (migração 0011) e CSP de iframe.
- [x] 2. Plugin WordPress `integracoes/wordpress/radar-loterico.zip` (4 shortcodes, cache, configurações). Testado num
      WordPress 6.8 / PHP 8.3 em Docker lendo o stack de produção (instalação pelo zip, shortcodes, desinstalação).
- [x] 3. Pacote estático da demo (`pnpm demo:pacote`, `DEMO_BASE_PATH`), com .htaccess e LEIAME.txt; testado num Apache.
      Workflow "Pacotes" publica a release `pacotes` (demo na raiz + plugin).
- [x] 4. `docs/producao.md`: checklist em ordem.

GitHub Pages: já ativo (deploy de 22/11/2026 ok). Pacotes: release `pacotes` publicada pelo workflow.
Depende do Gabriel (ordem do `docs/producao.md`): contratar o VPS, registro A `radar` → IP, e-mail de envio,
rodar o instalador, SMTP, Asaas sandbox + webhook, preços dos planos, conta dedicada da CAIXA e a
sessão (VNC ou exportada), gravar uma abertura, chave da API no WordPress.

### Sessão 7, acréscimos: Docker Manager (sem SSH) e demo na raiz

- [x] Imagens no GHCR pelo workflow `imagens.yml` a cada push no branch: `ghcr.io/gabrielnassa/radar-web`, `radar-worker`
      (Playwright + Chromium) e `radar-migrate` (novo `packages/db/Dockerfile`), tags `latest`, SHA e `sha-<7>`; o job
      `teste` sobe o compose com as imagens do commit e confere HTTPS, aviso "dados simulados" e chave VAPID.
- [x] `deploy/hostinger-vps/docker-compose.yaml` autossuficiente (só imagens; Caddyfile gerado no `command`; backup
      diário num volume; healthchecks; logs limitados) + `VARIAVEIS.md`. O antigo `docker-compose.yml`/`Caddyfile`
      saíram; `docker-compose.build.yml` constrói na VPS (`instalar.sh --construir`). Testado aqui com as 3 imagens
      locais: 7 serviços saudáveis, seed em 59 s, VAPID gerada, backup gravado, limpeza ao trocar para `caixa-navegador`.
- [x] Migrate (`packages/db/iniciar.ts`): migrações + VAPID no banco (`config_sistema`, migração 0012) + `SEED_DEMO`
      (true/false/limpar); `FONTE=caixa-*` apaga os fictícios (seed e abertura simulada, origem `simulacao`).
- [x] Aviso "dados simulados" também com `FONTE=simulada|fixture` (web recebe a FONTE). Worker com healthcheck.
- [x] Workflow `site-demo.yml`: demo com basePath vazio, `.htaccess` (rotas limpas, 404 próprio, cache) testado num
      Apache, force push no branch órfão `site-demo` para a Hostinger publicar com auto-deploy. Pages continua igual.

Conferido em 22/11/2026: workflow "Imagens Docker" verde (build das 3 + teste do compose no Actions: web no ar,
aviso "dados simulados", chave VAPID, HTTP→HTTPS, migrate com código 0, 6 serviços rodando); as 3 imagens são
PÚBLICAS (manifesto baixado sem login; tags `latest`, SHA e `sha-<7>`); branch `site-demo` criado (órfão, 1 commit).
Depende do Gabriel: no Docker Manager, a URL raw do compose + `DOMINIO` e `POSTGRES_PASSWORD`; na hospedagem
comum, Git com o branch `site-demo` e auto-deploy (se o sistema for para radar.nassatech.com.br no VPS, a demo
precisa de outro nome).

## Sessão 8 (30/11/2026) — visual próprio e lacunas da SPEC

Pedido do Gabriel: "igual ao oLoterico, menos o nome". Recusado copiar a aparência (marca, textos, artes, layout
deles: regra do projeto e direito autoral); feito o equivalente com identidade própria + funções que faltavam.

- [x] Visual novo (web e demo): console lateral por grupos, busca Ctrl+K (telas + lotéricas), tema claro/escuro,
      indicador "Leitura há X s / Sem leitura nova há X min", fontes próprias (fontsource), KPIs em visor.
- [x] Início no formato da SPEC (KPIs da loja hoje, bolões por loteria, mercado agora, sorteios, próxima abertura,
      checklist do site, banner da Mega da Virada, atalhos) — regra `resumoDaLojaNaVitrine` com teste.
- [x] Status do coletor (`/status`): estado, leituras por hora com buracos, erros — regra `saudeDoColetor` com teste;
      integração Postgres testada (achou e corrigiu datas vindas como texto).
- [x] QR code do site público em Meu site (SVG para imprimir).

Lacunas da SPEC que ainda faltam (próximas):
1. Pixel no site público: só com banner de consentimento (LGPD), carregando o pixel depois do "aceito".
2. Mapa da concorrência por bairro/cidade.
3. Comunicados CAIXA (circulares): precisa de fonte pública estável.
4. Mídias: arte com foto do bilhete (OCR), vídeos, adesivos; agendamento/postagem (Instagram; WhatsApp com opt-in).
5. Modo resumo x analista; indicação com desconto; domínio próprio do site.

## Sessão 9 (30/11/2026) — bolões abertos e o restante da SPEC

- [x] Bolões abertos: tela Mercado > Bolões abertos (vitrine na ordem da CAIXA, 30 por página, filtros, colocação),
      bolões abertos na página de cada lotérica (onde a busca leva) e Bolões MKP sem banco pela vitrine.
- [x] Pixel da Meta / tag do Google no site público só depois do consentimento (LGPD); domínio próprio do site com
      HTTPS automático (Caddy on_demand_tls perguntando a /api/site/dominio), migração 0013.
- [x] Concorrência por bairro e por cidade (`/concorrencia`).
- [x] Adesivo "Bolões aqui" com QR e botão Compartilhar nas Mídias (Web Share: Instagram/WhatsApp no celular).
- [x] Modo resumo x analista no topo.

Pendentes que dependem de decisão ou de conta externa:
1. Comunicados CAIXA: não há fonte pública estável das circulares para lotéricas (o portal do lotérico exige login,
   e o robô não faz login). Opções: quadro manual de comunicados da conta, ou o Gabriel indicar uma fonte pública.
2. Indicação com desconto: definir a regra (ex.: 1º mês com X% para quem chega e 1 mês grátis para quem indicou,
   quando o indicado pagar). Depois disso é migração + desconto na assinatura do Asaas + crédito pelo webhook.
3. Postagem automática no Instagram/WhatsApp: exige app aprovado pela Meta e conta comercial (API do WhatsApp é paga
   e precisa de opt-in). Hoje: botão Compartilhar do celular.
4. Arte com foto do bilhete (OCR) e vídeos: OCR de bilhete térmico é pouco confiável; vídeos curtos dá para gerar no
   navegador. Decidir se vale.

## Sessão 10 (30/11/2026) — backlog de paridade completo

Respostas do Gabriel aplicadas: bolão de balcão só como reserva de bolão REGISTRADO no terminal (nunca informal);
comunicados = mural manual (admin publica, lotéricos enviam; nada de robô no portal de parceiros); indicação =
1 mês grátis para quem indicou quando o indicado paga a 1ª mensalidade (sem corrente nem grupo fechado); franquia
editável por loja (R$ 8.000 é só o padrão).

- [x] Indicação (migração 0017) e Comunicados na demo.
- [x] Vai zerar?: tamanho que vende (30 dias) e horário de venda (24 h antes do fechamento).
- [x] Site: forma de venda, aviso, horário com "aberto agora", pausa, esconder bolões, logo, origem das visitas
      (0018); "Saiu aqui!" pela lista oficial de ganhadores (0019); aviso de bolão novo para visitantes (0020).
- [x] Mídias: story por bolão, balcão em 3 estilos, premiado com os jogos, resultados por data, "corre amanhã",
      etiquetas A4/Carta com página de teste.
- [x] Minha lotérica: chance de esgotar e visibilidade nos Bolões MKP; calendário e correção da sobra no Financeiro
      (0021); filtros da Conferência; planejamento da abertura e concorrência por dia na Posição.
- [x] Notificações: posição na vitrine, "vai zerar" forte do mercado, prêmio pela lista oficial com valor mínimo,
      abas na central.
- [x] Estatísticas: ficha com 6 meses e ranking nos especiais; Mega da Virada com formatos, UF e dezenas (amostra);
      calendário com números projetados e Mega de final 0/5; simulador com prêmios por acertos e sugestão de dezenas;
      formatos da Loteca.
- [x] Conta: tamanho da letra, loja atual no menu, excluir minha conta (LGPD, 0022), Ajuda.

Ficam para decisão do Gabriel: arte a partir da foto do bilhete (OCR) e vídeos; chat de suporte (quem atende?).

## Sessão 10b (30/11/2026) — teste ponta a ponta antes de ir ao ar

Banco novo com as 22 migrações e o seed, web em modo produção (`next build` + `next start`, login ligado, e-mail no
console, Asaas simulado), cadastro pelo link do e-mail e chamadas de verdade em todas as rotas da API e em todas as
páginas do painel. Corrigido: comunicados e bolão de balcão quebravam com JSON (500); corpo inválido em qualquer rota
virava 500 (agora "sem campos" e 400 pela validação); id mal formado (não UUID, não número) chegava ao banco e virava
500 (agora 400 "dados inválidos" em todas as rotas); o "Ao vivo" (SSE) gerava erro não tratado quando o navegador
fechava a conexão; Sugestões demoravam ~4 s por acesso (cache de 10 min por loja). O coletor rodou contra o banco sem
erro (alertas despachados). A API de resultados da CAIXA responde 403 para IPs de fora do Brasil: o VPS precisa ficar
no Brasil (anotado em `docs/producao.md` e `VARIAVEIS.md`).

## Sessão 11 (30/11/2026) — redesenho visual inteiro

Pedido do Gabriel: o visual "tinha cara de IA". Refeito com identidade própria (nada copiado de concorrente):
neutros areia com painéis brancos, tinta quase preta, azul-petróleo de destaque (as escalas `zinc` e `sky` do
Tailwind foram redefinidas em `globals.css`, então todas as telas herdaram) e ocre só na marca. Fontes trocadas de
Archivo/Martian Mono para IBM Plex Sans (números tabulares em tudo) e Plex Mono só em códigos. Saíram a caixa-alta
com espaçamento largo, os números em fonte mono, o papel milimetrado, o brilho verde e a varredura girando. Menu
lateral claro com o caminho da tela no topo (inclusive telas fora do menu), botão escuro para a ação principal de
cada formulário (`.botao-primario`), selos (`.selo`), Início com cabeçalho limpo e a próxima abertura num cartão,
telas de acesso com a marca nova, site público com os 3 temas refeitos (cartões com barra de cotas vendidas, números
do topo em grade, selo de "aberto agora"). Marca nova (anéis de radar + eco em ocre) e ícones do PWA regenerados
(web e demo). Modo "Analista" passou a se chamar "Completo".

### Sessão 11, acréscimo (01/12/2026): artes das mídias no visual novo

Todas as artes (resultado, bolões, premiado, "Saiu aqui!", adesivo, story, balcão nos 3 estilos, "corre amanhã"
e semana) refeitas no visual do painel: papel claro, faixa fina e destaques na cor da loteria, rodapé escuro com a
marca da lotérica e 18+, fonte IBM Plex Sans (.woff em `assets/fontes`, a Inter saiu). Cartaz do balcão = versão
escura. A cor da loteria é escolhida por contraste (teste garante ≥ 3 em todas as 10 loterias).

## Sessão 12 (01/12/2026) — itens da comparação completa (seção 8 do backlog)

Feito, cada um com regra no core + teste: Sugestões para a franquia de HOJE com 3 bolões prontos por loteria
("X de Y esgotaram"); plano da abertura por faixa de página (1–2, 3–9, 10+) na Posição na abertura; filtro por
loteria e calendário da página Brasil; Vai zerar? com a evolução da previsão no dia; Estatísticas com lotéricas no
ciclo, prêmio e contagem; Top 10 por em aberto, receita e lucro MKP; sobras dia a dia na ficha; Monitoramento com
intervalo/pausa, "ver só a minha UF", comparação com o concurso anterior e gráfico com linhas liga/desliga; Início
com próximos prêmios (acumulou), prêmio nos sorteios de hoje, visitas do site e a faixa da Mega da Virada em todas
as telas; Bolões MKP com lucro de hoje e visão por concurso; Simulador com formatos salvos e Loteca com
WhatsApp/copiar/imprimir; site com premiados em destaque, foto da fachada e fundos animados próprios (migração
0023); Mídias com a arte da Virada e o rodapé configurável; curso em 5 módulos (20 aulas) com progresso; Gestão com
extrato, caixa central e tarifação do MKP no DRE. Corrigidas datas cortadas ("01/1") no site, nas artes e no
Monitoramento.

Fica para o Gabriel decidir ([?] no backlog): ligar a coleta real (sessão da conta dedicada + gravar uma abertura),
Asaas de produção, SMTP, VAPID e teste de push no celular, titularidade, preços, prazo oficial de cadastro do bolão,
vídeos/OCR, "arte a partir de modelo" e chat de suporte.

## Sessão 13 (01/12/2026) — uso próprio no computador

O Gabriel quer o Radar só para a própria lotérica, não para vender a outras ("uso próprio e não para postar para um
público") e achou o VPS caro. Feito o kit `deploy/computador` (LEIAME.md dentro):
- `docker-compose.yaml` sem Caddy (painel em 127.0.0.1:3000), contas ligadas, planos livres, backup em `./backups`;
- `Radar.bat` (menu) + `radar.ps1` e `radar.sh`: iniciar (cria `.env` com senha aleatória), link de acesso (do log),
  sessão da CAIXA por noVNC (http://localhost:6080; a pessoa responde idade/login; depois `caixa-navegador` com conta
  dedicada ou `caixa-links` com os códigos), atualizar, backup, restaurar, estado, parar;
- testado aqui com as imagens construídas localmente (o GHCR não baixa nesta rede): subida do zero, seed, cadastro +
  link + login, backup, restauração, noVNC respondendo e a tela virtual; `radar.ps1` no PowerShell 7 com Docker real
  e com docker simulado; CI `teste-computador` sobe o kit a cada push; `radar-no-computador.zip` na release "pacotes".

Próximo: o Gabriel instalar o Docker Desktop, baixar o zip, rodar o `Radar.bat` e contar o que apareceu (primeiro
teste num Windows de verdade). Depois, opção 3 para os dados reais com a conta dedicada.

## Sessão 14 (02/12/2026) — prompt mestre v2

O Gabriel mandou um "prompt mestre v2" (sistema do zero, NestJS + Prisma, Fase 0 como portão). Como o sistema já
existe, nada foi refeito: a arquitetura atual fica (`docs/DECISIONS.md`, D1) e o prompt foi mapeado contra o código
em `docs/PROJECT_STATUS.md` (lacunas G1..G15). Feito: `docs/collector/FEASIBILITY.md` (viável com limites; lista
geral exige login, resolvido com conta dedicada; **termos de uso não lidos**: o portal recusa acesso de fora do
Brasil e o texto não está indexado), `BUSINESS_RULES.md` com status, `KNOWN_LIMITATIONS.md`. O inventário da
Fase 01 não veio junto; `docs/reverse-engineering/` entrou no `.gitignore` (material de outro sistema não vai para
o repositório público). Achado: o custo do scrypt (N=2^14) está abaixo do recomendado (G11b).

Próximo: esperar a aprovação da Fase 0 e as respostas (termos em PDF, G2 balcão na franquia, G5 coordenadas,
G6 ranking oficial); depois G11b, G1, G3, G4, G7, G8, G9, G11.

### Sessão 14, continuação (02/12/2026) — "faça tudo"

Feitas todas as lacunas que não dependem de outra pessoa, cada uma com teste e commit: G11b (scrypt 2^17 com
regravação no login), G1 (aprovação da lotérica por administrador, `/admin/lotericas`), G2 (franquia sem as cotas
do balcão; o "faça tudo" confirmou a regra), G3 (detalhe do bolão), G4 (mudança de padrão do concorrente + alerta),
G5 (concorrentes por distância com a localização informada pela conta), G7/G8 (alertas "pode zerar" nas 6 h finais
com 45 min; `RADAR_LIMITES_ZERAR`), G9 (prêmio informado até o oficial), G11 (auditoria em Equipe), G13 (centavos
inteiros), G12 (e2e com Playwright no CI; achou 2 bugs: hidratação do indicador de leitura e rolagem lateral no
Início no celular, corrigidos) e G15 (documentos). Migrações 0024 a 0027. A demo quebrou uma vez por import relativo
do contexto (corrigido: sempre `@/lib/...` para módulos que a demo troca).

Pendente com o Gabriel: termos de uso em PDF (Fase 0), ranking oficial dos especiais (fonte), aprovar a Fase 0.

### Sessão 14, termos de uso (02/12/2026)

Lidos (do Brasil, num navegador comum) os termos gerais do site da CAIXA, que o rodapé do Loterias Online linka
(última atualização 13/09/2016): nada sobre robôs ou coleta; cláusula ampla de direitos sobre o conteúdo ("uso não
autorizado poderá gerar penalidades"); `#/termos-de-uso` é só a pergunta de idade; sem `robots.txt` (404). Coleta
real em espera até parecer de advogado; perguntas no FEASIBILITY, item 2. Falta o termo próprio do cadastro.

## Sessão 15 (03/12/2026) — termo não achado, "faça tudo"

O Gabriel não achou o termo na tela de criar conta. A busca achou o endereço do termo próprio do Loterias Online,
`#/termo-de-uso` (no singular; o `#/termos-de-uso` é a pergunta de idade). Daqui o portal responde 403 (fora do
Brasil), então ele precisa abrir do Brasil. Achado também: pelas Circulares CAIXA 1.039/2024 e 1.084/2025, a lotérica
aceita os termos do Marketplace no Conexão Parceiros ao pôr cotas à venda. FEASIBILITY: ligar a coleta real é decisão
do dono (pronto na opção 3 do `Radar.bat`), com a recomendação de ler os dois termos antes. G6 fechado: a CAIXA não
publica ranking oficial de lotéricas nos especiais. Tarifa "até 35%" confirmada. Workflows verdes em 29de87e
(inclusive o e2e contra o kit).

Próximo: o Gabriel instalar o kit no Windows e contar o que apareceu; ler os termos e decidir se liga a coleta.

### Sessão 15, hospedagem (03/12/2026)

O Gabriel não quer instalar nada agora: fica só a demonstração no GitHub Pages até consolidar a marca; depois, VPS
da Hostinger no Brasil (DECISIONS D8). A demonstração se refaz todo dia (agendamento conferido: rodou em 30/11, 02/12
e 03/12). Dados reais não rodam no GitHub (servidores fora do Brasil; a CAIXA recusa e não se contorna).

Próximo: nada a fazer no código até a Hostinger; então seguir `deploy/hostinger-vps/LEIAME.md`.

### Sessão 15, apresentação contra a concorrência (03/12/2026)

O Gabriel mandou as telas da página de entrada de um concorrente e da tela interna de bolões dele e pediu uma
página "do zero, com tudo melhorado". Feita a `/conheca` (web e demo), com identidade própria: abre com "O bolão
certo, na hora certa, na página certa.", a faixa de hoje (sorteios e contagem até a abertura), o Raio-X real com
dados simulados, o dia da lotérica de 05:00 a 23:00 com atalhos para as telas, a vitrine desenhada (zona quente,
filas, página do seu bolão, colocação nos 3 escopos), o "ao vivo" da abertura, vender pelo site e artes, a loja
física, confiança (estimativa marcada, previsão com o próprio erro, sem senha da CAIXA, sem dado de apostador),
preços abertos e perguntas. Diferenças para o concorrente: cadastro aberto (sem convite), preço visível, teste de 14
dias sem cartão, imagens do produto de verdade (não ilustração genérica) e números com origem. Sem conta, `/` leva
para lá; e2e confere (redirecionamento, título e celular sem rolagem lateral).

Próximo: aplicar a comparação da tela interna de bolões (visão por concurso com contagem até o sorteio, marca do
empate na barra de vendas, internet x balcão, melhor posição nos 3 escopos, chance de esgotar, esgotado e esconder
estornados).

Feito: Bolões MKP › "Por concurso" (`?visao=concurso`) com um cartão por concurso (`resumoPorConcurso` no core +
`CartaoConcursoMkp`): os em aberto primeiro (o que fecha antes no topo) com contagem até o fechamento, barra
internet/balcão/sobra com a marca do empate, melhor colocação em cidade/UF/Brasil, faixa da cota, recebido, lucro em
aberto, cada bolão com a chance de esgotar e o selo esgotado/sobrou; estornados fora das contas e escondidos
(`&estornados=1` mostra).

### Sessão 15, telas internas do concorrente (03/12/2026)

O Gabriel mandou 175 telas internas do concorrente (ficam só no scratchpad da sessão, nunca no git). Achado mais
importante: o cronograma de dezembro de 2026 mudou a Mega da Virada (concurso 3.100 em 01/01/2027 às 11h, apostas até
22h de 31/12, vendas exclusivas desde 16/12), não há sorteio aos sábados (a Lotofácil também passou a domingo) e
20/11 e 25/12 não têm sorteio; confirmado em notícias e no JSON oficial guardado (a Quina pulou de 7.172 em 19/11
para 7.173 em 29/11). Feito: `calendario/virada.ts`, feriados, Lotofácil sem sábado, especiais da Lotofácil (final 0)
e da Quina (final 5), referências de 01-02/12 (os números de 03/12 e os 6 especiais de dezembro batem com os
oficiais) e a tela do Calendário com KPIs do mês, "quando cada loteria sorteia" e avisos do mês. A faixa do topo, o
Início, o site, a arte da Virada e a Virada simulada passaram a usar a data certa.

Próximo (da comparação): vídeo do resultado (animação no navegador), aviso de notificações no Início, alerta "pode
zerar" com o acerto passado ("acertou X de Y"), galeria de premiados/"Saiu aqui!" com link por prêmio.

Feito também: aviso de notificações no Início; a demonstração abre na lotérica principal (seletor de loja no menu,
`CascaDemo`), as contagens andam no relógio da tela (`Contagem agora=`) e o concurso que já fechou aparece como
encerrado com a sobra.

### Sessão 16 (04/12/2026)

Lista do Gabriel: (1) vídeo do resultado, (2) "pode zerar" com o acerto passado, (3) galeria de premiados com link
por prêmio, (4) atalhos de período na Conferência, (5) design sem aparência de IA.

Feito (1): Mídias › Vídeo do resultado (web e demo). Roteiro e grade das bolas puros no core
(`midias/video-resultado.ts`), desenho no canvas em `lib/video.ts`, gravação com MediaRecorder em
`components/VideoResultado.tsx` (MP4 quando o navegador grava, senão WebM com aviso). Dados em `dadosDoVideo`
(`lib/artes-dados.ts`): resultado do dia, 2º sorteio da Dupla Sena, trevos/time/mês e o prêmio estimado do próximo
concurso que vem no JSON da CAIXA. Testado no Chromium: grava MP4 1080 x 1920 de 8-9 s. Achado de passagem: quatro
botões usavam só `botao-primario` (sem `botao`) e saíam sem estilo; corrigidos.

Feito (4): Conferência com "Sorteios de": 7/30/90/180/365 dias, este mês, mês passado, este ano e tudo
(`intervaloDoPeriodo` no core). O período passou a valer pela DATA DO SORTEIO (antes era pela entrada do bolão); os
bolões são lidos desde 60 dias antes do período. `?dias=` antigo continua valendo na tela e na API.

Feito (2): "acertou X de Y" nos dois alertas "pode zerar" e na tela Vai zerar? (alerta do mercado e dos bolões da
loja). O alerta é refeito com a MESMA regra (ritmo da última hora, mantido 45 min, 6 h finais; o do mercado com
folga e prazo) a cada 5 min nos últimos 16 concursos fechados; acertou = vendeu depois do aviso ao menos o que
estava à venda. Com o banco, `acertoZerarDoBanco` soma por faixas de 5 min (poucas linhas mesmo com o mercado
inteiro) e o worker e a tela usam a mesma conta. No seed não há eventos de venda, então aparece "não teria saído";
na simulação, o do mercado nunca sai (sobra muito) e o da loja sai de vez em quando.

Feito (3): galeria de prêmios no site público (`/{slug}/premios`, também `/premios` no domínio próprio) e uma página
por prêmio (`/{slug}/premios/{modalidade}-{concurso}`) com prévia do link (título, descrição e imagem 1080 x 1080
gerada pela arte "Saiu aqui!" em `.../imagem`), botões Enviar no WhatsApp, Copiar link e Mais opções (folha do
celular). Regra pura em `core/site/galeria-premios.ts` (`galeriaDePremios`: um prêmio por concurso, a lista oficial
vale no lugar dos bolões do mesmo concurso; `descreverFaixas`: "Quina e 2 quadras", "60 prêmios de 11 acertos").
Prazo de 365 dias; respeita as escolhas do site (premiados e Saiu aqui! desligados = fora da galeria). Site em pausa
ou prêmio fora da galeria = 404. Com dados simulados no banco, as páginas avisam e saem da busca (noindex). Na
demonstração não aparece (prêmios só com o banco).

Feito (5): design sem cara de IA, em duas etapas (capturas antes/depois de 19 telas no rascunho da sessão). Base:
peças do painel na camada `components` do Tailwind (antes venciam qualquer utilidade: o título das colunas numéricas não
alinhava à direita, selos coloridos saíam cinza, botões compactos não encolhiam); cartão só com borda e canto de 6 px;
indicadores numa faixa única com linhas finas; selo de canto reto; sem sombra em botão/campo; sem animação de entrada
de tela; negativo com "−" (o hífen quebrava a linha entre o sinal e o valor); código do bolão sem quebra. Telas: Início
com a loja no título (sem "Boa madrugada"), listas e tabela no lugar de caixas dentro de caixas, atalhos em lista;
aviso de notificações sem borda colorida e ícone em quadrado; break-even e preços em tabela; veredito do Vai zerar? como
texto (parecia botão); Conferência soma a mesma faixa de jogos diferentes (`rotulosFaixasSomados`); site público com
cantos menores, sem sombra, prêmios em poucas palavras e fatos no lugar de "Garanta a sua cota"; /conheca sem círculos
decorativos, faixa de números grandes, cartões com bolinha e chamada escura, títulos diretos ("Planos e preços",
"Perguntas frequentes"). De passagem: em Mídias, com o banco, a arte de resultado só aparece para loterias com resultado
guardado (antes saía o exemplo da Mega com o nome de outra loteria).

Ambiente novo: o Postgres local pede senha; os testes de integração usam um usuário local de teste
(`DATABASE_URL_TESTE=postgres://radar:radar-local@localhost:5432/postgres`), criado só neste container.

### Sessão 16, continuação (04/12/2026) — "continue com os próximos passos"

Design sem cara de IA (3), nas 25 telas que não tinham sido revistas, com um verificador automático (Playwright) de
texto cortado e de rolagem lateral em 33 rotas, no computador (1360 px) e no celular (390 px). Achado e corrigido:
- rolagem lateral no celular em Posição, Mídias, ficha da lotérica, Loteca e Mega da Virada (e de 14 px no
  computador na ficha): 26 tabelas sem invólucro de rolagem (agora `overflow-x-auto`) e cartões que alargavam a
  grade (`.cartao` com `min-w-0`); o seletor de bolão do story em Mídias não passa mais da tela;
- Mega da Virada com "R$ 850.000...." e "R$ 3.921.14...": dinheiro grande abreviado (`fmtMoedaCurta`: "R$ 850 mi",
  "R$ 3,92 mi"; valor inteiro ao passar o mouse) e, em qualquer faixa de indicadores, o número longo encolhe na
  célula estreita em vez de sair cortado;
- Calendário no celular ilegível (nomes quebrados letra por letra): no celular a grade do mês mostra só as bolinhas
  (especial = bolinha com anel ocre), o resto fica para a tela larga;
- código do bolão cortado ("10…") nos cartões por concurso no celular;
- placar do Cronômetro/Ao vivo e as 3 páginas do Simulador de posição eram cartões soltos (um com anel azul): viraram
  a faixa de indicadores; "lotofacil" virou "Lotofácil";
- "Vezes em que chegou primeiro" (Comparar) em etiquetas com borda: virou lista com o número alinhado;
- temas do site em Meu site com o nome de código ("classico"): nomes de verdade;
- gráficos de uma série só no verde vivo: na cor de destaque (azul-petróleo); cantos internos de 8 px para 6 px.

Aviso "arte pronta" (lacuna do M6): quando o resultado oficial chega, quem abre Mídias numa conta com lotérica
liberada recebe o aviso do resultado com "arte e vídeo prontos para postar" e o link direto
(`/minha/midias?dia=AAAA-MM-DD&vmod=loteria#resultado`, a data do sorteio vem de `resultados.data_apuracao`); quem
não abre Mídias (colaborador sem a tela) recebe o mesmo aviso com o link da Conferência. Mesma chave: uma notificação
por pessoa. Testado no PostgreSQL (dono e colaborador).

Aviso diário de fiados (ideia da sessão 6): categoria nova `fiados` ("Fiados a cobrar"), só para quem abre a tela
Fiados naquela loja; o worker manda uma vez por dia a partir das 09:00 (SP) por conta e loja liberada, com quantos
fiados vencidos até hoje ainda não foram cobrados hoje, o total e o maior atraso. Sem nome nem telefone de cliente
no texto (o push passa por serviços de terceiros; os nomes ficam na tela). Preferência por aparelho e aba "Avisos" da
central. Testado no core e no PostgreSQL (antes das 9h nada; uma vez por dia; colaborador sem Fiados não recebe).

Telas que só aparecem com login (Gestão, Equipe, Conta, Monitoradas, Notificações, Comunicados, Status, Planos,
Raio, Conferência e Mídias com banco), capturadas com uma conta nova no PostgreSQL local:
- Gestão › Fluxo e despesas: os 4 números eram cartões soltos e o "Resultado (DRE)" zerado aparecia em verde; agora
  é a faixa de indicadores, com vermelho só no negativo (`Kpi negativo`; zero e positivo em tinta). O Início e os
  Bolões MKP passaram a usar a mesma propriedade (o número longo volta a encolher na célula estreita);
- abas da Gestão eram botões com o ativo cheio de azul: agora sublinhadas como as da Minha lotérica, debaixo do título;
- Status do coletor: o círculo com o tempo desde a leitura virou texto ("Última leitura … · há X min") e o gráfico
  vazio todo hachurado em rosa virou "Nenhuma leitura nas últimas 24 horas" (sem dados = hachura cinza).
As outras telas já estavam no padrão.


Visual novo do painel (pedido em 04/12/2026, com fotos de referência de um concorrente; reproduzida só a linguagem
visual, nunca marca, cores, textos, artes ou código dele):
- moldura escura azul-petróleo (`.cromo`, `data-modo="escuro"`) no menu lateral e no topo: um ícone de traço por tela
  e por grupo (`IconeMenu`, lucide-react 1.74.0, licença ISC; campo `icone` em cada item de `MENU`), grupos que abrem e
  fecham (o grupo da tela atual sempre aberto; os outros lembrados no navegador), lotérica atual com o plano no pé do
  menu, sino, pessoa e sair no topo; a busca Ctrl+K mostra o mesmo ícone de cada tela;
- modo claro = mesa escura com fichas brancas (`.papel` inverte os tokens zinc/sky na coluna de conteúdo e as peças
  `.cartao`, `.kpi`, `.botao`, `.campo` e os fundos brancos voltam aos tokens claros); modo escuro, tudo petróleo;
- cartão com canto de 12 px; `TituloCartao` (ladrilho colorido, ou na cor da loteria com `cor`, com o ícone do assunto, título, linha de apoio e o
  atalho "→") no Início; cada concurso do Vai zerar? com o ladrilho na cor da loteria; quadradinho com a cor da
  loteria nas listas do Início; botão primário petróleo cheio.
Depois, a pedido ("não consigo minimizar"): o grupo da tela atual também fecha no clique (até mudar de tela) e o
menu inteiro recolhe numa coluna de ícones no computador (botão ao lado do caminho, no topo; o nome de cada tela
aparece ao passar o mouse e continua para leitores de tela; clicar num grupo reabre o menu com ele aberto; escolha
guardada no navegador e aplicada antes da 1ª pintura). No celular continua a gaveta inteira.
Conferido nas 41 rotas (web com banco) e na demonstração. Fica para depois: as imagens da página `/conheca` ainda
são do visual anterior; levar o `TituloCartao` às outras telas onde ajudar (Minha lotérica, Mercado).

Complemento do visual (pedido em 04/12/2026 com 10 fotos de referência: "o jeito dos gráficos e tudo"; reproduzida só
a linguagem, com marca, cores e textos nossos; nada de logotipo de loteria da CAIXA, as loterias aparecem pela sigla
num ladrilho da cor delas):
- cabeçalho de tela na faixa petróleo com os anéis do radar (`CabecalhoPagina`): ícone e grupo da tela, título,
  descrição e as ações da tela; sem ações, mostra os 2 próximos concursos especiais (`proximosEspeciais`);
- Início refeito: saudação com a loja e o plano, ações rápidas, contagem da próxima abertura e 4 indicadores da loja
  agora (bolões dos concursos ainda à venda, não mais "só os inseridos hoje"); pendências em cartões (avisos no
  aparelho, completar o site, bolões quase esgotados); bolões e mercado por loteria com barra na cor da loteria;
  sorteiam hoje em ladrilhos com o número do concurso e a faixa colorida; próximos prêmios ("R$ 45 milhões");
  site; atalhos com ícone colorido (só as telas liberadas).
Em seguida: Posição na abertura com o calendário "abriu rápido?" (rápido/médio/lento pelo minuto do 1º bolão, dia
com sobra), Calendário (próximos 7 dias em colunas, dias de sorteio de cada loteria), Entrar, Mídias, Comunicados e
Curso no mesmo estilo.
- Posição na abertura: o "Abriu rápido?" virou calendário do mês com setas (hora do 1º bolão na cor da velocidade,
  página na UF, ponto nos dias com sobra, "não abriu", resumo "Neste mês" e a facilidade da próxima abertura);
  títulos de cartão passam a quebrar linha no celular (a ação desce em vez de espremer o texto).
- Calendário: próximos 7 dias em colunas com a sigla de cada loteria; Entrar e Cadastro em duas colunas (faixa
  petróleo com textos nossos); Mídias avisa o que falta da loja no rodapé das artes; Comunicados com busca,
  assuntos em fichas, cartões e "foi útil?" (migração 0028); Curso com anel de progresso e barra por módulo.
- Início: "Mídias prontas" (3 artes do dia com a marca da loja) e "Sua equipe" (pessoas e convites abertos).

## 04/12/2026 — comparação completa (relatório do Gabriel, fora do git)

Itens viraram a seção 9 de `docs/backlog-paridade.md` (a retomada automática a cada 3 h pega os [ ] de lá). Feitos
hoje: Federal no calendário, Início com convites e lojas aguardando, franquia usada hoje por qualquer lotérica no
Raio-X, prazo de cadastro do bolão no Vai zerar? (regra INFERIDA, `cadastroMin`), tempo típico por faixa com o
"quanto preparar" no plano da abertura. Próximo da fila: prêmio editável no plano da abertura, previsão minuto a
minuto, painel Elite/Top com franquia e fila média, aviso de página configurável, som de aviso, estilos do
Monitoramento, anexo nos comunicados, mais fundos do site, mais aulas, vídeos com trilha própria; depois os P0 de
dados (JSON bruto da 1ª sessão, coleta do Brasil inteiro, ranking oficial). Decisões do Gabriel: limite de franquia
da loja, preços, OCR, arte por modelo, chat.

Fim do dia: TODOS os itens de código da seção 9 estão [x] (último: vídeos do "Saiu aqui!" e do maior bolão da
Virada, com a mesma trilha e o mesmo rodapé do vídeo do resultado; Mídias › Vídeos e demo). Ações do Gabriel na 1ª
sessão real: `CAIXA_GUARDAR_BRUTO=1` + `pnpm caixa:cacar-campos` (campos de situação, impressas, confirmação e hora
de inclusão) e `CAIXA_ESCOPOS_NORMAL=brasil` medindo em Status se a varredura acompanha. Continuam [?]: limite de
franquia da loja, preços e lojas por plano, OCR, arte por modelo e chat.
