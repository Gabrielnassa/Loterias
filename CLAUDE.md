# CLAUDE.md — Radar Lotérico

Sistema para lotéricas que lê a vitrine pública do Marketplace de Bolões da CAIXA e transforma as
leituras em gestão, inteligência competitiva (Raio-X de Abertura) e marketing. A especificação
completa está em `SPEC.md` (não editar; é a referência). Reproduza as funções, **nunca** a marca,
os textos, as artes ou o código do oLoterico.

## Mapa do repositório

| Caminho | O que é |
| --- | --- |
| `packages/core` | Regras de negócio **puras** (sem banco, sem rede): fila, posição, página, financeiro, franquia, eventos, plano de coleta, participação na abertura, Raio-X. Tudo testado. |
| `packages/core/fonte` | Contrato do adaptador da fonte, validação (zod), varredura, cliente HTTP educado, saúde, contrato do JSON bruto da CAIXA (`caixa-bruto.ts`) e fixtures |
| `packages/core/simulacao` | Simulador de abertura com "verdade" conhecida, `FonteSimulada`, coletor rápido, histórico simulado (800 lotéricas, 13 semanas) e JSON no formato bruto da CAIXA |
| `packages/db` | DDL em SQL (`migrations/`, fonte da verdade), espelho Drizzle (`schema.ts`), migrador, partições |
| `apps/worker` | Coletor contínuo: relógio NTP, agendador ao segundo, fila BullMQ (ou memória), coletor, job de fim de janela, repositórios Postgres/memória, adaptador `caixa-navegador` (Playwright) |
| `apps/web` | Next.js 15 + Tailwind. Painel no grupo de rotas `app/(painel)` (com menu); páginas de impressão em `app/(impressao)` (sem menu); site público da lotérica em `app/(site)/[slug]` (layout próprio, 3 temas, SEO local, sitemap/robots só com os sites); artes PNG em `lib/artes.ts` (Satori + resvg, fonte Inter em `assets/fontes`). Telas do Raio-X, da Minha lotérica (`/minha`: Bolões, Financeiro, Conferência, Posição na abertura, Sugestões, Simulador de posição, Cronômetro, Meu site, Mídias) e do Mercado (`/mercado`, `/mercado/filas`, `/estatisticas`, `/estatisticas/lotericas/[codigo]`, `/mega-da-virada`; dados em `lib/mercado.ts`), API, busca, CSV/Excel, SSE ao vivo, gráficos em SVG no servidor (`components/Grafico.tsx`). Lê do Postgres (`lib/dados-postgres.ts`, `lib/minha.ts`) ou da simulação (`lib/dados.ts`); escolha em `lib/fonte-dados.ts` |
| `apps/web/components/moldura`, `lib/navegacao.ts`, `app/globals.css` | Identidade visual própria ("papel e tinta" + verde-fósforo de radar; fontes Archivo e Martian Mono via fontsource, sem rede no build): casca do painel com console lateral por grupos (`MENU`, `menuPara` filtra por tela/plano), tema claro/escuro (`html[data-modo]`, `lib/modo.ts`), busca global Ctrl+K (`PaletaComandos`), indicador de leitura do coletor. A mesma casca na web e na demo |
| `packages/core/mercado` | Fase 4: retrato da vitrine num instante e série por varredura de eventos (`vitrine.ts`), filas (`filas.ts`), panorama, ficha da lotérica e top 10 (`estatisticas.ts`); a simulação entra por `simulacao/mercado-simulado.ts` (inclui uma Mega da Virada simulada) |
| `packages/core/minha`, `packages/core/conferencia` | Regras da Fase 3: financeiro por bolão (internet x balcão), resumo dia a dia, break-even por concurso, posição na abertura 7/30/90 dias, resultado oficial e prêmios das 10 modalidades |
| `packages/core/contas` | Fase 6: papéis, telas e rotas (`TELAS`, `classificarRota`), permissões, convites, regras de senha e link |
| `apps/web/lib/contas` | Repositório de contas (Postgres e memória), sessão/contexto, fluxos de acesso (`acesso.ts`, só servidor) e de equipe (`equipe.ts`, roda também na demo); `apps/web/middleware.ts` é o porteiro |
| `packages/avisos` | Fase 6: monitoradas, aparelhos (Web Push VAPID) e central de notificações: repositório (Postgres e memória), `despachar`, `push.ts` (web-push) e `gerar.ts` (alertas do worker a partir do banco) |
| `packages/db/seed.ts` | Seed de demonstração: grava o histórico simulado no banco com `concursos.origem = 'seed'` (a web avisa "dados simulados") |
| `apps/web/lib/gestao`, `packages/core/gestao` | Fase 6: gestão da loja física (caixas, cofre, carro-forte, fluxo, despesas, fiados, DRE) |
| `apps/web/lib/planos` | Fase 6: planos e cobrança (Asaas sandbox ou simulado) |
| `docs/fonte-caixa.md` | Fase 0: API observada no portal, respostas e o que falta descobrir |
| `docs/observacoes/` | Resumos de observações reais (só agregados; o repositório é PÚBLICO: nada de nomes de lotéricas nem fotos completas) |
| `apps/demo` | Demonstração estática (GitHub Pages): as mesmas telas do `apps/web` rodando no navegador com o histórico simulado gerado no build |
| `deploy/hostinger-vps` | Produção: `docker-compose.yaml` AUTOSSUFICIENTE (só imagens do GHCR; Caddy com Caddyfile inline + web + worker + migrate + Postgres 16 + Redis + backup) para o Docker Manager da Hostinger, `VARIAVEIS.md`, `docker-compose.build.yml` (build local), `.env.exemplo`, `instalar.sh` (kit com SSH), `backup.sh`/`restaurar.sh`/`atualizar.sh`, `preparar-sessao-vnc.sh`, `LEIAME.md` |
| `.github/workflows` | `pages.yml` (demo em /Loterias), `site-demo.yml` (demo na raiz → branch órfão `site-demo`, com `.htaccess`), `imagens.yml` (ghcr.io/…/radar-web, radar-worker, radar-migrate + teste do compose), `pacotes.yml` (release com os .zip) |
| `integracoes/wordpress` | Plugin WordPress (`radar-loterico/`, `radar-loterico.zip`, `empacotar.sh`): shortcodes lendo a API pública com chave |
| `docs/producao.md` | Checklist "colocar no ar" (VPS, DNS, e-mail, Asaas, VAPID, conta da CAIXA, WordPress, demo) |
| `docs/proximos-passos.md` | Ponto de retomada entre sessões |

## Comandos

