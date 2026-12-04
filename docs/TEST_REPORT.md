# Relatório de testes

Atualizado em 04/12/2026. Rodar tudo (a integração com banco precisa de um Postgres local):

```bash
pnpm typecheck
```

```bash
DATABASE_URL_TESTE=postgres://postgres@localhost:5432/postgres pnpm test --concurrency=1
```

```bash
E2E_URL=http://localhost:3000 E2E_LINK_CMD="./deploy/computador/radar.sh link" NODE_PATH=apps/worker/node_modules node e2e/fluxos.e2e.cjs
```

## Resultado da última execução (04/12/2026)

| Pacote | Testes | O que cobre |
| --- | ---: | --- |
| `@radar/core` | 524 | Regras puras: fila, posição, página, franquia (sem balcão e estorno), financeiro em centavos inteiros (tarifa truncada, comissão, sobra, lucro, break-even com e sem comissão, zerados e arredondamento), conferência de prêmios contra as tabelas oficiais, previsão e backtest, Vai zerar e limites configuráveis, alertas (45 min, 6 h finais, mudança de padrão, acertou X de Y, arte pronta, fiados a cobrar), sugestões, Raio-X, concorrentes por distância, aprovação de lotérica, auditoria, prêmio informado, site, gestão, próximos concursos especiais, abriu rápido no mês, "foi útil?" dos comunicados, Federal no calendário, prazo de cadastro do bolão, preparo por faixa de página, caça de campos no JSON bruto da CAIXA, previsão minuto a minuto, Elite/Top com franquia que resta hoje, anexo dos comunicados, capacidade da varredura do modo normal, trilha própria do vídeo, vídeo de destaque (valor contando, detalhes e chamada) |
| `@radar/web` | 116 | Rotas e telas com memória e Postgres: contas (cadastro, link, senha com regravação do hash, convites, papéis, aprovação de lotérica, auditoria, exclusão LGPD), Minha lotérica (bolões, detalhe, franquia, financeiro, conferência, estorno, sobra), localizações, prêmio informado, mercado, site, API pública, gestão, planos |
| `@radar/worker` | 32 | Coletor contra um portal falso: paginação, escopos, sessão expirada, bloqueio, fim de janela, Postgres |
| `@radar/db` | 13 | Migrações 0001 a 0028 e espelho Drizzle, partições e retenção, exclusão de contas |
| `@radar/avisos` | 6 | Gerador de alertas no Postgres (abertura, vendas, resultado com "arte pronta" só para quem abre Mídias, "vai zerar" do mercado nas 6 h finais com 45 min, fiados a cobrar 1x por dia às 9h) |
| **Total** | **691** | Todos passando; `pnpm typecheck` sem erros |

## Ponta a ponta (Playwright)

`e2e/fluxos.e2e.cjs` abre o sistema completo num navegador de verdade: cadastro, entrada pelo link do e-mail, 23
telas (título, sem erro no navegador), detalhe de um bolão, a localização da loja em Concorrentes por distância, a
Atividade da conta em Equipe e 3 telas no celular (sem rolagem lateral).

Rodada local em 02/12/2026 contra o kit `deploy/computador` com as imagens do commit: a 1ª rodada achou 2 bugs
reais, corrigidos no mesmo dia:

1. Erro de hidratação do React em telas com o indicador "Leitura há N s" e o "última HH:MM:SS" do Vai zerar: o
   texto que depende do relógio mudava entre o servidor e o navegador.
2. Rolagem lateral no Início no celular: as tabelas dentro da grade não encolhiam.

## CI (GitHub Actions)

| Workflow | O que testa |
| --- | --- |
| `imagens.yml` › `teste` | Sobe o compose do VPS com as imagens do commit: HTTPS, aviso de dados simulados, chave VAPID, 6 serviços no ar |
| `imagens.yml` › `teste-computador` | Sobe o kit do computador pelo `radar.sh`, confere o `radar.ps1` (sintaxe, BOM, CRLF), cadastro + link + backup e roda o **e2e com Playwright** |
| `pages.yml`, `site-demo.yml` | Build da demonstração estática (as mesmas telas no navegador) |
| `pacotes.yml` | Zips da demo, do plugin WordPress e do kit do computador |

## O que os testes ainda não cobrem

- Coleta real no portal da CAIXA (bloqueada até a leitura dos termos de uso; o adaptador é testado contra um portal
  falso com as respostas observadas).
- Conferência em paralelo com os números da operação real por uma semana (critério do MVP).
- `radar.ps1` num Windows de verdade (testado no PowerShell 7 com Docker).

## Verificação de layout (04/12/2026)

Script de apoio (fora do repositório, rodado contra `next dev` com a simulação): abre 33 rotas no Chromium a 1360 px
e a 390 px e lista texto cortado (`scrollWidth > clientWidth` em `.truncate` e nos indicadores) e rolagem lateral
da página. Achou rolagem lateral no celular em 5 telas e números cortados na Mega da Virada; depois das correções,
sobram só cortes intencionais (legendas longas das ilustrações de `/conheca`).