```bash
pnpm install
pnpm test                 # todos os pacotes (integração com banco é pulada sem DATABASE_URL_TESTE)
pnpm typecheck
DATABASE_URL_TESTE=postgres://postgres@localhost:5432/postgres pnpm test   # inclui integração (cria/apaga radar_teste_db e radar_teste_worker)
pnpm --filter @radar/core test                                            # só as regras
FONTE=fixture pnpm poc:fonte                                              # PoC: baixa 3 páginas da fonte
FILA=memoria REPOSITORIO=memoria FONTE=simulada pnpm worker:dev           # worker sem Redis/Postgres
pnpm web:dev                                                              # web em http://localhost:3000 (simulação; com DATABASE_URL lê do banco)
DATABASE_URL=... pnpm db:seed                                             # grava o histórico simulado no banco (apaga só o seed com -- --limpar)
pnpm caixa:preparar-sessao                                                # UMA PESSOA prepara a sessão do navegador
FONTE=caixa-navegador CAIXA_MODALIDADES=mega-sena pnpm poc:fonte          # adaptador real (exige a sessão)
pnpm observar-abertura -- --modalidade mega-sena --t0 2026-11-22T11:45    # registra uma abertura real em JSONL (README)
pnpm analisar-abertura -- apps/worker/observacoes/arquivo.jsonl           # mede a ordem dentro da fila e recomenda VITRINE_ORDEM
pnpm demo:build                                                           # demonstração estática em apps/demo/out (basePath /Loterias)
DEMO_BASE_PATH= pnpm demo:pacote                                          # .zip da demo para hospedagem comum (apps/demo/pacotes)
bash integracoes/wordpress/empacotar.sh                                   # radar-loterico.zip (plugin WordPress)
cd deploy/hostinger-vps && docker compose --env-file .env up -d           # produção (o instalar.sh faz tudo num VPS limpo; sem SSH: Docker Manager + VARIAVEIS.md)
DATABASE_URL=... pnpm --filter @radar/db iniciar                          # o que o container migrate faz (migrações, VAPID, SEED_DEMO)
bash apps/demo/scripts/htaccess.sh ''                                     # .htaccess da demo estática (depois do build)
pnpm resultados -- --modalidade mega-sena --concurso 3088                 # resultado oficial (grava com DATABASE_URL); atrás de proxy: NODE_USE_ENV_PROXY=1
docker compose up -d postgres redis && docker compose up -d --build worker
pnpm --filter @radar/core exec tsx fonte/fixtures/gerar.ts                # regenera fixtures sintéticas
```

## Convenções

- Domínio em português (nomes de arquivos, tipos, funções, mensagens). Código TypeScript estrito.
- **Regra nova = função pura em `packages/core` + teste.** O worker só orquestra e persiste.
- Banco em UTC (`timestamptz`); regras de calendário em `America/Sao_Paulo` via `core/tempo/fuso.ts`
  (nunca usar o fuso da máquina). Semana = segunda a domingo.
- Dinheiro arredondado a centavos com `centavos()`; valor de cota guardado SEM tarifa (`valor_cota`).
- DDL só em `packages/db/migrations/NNNN_*.sql`; atualizar `schema.ts` junto (o teste de integração
  compara as colunas). Em SQL cru do Drizzle, passar datas como ISO string + cast.
- Fonte: só pelo `ClienteHttpEducado` ou pelo adaptador `caixa-navegador` (ritmo baixo, backoff, para em
  401/403/captcha). Nunca burlar bloqueio. Alerta após 3 falhas seguidas ou mudança de formato (`MonitorSaudeFonte`).
- **Nunca** reproduzir, contornar ou decifrar o parâmetro `q` da CAIXA (cifrado pelo site): só ler as respostas
  que o próprio site pede, num navegador real.
- **Nunca** responder automaticamente "Você tem mais de 18 anos?" ou termos de uso, nem fazer login: uma
  pessoa prepara a sessão (`pnpm caixa:preparar-sessao`). Nunca usar a conta pessoal de ninguém.
- Sessão do navegador (`.sessao-caixa/`) e HAR nunca vão para o git.
- LGPD: nunca coletar dados de apostadores. HAR (`*.har`, `docs/har/`) nunca vai para o git.
- Números de terceiros (vendas, sobras, colocação) são estimativas a partir de snapshots: a UI
  deve avisar.

## Glossário do domínio (SPEC)

| Termo | Definição operacional | Exemplo observado |
| --- | --- | --- |
| Marketplace (MKP) | Vitrine online da CAIXA (portal e app Loterias CAIXA, desde 20/05/2024) onde as lotéricas põem cotas de Bolão CAIXA à venda | 149.308 bolões de 8.466 lotéricas à venda |
| Abertura | Momento em que um concurso novo passa a aceitar bolões no MKP | 21:45 de segunda a sábado; 11:45 no domingo |
| Velocidade na abertura | Horário do 1º bolão da lotérica na abertura | rápido 21:46, médio 21:47, lento 21:48 ou depois |
| Fila | O 1º bolão de cada lotérica forma a 1ª fila, o 2º a 2ª fila, e assim por diante. A vitrine mostra a 1ª fila inteira antes da 2ª; dentro da fila vale a ordem de chegada | Mega-Sena 3.089: 26 filas, 1ª fila nas págs. 1 a 70 |
| Página | 30 bolões por página: página = teto(posição / 30) | "zona quente" = págs. 1 e 2 |
| Colocação | Posição do bolão na vitrine por escopo: cidade, estado (UF) e Brasil | São Paulo pág 4, 117º; SP pág 7, 185º; Brasil pág 11, 311º |
| Franquia diária | Teto em R$ (valor sem tarifa) que a lotérica pode subir por dia, janela 05:00 a 23:00 | R$ 8.000 |
| Tarifa | 35% sobre o valor base das cotas vendidas, pela internet e no balcão (impressos); é a receita da lotérica | impressos de R$ 29,15 geraram R$ 7,55 de tarifa |
| Comissão | 8,61% pagos pela CAIXA sobre as apostas dos bolões que venderam ao menos uma cota | |
| Sobra (encalhe) | Cotas não vendidas até o fechamento; viram custo pelo valor da aposta | |
| Balcão (impresso) | Cotas vendidas no TFL; contam como vendidas (geram tarifa), sem sobra | |
| Lucro | tarifa - sobras + comissão | |
| Break-even | Quantas cotas ainda faltam vender (e que % do total precisa estar vendido) para o lucro do grupo de bolões chegar a zero | 2 bolões de Timemania de 8 cotas, um esgotado e outro 0/8: faltam 3 cotas; um bolão sozinho: ≈ 67,7%. O "8,6%" antigo era a comissão de 8,61% |
| Código do bolão | jogos, dezenas, cotas | 6J-17D-40C = 6 jogos de 17 dezenas, 40 cotas |
| Estorno | Bolão cancelado; o usuário marca e desmarca manualmente | |
| TFL | Terminal Financeiro Lotérico | |

## Motor de dados: regras de cálculo (SPEC)

Tudo deriva de snapshots periódicos da vitrine pública. Venda, sobra, velocidade e colocação são
diferenças entre snapshots, nunca dados oficiais; a frequência da coleta define a precisão.

- **Fila** = ordem do bolão entre os bolões da mesma lotérica no concurso, por first_seen_at.
- **Posição no escopo** (cidade, UF, Brasil) = ordenar os bolões visíveis do escopo por
  (fila, first_seen_at) e pegar o índice. Se a fonte já devolver a ordem da vitrine, usar o índice
  observado e guardar os dois.
- **Página** = teto(posição / 30).
- **Colocação na abertura** = posição no momento em que o bolão entrou (não a atual).
- **Tarifa** = 35% × valor base × cotas vendidas; **comissão** = 8,61% × apostas dos bolões com ao
  menos uma cota vendida; **sobra** = cotas sobradas × valor da aposta por cota;
  **lucro** = tarifa − sobras + comissão.
- **Franquia usada** = soma do valor sem tarifa dos bolões inseridos entre 05:00 e 23:00.

Modos de coleta: **Normal** (o dia todo: contagens a cada 60 s; varredura completa a cada 5-10 min
por concurso) e **Abertura** (T0 − 1 min até T0 + 60 min; **5 s até T0 + 30 min** — a janela que conta
como participação — e 15 s até T0 + 60 min; só o concurso recém-aberto). Quando a leitura completa passa
de 5 s, lê só as páginas onde termina a 1ª fila (é lá que entra o 1º bolão de cada lotérica), com uma
leitura completa a cada 60 s. **T0 é por concurso** (`concursos.abre_em`): previsto pela tabela editável
`regras_abertura` (padrão: 45 min depois do sorteio do concurso anterior; sem hora do sorteio, 21:45 ou
11:45 no domingo) e ajustado pela 1ª vez que um bolão do concurso aparece. Nada de horário fixo no código.

Eventos de cada par de snapshots: `bolao_novo` (grava first_seen_at, posição observada e fila),
`venda` (disponíveis diminuíram), `esgotou` (disponíveis = 0 ou sumiu antes do fechamento),
`encerrou` (sobra = disponíveis no último snapshot antes do fechamento), `estorno` (manual).

### Como está implementado (onde e decisões)

| Regra | Onde | Decisão de implementação |
| --- | --- | --- |
| Fila | `core/regras/fila.ts`, `core/eventos/estado.ts` | **Efetiva = `index` da CAIXA (fila observada)** quando vem; a calculada (ordem de first_seen_at na lotérica) é sempre guardada (`fila_calculada`). `fila_observada_entrada` x `fila_observada` revela se a fila é dinâmica |
| Posição atual | `calcularPosicoes` | Escopos normalizados sem acento; cidade qualificada pela UF |
| Posição observada | `posicoesObservadas` | Só quando a fonte declara a ordem da vitrine Brasil. A lista da CAIXA é por cidade do comprador (→ UF → Brasil), então o adaptador real manda `ordemDaVitrine=false` e vale a colocação calculada |
| Escopos da vitrine | `core/fonte/escopos.ts`, `caixa-navegador` (`CAIXA_ESCOPOS`) | Foto real de SP (21/11/2026): cidade do comprador → resto do estado (nova numeração e novo total) → resto do Brasil (presumido). O adaptador numera as páginas globalmente, marca o escopo de cada uma (`PaginaBoloes.escopo`, `haMais`) e só passa da cidade com `CAIXA_ESCOPOS=estado` ou `brasil` (padrão `cidade`) |
| Ordem dentro da fila | `core/regras/ordem-vitrine.ts`, `VITRINE_ORDEM` | **Hipótese plugável**: `fila-chegada` (padrão, SPEC) ou `fila-aleatoria` (a fila define o bloco; dentro dele vale a posição esperada, o meio do bloco). A foto real teve quedas de fila (Mega 41/542) e o número do bolão sem relação com a posição; `pnpm analisar-abertura` decide com uma gravação (Spearman entre posição e chegada na 1ª fila) |
| Calibração real | `core/mercado/referencias.ts` | Foto de SP: % vendido por faixa de preço COM tarifa, bolões por fila, formatos comuns. A simulação vende por essa curva (~36% a 72% da janela na Mega, antes ~70%) e as Sugestões mostram a coluna "Real SP*" |
| Colocação na entrada | `posicoesNaEntrada` (O(n·filas)) e `aplicarLeitura` | Grava observada e calculada (`boloes.pos_entrada_*` e `pos_entrada_calc_*`); a participação usa a observada se houver |
| first_seen_at | `aplicarLeitura` | Instante em que a página com o bolão foi obtida (nunca antes da chegada real). Se a fonte informar a hora de inserção, usa ela |
| Sumiu = esgotou | `aplicarLeitura` | Só em leitura COMPLETA e após 2 leituras completas seguidas sem o bolão; data = 1ª ausência; eventos marcados `inferido` |
| Devolução | `aplicarLeitura` | Evento extra `devolucao` quando disponíveis aumentam (não previsto na SPEC) |
| Bolões MKP: decisão | `core/minha/visibilidade.ts` (`visibilidadeDaPagina`, `amostrasEsgotar`, `chanceDeEsgotar`, `reguaFilas`, `tempoNoAr`), `lib/minha-extras.ts` (`extrasBoloesMkp`, amostras em cache 15 min), `/minha/boloes` | Só bolões à venda. Visibilidade pela página na UF: zona quente ≤ 2, visível ≤ 5, pouca visibilidade depois (alerta no topo). Chance de esgotar = parte dos 40 bolões mais parecidos (% vendido mais próximo na MESMA fração da janela, mesma faixa de cota se houver ≥ 15) dos concursos fechados da modalidade nos últimos 30 dias que esgotaram; < 10 parecidos = sem estimativa; os que já tinham esgotado naquela altura não entram. Régua: páginas de cada fila (vitrine Brasil, só à venda) e as páginas dos seus bolões |
| Financeiro: período | `core/minha/financeiro-calendario.ts` (`calendarioFinanceiro`, `destaquesFinanceiro`, `validarCorrecaoSobra`), migração 0021 (`boloes.sobra_corrigida`), `lib/minha.ts` (`corrigirSobra`, `fechamentosParaConferir`), `/api/minha/boloes/{id}/sobra`, `/minha/financeiro` | Calendário seg..dom do período com o resultado por dia do sorteio (cor pela intensidade); melhor/pior dia (com 1 dia só não há pior); formato mais usado (sem estornados). Sobra corrigida à mão (cotas "em pagamento" no fechamento): 0 ≤ n ≤ cotas da internet, só em bolão encerrado; vale no lugar de `sobra_final` em tudo que lê `carregarBoloes` (financeiro, conferência); o coletor nunca mexe; vazio volta à leitura. "Imprimir resumo" = impressão do navegador sem menu, abas e formulários |
| Financeiro | `core/regras/financeiro.ts` | Tarifa por cota **truncada** em centavos (portal: 20,16 → 7,05; impressos 5 × 4,32 → 7,55) ou a informada pela fonte (a tarifa é "até 35%": na foto de SP, 33,60 → 11,75 em vez de 11,76); resíduo da última cota em `valorDasApostas`. Balcão conta como vendida, gera tarifa e libera comissão; estornado zera tudo |
| Break-even | `breakEvenGrupo` | Em cotas que ainda faltam e em % do total, somando o grupo (ex.: seus bolões de uma loteria). Guloso: a 1ª cota de um bolão sem vendas também libera a comissão dele |
| Franquia | `core/regras/franquia.ts` | Janela [05:00, 23:00) em SP; estornados NÃO contam (regra confirmada pelo Gabriel em 22/11/2026) |
| Plano de coleta | `core/coleta/plano.ts` | Slots alinhados a T0 − 1 min; tarefa só sai quando o slot avança; atrasos não acumulam (slot perdido é contado) |
| Estratégia de leitura | `core/coleta/estrategia.ts` + `lerPaginas` | Completa enquanto couber em 5 s; senão só a borda da 1ª fila (+1 página), completa a cada 60 s; `coletas.estrategia` registra qual foi |
| T0 por concurso | `core/coleta/calendario.ts`, tabela `regras_abertura` | `preverAbertura` pelas regras ativas (menor prioridade primeiro); `ajustarT0` = minuto cheio do 1º bolão se o concurso foi visto vazio até 5 min antes e a previsão errou por mais de 2 min; T0 manual nunca muda (`abre_em_origem`, `abre_em_previsto`) |
| Snapshots | `aplicarLeitura` + `snapshots_bolao` | Grava linha do bolão novo, do que mudou, do que sumiu (`presente=false`) e keyframe de todos a cada 10 min; cada leitura fica em `coletas` |
| Mercado | `core/mercado/agregar.ts` | `mercado_minuto` por concurso, UF e 'BR' (total) |
| Monitoramento MKP | `core/mercado/vitrine.ts` (`retratoMercado`, `serieMercado`) | Bolão = entrada + mudanças de cotas (snapshots_bolao) + saída. Venda = queda de disponíveis; sumir = esgotar (vende o resto); no fechamento o resto sai sem venda. Ticket médio = valor base médio da cota à venda; Δ 5 min no intervalo (t − 5 min, t]; ritmo = cotas vendidas por minuto nos últimos 15 min. Retrato = o mesmo cálculo num instante passado; concurso fechado mostra o último retrato antes do fechamento |
| Filas MKP | `core/mercado/filas.ts` (`resumoFilasMercado`) | Ordem da vitrine (fila, entrada); páginas de cada fila só com os que estão à venda; "mais vende" = maior % vendido com ≥ 3 bolões; faixas de cota (a, b] com "sobra relativa" à faixa mais barata |
| Previsão de fechamento | `core/mercado/previsao.ts` | Na MESMA fração da janela (abertura → fechamento), os k = 8 concursos fechados mais parecidos da modalidade (log de bolões e R$ inseridos, % vendido; +0,5 se outro dia da semana); sobra = à venda agora x mediana de (sobra final / à venda na fração); faixa de 80% = percentis 10 e 90. Mínimo para zerar = à venda / horas até fechar. Backtest dos últimos 16 só com concursos fechados antes de cada um (no simulado: erro mediano 2-4%, faixa acerta 56-89%) |
| Sugestões | `core/sugestoes/otimizador.ts` | Opção = formato (jogos x dezenas) + cotas; cota = custo dos jogos / cotas. Amostras = fração vendida de bolões ENCERRADOS iguais na UF (≥ 12), senão mesma faixa de preço e cotas entre metade e o dobro na UF, senão no Brasil. Lucro calculado por amostra (tarifa truncada + comissão − sobra) → esperado, chance de prejuízo (risco baixo ≤ 15% < médio ≤ 35% < alto), P10/P90. Franquia do dia: peso = procura da UF no mesmo dia da semana x lucro por R$; teto de 25% da procura por loteria; formato = maior lucro TOTAL dentro do valor alocado, preferindo risco baixo/médio (alto só se for o único, com aviso) |
| Planejamento da abertura | `core/minha/planejamento-abertura.ts` (`concorrenciaPorDiaSemana`, `planejamentoAbertura`), `lib/minha.ts` (`posicaoMinha`), `/minha/posicao` | Concorrência = média de lotéricas da UF que entram por abertura em cada dia da semana (8 semanas) ÷ média dos dias: < 75% baixa, < 100% média, < 125% alta, senão muito alta. Página típica = mediana da página na UF do seu 1º bolão (30 dias). Franquia na abertura: seguro = mediana do valor da 1ª hora nas aberturas que venderam ≥ 80%; arriscado = P90 do valor nas que venderam ≥ 60% (nunca abaixo do seguro); ambos limitados à franquia; < 5 aberturas suas com resultado = usa as da UF. Aviso da próxima abertura (`proximaAbertura`) com a concorrência do dia |
| Simulador de posição | `core/abertura/simulador-posicao.ts` | Posição se o 1º bolão entrar x s depois de T0 = 1 + outras lotéricas do escopo cujo 1º bolão chegou antes (a 1ª fila é a ordem de chegada), refeito em cada abertura do mesmo dia da semana nas últimas 8 semanas: mediana, P10/P90, chance da pág. 1 e o último segundo com 50% e 80% de chance |
| Cronômetro | `proximaAbertura`, `ordenarFilaPreMontada`, `components/Cronometro.tsx` | T0 pelo horário padrão (21:45; domingo 11:45), alerta 2 min antes com som e notificação; fila pré-montada só no aparelho (localStorage), do mais valioso para o menos; placar = Ao vivo com a sua lotérica em destaque |
| Site público | `core/site/site.ts`, `apps/web/lib/site.ts`, migração 0006 | Config: tabela `sites` > `RADAR_SITES` (JSON) > padrão das lojas do dono (slug do nome); slugs não podem ser rotas do painel. Cota mostrada COM tarifa; chance = soma das chances dos jogos (tabelas oficiais). Carrinho manda o pedido pelo WhatsApp; "Comprar na CAIXA" = link público `#/bolao-caixa/{código}`. Métricas em `site_eventos` com id ANÔNIMO do navegador (sem IP nem dado pessoal). Na simulação, os jogos são de demonstração (marcados) |
| Artes | `apps/web/lib/artes.ts`, `lib/artes-dados.ts`, `/api/artes/{tipo}` | Resultado (último do banco; sem banco, a Mega 3.088 real), bolões disponíveis (do site), premiado e "Saiu aqui!" (maior prêmio da Conferência em 30 dias; sem prêmio, demonstração marcada em `x-dados`). Design próprio, marca = nome, WhatsApp, Instagram, endereço |
| Calendário | `core/calendario/sorteios.ts` | Dias de `MODALIDADES.diasSorteio` (páginas oficiais), 21h (domingo 11h), abertura 45 min depois; Loteca: aviso de apostas até sábado 14h; 31/12 = Mega da Virada às 20h. Referência: feriados mudam datas |
| Calendário: números e especiais | `core/calendario/especiais.ts` (`REFERENCIAS_CONCURSO`, `numeroProjetado`, `especialDoConcurso`, `sorteiosNumerados`, `proximosSorteios`), `lib/calendario.ts` (`referenciasConcursos`), `/calendario`, arte `semana` | Número do concurso PROJETADO contando os dias de sorteio da tabela a partir do concurso conhecido mais próximo (banco: o último de cada loteria com data; sem banco: resultados oficiais de 17-19/11/2026); feriados podem deslocar (aviso na tela). Especiais: Mega de final 0 ou 5 (prêmio reforçado) e Mega da Virada. Próximos 7 dias na tela e como imagem (Satori) |
| Simulador de bolões | `core/simulador/bolao.ts` (`LIMITES_BOLAO`, `simularBolao`) | Limites oficiais do Bolão CAIXA por modalidade e nº de números (bolão e cota mínimos, cotas e jogos máximos, +Milionária até R$ 83.160, Loteca a partir de 3 duplos); cota mínima da linha = max(cota mínima, valor de 1 jogo / cotas máximas). Cota truncada no centavo, resíduo na última. Lotomania: página sem limites de bolão |
| Simulador: acertos e dezenas | `core/simulador/acertos.ts` (`premiosPorAcertos`, `sugerirJogos`), `/simulador` | Jogo com n números acertando h: C(h, j) x C(n − h, s − j) apostas simples com j acertos em cada faixa paga (`FAIXAS_NUMEROS`); +Milionária fora (depende dos trevos). Sugerir dezenas = jogos diferentes, aleatórios (semente na URL para "sortear de novo"), com o aviso de que não muda a chance. A franquia já estava no simulador |
| Loteca | `core/loteca/marcacao.ts` | Odds sem margem (normaliza 1/odd); sem odds, Elo + mando (65) + forma, empate 28% x exp(−(dr/400)²). Melhor marcação = programação dinâmica exata maximizando a chance dos 14; as 38 combinações de duplos/triplos do volante (aposta R$ 2) |
| Formatos e dezenas | `core/mercado/formatos.ts` (`formatosMaisUsados`, `boloesPorUf`, `dezenasMaisMarcadas`), `lib/mercado.ts` (`painelMegaDaVirada`, `formatosDaModalidade`), `/mega-da-virada`, `/loteca` | Formato = código jogos-números-cotas; bolões, lotéricas, cota base média, % vendido (cotas vendidas / colocadas, estimado pelas leituras) e participação; filtro por UF. Mega da Virada: formatos, tabela por UF (bolões, lotéricas, R$, % vendido, formato top) e dezenas mais marcadas numa AMOSTRA (`bolao_jogos` dos bolões lidos; só com banco, até 20 mil jogos; cada jogo conta a dezena uma vez). Loteca: formatos dos últimos 90 dias |
| Ficha da lotérica | `core/mercado/estatisticas.ts` (`fichaLoterica`, `evolucaoMensal`, `rankingNoConcurso`), `lib/mercado.ts` (`fichaDaLoterica`; `historico(de, ate, codigo)` só da loja) | Terceiros: tudo conta como internet (o balcão não aparece); lucro só dos concursos encerrados; comparação = mediana das lotéricas da cidade e da UF. Evolução: 6 meses (vazios incluídos) com R$ colocado, variação vs. mês anterior, % vendido e lucro. Concursos especiais (a Virada atual e, com banco, os `concursos.especial` dos últimos ~2 anos): colocação pelo R$ colocado (valor base; empate = mais bolões) na cidade, UF e Brasil |
| Resultado oficial | `core/conferencia/resultado.ts`, `apps/worker/src/fontes/resultados-caixa.ts` | API pública `servicebus2.caixa.gov.br/portaldeloterias/api/{modalidade}/{concurso}` (formato conferido em 21/11/2026 com JSON real de 9 modalidades; Super Sete deu erro 500 na CAIXA e tem fixture sintética). Guarda trevos, Time do Coração, Mês da Sorte e os 14 jogos da Loteca (migração 0005); o JSON bruto vai sem os bytes nulos que a CAIXA manda (`brutoParaGuardar`, o jsonb recusa). O coletor busca a cada 10 min os concursos sorteados sem resultado |
| Conferência | `core/conferencia/premios.ts` | Aposta múltipla = todas as apostas simples nela. "k de N": C(h, j) x C(n − h, k − j); +Milionária x C(g, i) x C(t − g, 2 − i) pelos trevos que a faixa aceita; Super Sete e Loteca pelo polinômio ∏(acertou ? x + m − 1 : m); Time do Coração e Mês da Sorte pagam cada aposta simples com o time/mês; Dupla Sena separa os sorteios pela repetição da faixa (as descrições são iguais). Jogo sem a marcação necessária vira aviso, nunca prêmio chutado. Seu prêmio = prêmio / cotas x cotas que sobraram |
| Conferência: filtros | `core/minha/filtro-conferencia.ts` (`filtrarConferencia`, `lerMostrar`, `lerOrdem`, `lerPeriodo`), `/minha/conferencia` | Períodos 7/30/90/180/365 dias; mostrar todos / premiados / com prêmio para a loja; loteria; busca sem acento por loteria, concurso, formato e faixa (todas as palavras); ordem por data, prêmio, prêmio da loja ou acertos. Os totais do topo são do período inteiro |
| Probabilidade | `core/conferencia/probabilidade.ts` | Chance de cada faixa por jogo = hipergeométrica de acertar exatamente j (igual às tabelas oficiais de Mega, Quina, Lotofácil, Dupla Sena por sorteio, Lotomania, Timemania, Dia de Sorte, +Milionária e Super Sete); Loteca no critério da CAIXA (número esperado de apostas simples premiadas). Testes copiam as tabelas oficiais (`test/conferencia-oficial.test.ts`), inclusive a de quantidade de prêmios do Dia de Sorte (Mês de Sorte = 1 por aposta simples) e da Loteca |
| Início | `app/(painel)/page.tsx`, `lib/inicio.ts`, `core/minha/resumo-vitrine.ts` | Sua loja HOJE (bolões inseridos hoje em SP): com banco = Bolões MKP (internet + balcão); sem banco = `resumoDaLojaNaVitrine` (estimativa só internet, marcada). Mercado agora, sorteios do dia, próxima abertura com contagem, checklist do site, Mega da Virada nos últimos 60 dias, atalhos, Raio-X |
| Status do coletor | `core/coleta/saude.ts` (`saudeDoColetor`), `/status`, `/api/status`, `components/moldura/StatusLeitura.tsx` | Leitura = coleta sem erro e tipo ≠ 'abertura'; ok ≤ 5 min < atrasado ≤ 30 min < parado; buraco = > 5 min entre leituras (ou da última até agora); por hora pelo fim da coleta. O topo confere `/api/status?resumo=1` a cada 30 s (o layout não é refeito ao navegar); simulação = "sem coletor" |
| Bolões abertos | `core/mercado/vitrine-agora.ts` (`vitrineAgora`), `lib/mercado.ts` (`vitrineAbertos`, `abertosDaLoterica`), `/mercado/vitrine`, página da lotérica | À venda em t (disponíveis > 0), ordem e colocação de `calcularPosicoes` sobre a vitrine inteira do concurso; filtros (região, lotérica, cota base) não mudam a colocação; 30 por página. Bolões MKP sem banco (simulação/demo) = os bolões da loja na vitrine agora (`boloesMkpPelaVitrine`, sem balcão/estorno, aviso na tela) |
| Pixel e domínio próprio | migração 0013, `core/site/site.ts` (`normalizarPixelMeta`, `normalizarTagGoogle`, `normalizarDominio`), `components/site/Consentimento.tsx`, `lib/site-dominio.ts`, `middleware.ts`, `/api/site/dominio`, Caddy `on_demand_tls` | Pixel da Meta e tag do Google só carregam depois do "Aceitar" do visitante (escolha no navegador; clique no WhatsApp = Contact/generate_lead). Domínio próprio: o porteiro reescreve `/` do domínio para `/{slug}` (só o site e `/api/site`, `/api/artes`; o resto volta para `/`), canônico = o domínio; o Caddy pede certificado só se `/api/site/dominio?domain=` responder 200 (cadastrado) |
| Concorrência por local | `core/raio-x/concorrencia.ts` (`concorrenciaPorLocal`), `lib/mercado.ts` (`concorrencia`), `/concorrencia` | O "mapa" sem coordenadas: bairro numa cidade (sem bairro = "Bairro não informado") ou cidade numa UF; participações no período, ativas/total, atraso mediano, % pág. 1 da UF, líder (mais aberturas, empate menor atraso) e bolões abertos agora (R$ base × disponíveis) |
| Adesivo e compartilhar | `lib/artes.ts` (`arteAdesivo`, tipo `adesivo`), `components/CompartilharArte.tsx` | Adesivo "Bolões aqui" com o QR do site (domínio próprio > RADAR_SITE_URL/slug > exemplo marcado como demonstração). Compartilhar = Web Share API com o PNG (no celular abre Instagram/WhatsApp; no computador baixa); postagem automática por API da Meta não foi feita (exige app aprovado e conta comercial) |
| Letra e loja do menu | `core/preferencias/letra.ts` (`proximoTamanhoLetra`, `lojaAtual`), `components/moldura/{AlternarLetra,LojaDoMenu}.tsx`, `lib/modo.ts` (`CHAVE_LETRA` no script antes da 1ª pintura), `globals.css` | Botão A+ no topo: normal → grande (112,5%) → maior (125%) no `html[data-letra]` (tudo em rem acompanha); escolha no navegador. Loja atual no menu lateral: URL (?loja=) > a guardada no navegador > a 1ª; nas telas /minha sem ?loja= aplica a escolhida; "+ adicionar outra lotérica" → /equipe#lojas (quem pode abrir Equipe) |
| Modo resumo | `components/moldura/AlternarVisao.tsx`, `.so-analista` em `globals.css` | `html[data-visao=resumo]` esconde os blocos marcados `.so-analista` (tabelas de detalhe do Mercado, Raio-X do Início); escolha no navegador, aplicada antes da 1ª pintura |
| Mídias: story, balcão, por data | `lib/artes.ts` (`arteStoryBolao` 1080 x 1920, `arteBalcao` em 3 estilos, `arteAmanha`, `artePremiado` com `jogosEmDestaque`), `lib/artes-dados.ts` (`OpcoesArte`), `/api/artes/{tipo}`, `/minha/midias` | Story: um bolão à venda (`&bolao=`), selo 18+, barra de cotas vendidas, sorteio e prêmio estimado do concurso. Balcão: dados digitados pelo dono, cota = `simularBolao` + tarifa (bolão fora das regras = 400). Resultado por data (`&data=`: aquele dia ou o último antes); Mídias lista os 7 últimos dias com sorteio. "Corre amanhã" = calendário + `dataProximoConcurso`/`valorEstimadoProximoConcurso` do último resultado. Premiado: até 3 jogos com os acertados em destaque. Satori: nunca `padding` na raiz (soma ao tamanho e corta o fim); o tamanho do PNG sai do `style` da raiz |
| Etiquetas | `core/midias/etiquetas.ts` (`MODELOS_FOLHA`, `posicoesEtiquetas`, `limitarAjuste`), `app/(impressao)/minha/midias/etiquetas` (layout sem a casca), `components/BotaoImprimir.tsx`, `@media print` em `globals.css` | Folhas de 25,4 mm: A4 3 x 11 (63,5 mm) e Carta 3 x 10 (66,7 mm), medidas em mm; começar na etiqueta nº (folha já usada), quantidade e ajuste ±10 mm da impressora; página de teste com os contornos. Conteúdo: cota de bolão (recibo), contato com QR do site (`?o=qr`) ou texto livre. PDF = imprimir do navegador em tamanho real (`@page` sem margem); a folha tem altura 0 na impressão para não sair 2ª página |
| Vai zerar? | `core/mercado/vai-zerar.ts` (`avaliarZerar`), `lib/mercado.ts` (`vaiZerar`), `/mercado/vai-zerar` | Sobre a previsão por parecidos: ainda cedo < 25% da janela; chance de zerar = parecidos em que razão de sobra × à venda agora < 0,5 cota; deve zerar ≥ 70% (ou faixa toda 0) → bom para abrir; deve sobrar ≤ 30% e mínimo > 0 → evitar se sobra > 30% do R$; senão com cuidado; firme a partir de 50% da janela |
| Tamanho e horário que vendem | `core/mercado/tamanho-horario.ts` (`tamanhoQueVende`, `horarioDeVenda`), `lib/mercado.ts` (`historicoDeVenda`, cache 10 min), `/mercado/vai-zerar` | Só concursos FECHADOS da modalidade. Tamanho: últimos 30 dias por faixa de cota base (até 10, 10-25, 25-50, 50-100, >100): % vendido, % que esgotou, sobra em R$; "vende mais" = maior % vendido com ≥ 5 bolões. Horário: últimos 8, vendas (queda de disponíveis; sumir antes de fechar = vendeu o resto) nas 24 h antes do fechamento, média por concurso, hora do relógio de SP do concurso mais recente; 3 horas mais fortes |
| Site: visitante | `core/site/jogo-visitante.ts` (`palpite`, `conferirJogoVisitante`), `core/site/site.ts` (`normalizarCnpj`, `linkComoChegar`), migração 0014, `components/site/{PortaIdade,PalpiteSorte,ConfiraJogo}.tsx`, `lib/site.ts` (`ultimosResultados`, `premiadosDaLoja`) | +18 pergunta ao visitante (resposta no navegador; o coletor NUNCA responde isso). Confira = aposta simples, 1º sorteio, contra o último resultado do banco (sem banco: Mega 3.088 real). Palpite = números aleatórios com aviso. Premiados = Conferência 90 dias (só com banco; nada inventado). Rodapé: razão social + CNPJ (DV conferido), reserva pelo WhatsApp só vale após confirmação da loja, +18 |
| Site: opções da loja | `core/site/opcoes.ts` (`normalizarFaixaHorario`, `estadoDaLoja`, `canaisDeVenda`, `normalizarAviso`, `boloesVisiveis`, `normalizarOrigem`), migração 0018, `lib/site.ts` (`salvarBoloesDoSite`, `salvarLogo`, `logoDoSite`, `tipoDaImagem`), `/api/minha/site` (`acao` = dados/boloes/logo), `/api/site/{slug}/logo` | Forma de venda: ambos / só WhatsApp (sem número vale a CAIXA) / só CAIXA. Aviso em destaque: 1 linha, sem HTML, até 240. Horário seg-sex, sáb, dom/feriados ("HH:MM-HH:MM" ou "fechado"; o texto livre antigo vale se vazios) → "aberto agora" no fuso de SP e `openingHours` no schema.org. Site em pausa (`publicado=false`): só nome + WhatsApp, `noindex`, fora do sitemap. Bolões: esconder todos ou um a um (ids em `boloes_ocultos`; vale também na API pública). Logo: PNG/JPEG/WebP até 300 KB, tipo conferido pela assinatura do arquivo, no topo do site, na prévia do link e no rodapé das artes (WebP só no site). Origem: `?o=wa|ig|fb|tt|g|qr|yt|em` vai junto da visita (sessionStorage da aba), métricas por origem em Meu site |
| Saiu aqui! | `core/conferencia/ganhadores.ts` (`lerGanhadoresOficiais`, `ganhadoresDaLoterica`, `premiosSaiuAqui`), migração 0019, `lib/site.ts` (`saiuAquiDaLoja`), site público, arte `saiu-aqui` | Lista oficial = `listaMunicipioUFGanhadores` do JSON do resultado (guardado em `resultados.bruto`). Só atribui à loja com mesma UF, mesma cidade e nome da unidade que bate (sem "lotérica/loterias/casa/ltda"; um contém o outro, ≥ 4 letras); canal eletrônico e nome vazio (o mais comum) nunca contam. Junta os bolões premiados da Conferência; mesmo concurso uma vez (vale a lista oficial); prazo 0/7/15/30/60/90 dias por site (padrão 30). Valor = rateio da faixa × ganhadores |
| Site: aviso de bolão novo | `core/site/avisos-visitantes.ts` (`avisoParaVisitantes`), migração 0020 (`site_inscricoes`, `sites.avisos_visitantes`, `visitantes_avisados_em`), `packages/avisos/visitantes.ts` (`avisarVisitantes`, worker a cada 5 min), `/api/site/{slug}/inscricao`, `public/sw-site.js`, `components/site/AvisoBolaoNovo.tsx` | Web Push ANÔNIMO (só endpoint e chaves; nada pessoal). SW próprio do site com escopo `/{slug}` (ou `/` no domínio próprio; fora do matcher do porteiro). Novo = entrou depois do último aviso do site (no 1º, últimas 3 h), à venda, não escondido. 1 aviso agrupado por site a cada 3 h, nunca entre 22h e 8h de SP (acumula para o próximo); 404/410 apaga a inscrição. A loja liga/desliga em Meu site (vê quantos inscritos) |
| Bolão de balcão (reserva) | `core/site/balcao.ts` (`validarBolaoBalcao`, `bolaoBalcaoNoSite`), migração 0015, `lib/balcao.ts`, `/api/minha/balcao`, Meu site, site público | Só Bolão CAIXA REGISTRADO NO TERMINAL (declaração obrigatória; check no banco) e dentro dos limites do simulador; o site só reserva pelo WhatsApp (cota vale após a confirmação da loja, pagamento na loja); sai do site 1 h antes do sorteio ou sem cotas. Bolão informal: nunca (permissionária só presta serviços autorizados pela CAIXA) |
| Comunicados | `core/contas/comunicados.ts` (`ehAdmin`, `validarComunicado`, `comunicadoNovo`), migração 0016, `lib/comunicados.ts`, `/comunicados`, `/api/comunicados` | Mural manual: admin = e-mail em `RADAR_ADMINS` publica direto e modera (publicar/recusar/apagar); quem está logado envia material (fica pendente); link só https; selo "novo" 7 dias. Nunca robô no portal de parceiros |
| QR do site | `components/QrDoSite.tsx` (lib `qrcode`) | SVG gerado no servidor (ou no navegador, na demo) para `RADAR_SITE_URL/slug`; baixa em SVG |
| Indicação | `core/planos/planos.ts` (`gerarCodigoIndicacao`, `aplicarRecompensaIndicacao`), migração 0017, `lib/planos/indicacao.ts`, `/planos`, `/cadastro?indicacao=` | Código de 8 letras por conta (sem I/O/0/1); o cadastro pelo link liga a conta nova a quem indicou (1 indicação por conta, nunca a própria). No 1º pagamento confirmado da indicada (webhook do Asaas), quem indicou ganha 1 mês, uma vez só (`recompensada_em` reivindicado no banco): no teste soma ao teste, pago soma ao pago, Grátis vira Pro por 1 mês; cortesia não muda. Sem corrente nem grupo fechado (decisão de 30/11/2026) |
| Estorno | `apps/web/lib/minha.ts` (`marcarEstorno`) | Só o usuário marca/desmarca (evento `estorno`); o coletor nunca desfaz |
| Contas e login | `core/contas/permissoes.ts`, `apps/web/lib/contas/*`, `middleware.ts`, migração 0007 | `RADAR_AUTH` (padrão: postgres com DATABASE_URL, senão desligado = painel aberto como antes). Link mágico (15 min, uso único, 5 por hora) ou senha (scrypt; só depois de confirmar o e-mail; 10 tentativas/15 min). Tokens e sessão: banco guarda só o SHA-256; cookie httpOnly SameSite=Lax; POST com Origin de outro site = 403. O middleware (runtime Node) valida a sessão, aplica a permissão da tela (`classificarRota`) e passa o contexto no cabeçalho interno `x-radar-contexto` (o do navegador é descartado); `contexto()` lê nas páginas e `minhasLotericas()` passa a ser as lojas da conta |
| Alertas | `core/notificacoes/alertas.ts`, `packages/avisos/gerar.ts`, migração 0008 | Monitorada entrou na abertura = 1º bolão em [T0, T0 + 30 min]; resumo semanal = segunda 08:00 SP (até 12 h depois), semana anterior; vendas agrupadas por loja e rodada (chave = maior id do evento); encerramento até 2 h depois; "vai zerar" = restantes / vendas da última hora <= horas até fechar, mantido 45 min (estado em memória no worker); resultado para todos; prêmio = conferência do bolão com o resultado novo. Central recebe tudo que a pessoa pode ver (tela da categoria + loja do colaborador); push só nos aparelhos cuja preferência aceita (`aparelhoAceita`); 404/410 desativa o aparelho |
| Alertas novos | `core/notificacoes/alertas.ts` (`acompanharPagina`, `alertaMudouPagina`, `alertaPrimeiraPosicao`, `sinalForteZerar`, `alertaZerarForte`, `alertaPremioOficial`, `naAba`), `packages/avisos/gerar.ts` (`posicoes` a cada 5 min, `zerarMercado`, lista oficial em `resultadosEPremios`), `/notificacoes` | Categoria `pagina`: 1ª posição do bolão (chave por bolão, até 15 min depois de entrar) e "mudou de página" na cidade/UF/Brasil (`calcularPosicoes` sobre a vitrine à venda; compara com o último aviso; no máx. 1 a cada 30 min por bolão; estado em memória). "Vai zerar" do MERCADO: só com 1 a 3 h para fechar, ritmo da última hora acaba o que está à venda em ≤ 70% do tempo, mantido 20 min, 1 por concurso (contas com Bolões MKP). Prêmio pela lista oficial (`ganhadoresDaLoterica`) = categoria `premio` com `valor`; preferência por aparelho `premioMinimo` (0 = todos) e `paginas`. Central com abas: todas / vendas (venda, zerar, página) / resultados (resultado, prêmio) / encerrados / avisos |
| PWA e push | `apps/web/app/manifest.ts`, `public/sw.js`, `components/PushAparelho.tsx`, `/notificacoes`, `/monitoradas` | Service worker sem cache de dados (só página "sem conexão"); push com `tag` = chave; preferências POR APARELHO (cada inscrição); chaves VAPID só no ambiente. Sem worker (simulação), `sincronizarAlertasSimulados` gera os alertas na hora com as mesmas funções |
| Planos | `core/planos/planos.ts`, `lib/planos/*`, `/planos`, migração 0009 | Grátis ⊂ Pro ⊂ Pro+ ⊂ Gestão (telas e limites de lojas, pessoas e monitoradas; preços PROVISÓRIOS). Conta nova = teste de 14 dias com tudo (conta sem assinatura conta o teste da criação). Plano efetivo: cortesia > pago (pago_ate) > teste > atrasado com 5 dias de tolerância > Grátis. Assinar no teste = 1º vencimento no fim do teste. Telas fora do plano: `ctx.bloqueadas` → /planos?tela= (colaborador: /sem-permissao?motivo=plano; API 402). `RADAR_PLANOS=livre` desliga |
| Cobrança (Asaas) | `lib/planos/asaas.ts`, `/api/webhooks/asaas` | SÓ sandbox (`api-sandbox.asaas.com/v3`; chave `$aact_prod_` recusada); sem `ASAAS_API_KEY` = Asaas simulado. Cliente (CPF/CNPJ validado), assinatura MONTHLY PIX ou CREDIT_CARD (cartão digitado no Asaas), Pix QR. Webhook: token `asaas-access-token` = `ASAAS_WEBHOOK_TOKEN` (comparação em tempo constante), evento gravado uma vez (`webhooks_asaas.chave`), PAYMENT_CONFIRMED/RECEIVED = pago até vencimento + 1 mês, OVERDUE = atrasada, REFUNDED/CHARGEBACK = cai, SUBSCRIPTION_DELETED = cancelada (vale o já pago); responde 200 mesmo em evento ignorado |
| Gestão da loja | `core/gestao/gestao.ts`, `apps/web/lib/gestao/*`, `/gestao/*`, migração 0010 | Registros por tipo em `gestao_registros` (jsonb; `chave` única p/ fechamento por caixa e dia). Fechamento: esperado = troco + entradas − saídas − sangrias + suprimentos; quebra = contado − esperado (tolerância R$ 0,50). Cofre (numerário, quase todo da CAIXA) = sangrias − suprimentos − recolhimentos + entregas do carro-forte, SEPARADO do dinheiro da lotérica. Fluxo de caixa e DRE só com receitas/despesas da lotérica (regime de caixa); quebras entram no DRE. Despesa fixa paga = lançamento com `despesaFixaId`. Fiados: só nome e telefone do cliente da loja (apagáveis); cobrança do dia = vencidos até hoje, cobrados hoje por último; link wa.me com a mensagem. Colaborador só nas lojas liberadas; "todas" consolida |
| API pública e WordPress | `app/api/publica/v1/[recurso]`, `lib/contas/chaves-api.ts`, migração 0011, `integracoes/wordpress` | Chave por conta (`rl_…`, só o SHA-256 no banco; criar/revogar em Equipe; sem contas vale `RADAR_API_CHAVE`), `Authorization: Bearer`, 120/min. Recursos: conta, raio-x (qualquer lotérica), ranking, boloes (só lojas da conta). Código da lotérica: primeiro como veio, depois normalizado. Plugin: transients + cópia de reserva quando a API cai. iframe: CSP `frame-ancestors 'self'` em tudo; o site público (rota "desconhecida") também nas origens de `RADAR_EMBED_ORIGENS` |
| Produção | `deploy/hostinger-vps`, Dockerfiles (`apps/web`, `apps/worker`, `packages/db` = migrate), `.github/workflows/imagens.yml` | Imagens no GHCR a cada push (latest + SHA); o job `teste` sobe o compose e confere HTTPS, aviso e VAPID. `migrate` (`packages/db/iniciar.ts`) roda antes de web/worker: migrações, chaves VAPID geradas e guardadas em `config_sistema` (migração 0012) se o ambiente não trouxer, `SEED_DEMO=true` grava o seed uma vez; com `FONTE=caixa-*` (ou `SEED_DEMO=limpar`) apaga os fictícios (`limparDadosDeOrigem`: origens `seed` e `simulacao`; a abertura simulada do worker agora tem origem `simulacao` e recomeça a cada partida). Aviso "dados simulados" = `FONTE` de teste na web ou concursos fictícios. Worker toca `/tmp/radar-worker-vivo` (healthcheck). Caddy com Caddyfile gerado no `command`; backup = serviço com pg_dump -Fc diário no volume (14 dias); restaurar recria o banco (o `--clean` falha com as partições). Build atrás de proxy: `--secret id=ca` opcional |
| Demo na raiz | `.github/workflows/site-demo.yml`, `apps/demo/scripts/htaccess.sh`, `apps/demo/app/not-found.tsx` | Build com basePath vazio, force push num branch órfão `site-demo` (1 commit) para a Hostinger publicar com auto-deploy; `.htaccess` sem `<If>` (LiteSpeed): /rota → /rota/ (301), 404.html próprio, `_next/static` 1 ano imutável (`.htaccess` na pasta), HTML/dados revalidados |
| Equipe | `lib/contas/equipe.ts`, `/equipe` | Responsável (1 por conta, transferível) vê tudo; sócio tudo menos o plano e gerencia colaboradores; colaborador só as telas e lojas marcadas (nunca equipe/plano). Convite 7 dias, aceitar cria a pessoa (o token prova o e-mail) |
| Código da lotérica | `core/dominio/loterica.ts` | Forma canônica = campo `loterica` do JSON (`2894`); aceita `21.002894-7`, `210028947`, `002894`. `RADAR_MINHA_LOTERICA` = várias lojas (`código=Nome`, separadas por vírgula); com contas, as lojas vêm da conta. Coli Loterias (São Paulo/SP) = 2894, franquia R$ 8.000 |

## Raio-X de Abertura: definições (SPEC)

- **Abertura**: janela de um concurso novo, de T0 (`concursos.abre_em`) até T0 + 60 min; uma noite
  pode ter várias (uma por modalidade); mostrar por modalidade e consolidado por dia.
- **Participou**: ao menos 1 bolão com first_seen_at entre T0 e T0 + 30 min (configurável).
- **Horário de entrada**: first_seen_at do 1º bolão; atraso = segundos desde T0.
- **Colocação**: posição desse 1º bolão no momento em que entrou, nos 3 escopos, com a página.
- **Semana**: segunda a domingo, fuso America/Sao_Paulo.

Métricas: aberturas na semana (participações / aberturas ocorridas); dias que abriu; hora do 1º
bolão; atraso mediano; melhor colocação (mín. pos_uf); colocação mediana; % na página 1; volume na
1ª hora (n_boloes_1h, valor_1h); resultado (% vendido e sobra); tendência (semana atual × média das
4 anteriores); chance de abrir amanhã (frequência naquele dia da semana nas últimas 8 semanas).

Precisão: com leitura a cada 5 s o erro máximo é 5 s; empates na mesma leitura usam a ordem da
fonte e ficam marcados. O histórico só começa quando o coletor entrar no ar.

### Como está implementado

| Item | Onde | Decisão |
| --- | --- | --- |
| Participação | `core/abertura/participacao.ts` | Intervalos fechados [T0, T0+30 min] e [T0, T0+60 min]; estornados não contam; `sobra` em R$ (valor base) só depois do encerramento |
| Job de fim de janela | `core/coleta/plano.ts` (tarefa `abertura`) + `apps/worker/src/coletor.ts` | Em T0 + 60 min grava `aberturas`/`abertura_participacoes` (substitui); no encerramento recalcula com a sobra |
| Consulta-base | `apps/worker/test/postgres.int.test.ts` | Agrupar por `l.id` além do nome: só por nome (como no exemplo da SPEC) junta lotéricas homônimas |
| Métricas semanais | `core/raio-x/semanal.ts` (`metricasSemanais`) | Escopo selecionável (default UF); medianas = `percentile_cont(0.5)` |
| Grade (tela 1) | `gradeSemanal` | 7 colunas seg..dom; com modalidade "todas" a célula mostra a MELHOR colocação do dia (empate: menor atraso); faixas pag1 / pag2-3 / pag4+ |
| Tendência | `tendencia` | Semana atual (pode ser parcial, sinalizado) × média das 4 anteriores |
| Chance de abrir | `chanceDeAbrir` | Só conta semanas em que houve abertura naquele dia da semana |
| Ranking (tela 4) | `core/raio-x/ranking.ts` | Critérios: mais aberturas, mais rápida (atraso mediano), mais pág. 1 |
| Comparar (tela 3) | `compararLotericas` | Até 6 lotéricas; "primeiro do dia" = menor atraso, empate pela colocação |
| Ao vivo (tela 5) | `ordemDeChegada` | Ordem por primeiro_em; filtro por UF/cidade |
| Elite e Top (`/elite`) | `core/raio-x/elite.ts` (`listasEliteTop`), `lib/mercado.ts` (`listasElite`) | Noite = aberturas do dia sem a Loteca, T0 = a mais cedo; abriu = bolão em [T0, T0 + 2 h]; também conta (com *) a noite com 90% da franquia usada antes do T0 (limite estimado = max(R$ 8.000, maior uso diário em 30 dias)); últimas 7 noites encerradas até as 06:00 ("refeitas toda manhã"); Elite = 7/7, Top ≥ 4/7; franquia média que resta e fila média por modalidade |

## Questões em aberto (decidir com o dono do produto)

Decididas em 21/11/2026: conta DEDICADA (`FONTE=caixa-navegador` + `CAIXA_CONTA_DEDICADA=true`) e, sem
conta, links públicos das lotéricas monitoradas (`FONTE=caixa-links`); break-even pela fórmula, em cotas e %;
5 s até T0 + 30 min; balcão gera tarifa; T0 por concurso com regras editáveis.
Decidida em 22/11/2026: bolão estornado NÃO conta na franquia.

Ainda abertas:
1. **Fila estática x dinâmica**: o `index` da CAIXA é guardado na entrada e a cada leitura; os dados vão responder.
2. Escopo da lista: a foto de SP confirmou cidade → resto do estado; falta ver se depois vem o resto do Brasil.
3. Preços e dias de sorteio em `core/dominio/modalidades.ts` conferidos nas páginas oficiais (21/11/2026);
   a Lotofácil não informa os dias na página (mantido seg a sáb). Horário de fechamento das cotas ainda é referência.
4. Formato dos jogos no detalhe do bolão do MKP para trevos, Time do Coração, Mês da Sorte, colunas do Super
   Sete e palpites da Loteca (o adaptador aceita os nomes prováveis; sem eles a faixa fica como aviso).
5. Super Sete: formato do resultado presumido (a API da CAIXA deu erro 500); trocar a fixture por um JSON real.
6. **Ordem dentro da fila** (chegada x aleatória): gravar uma abertura e rodar `pnpm analisar-abertura`; ajustar `VITRINE_ORDEM`.
7. Como verificar que a lotérica cadastrada é mesmo de quem cadastrou (hoje fica "não verificada").
8. Preços e limites dos planos (provisórios) e quando liberar o Asaas de produção.
