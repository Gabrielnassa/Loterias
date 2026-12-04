# Estado do projeto (fonte de continuidade)

Atualizado em 04/12/2026 (criado em 02/12/2026, ao receber o "prompt mestre v2"). Estados: não iniciado, em implementação, implementado,
testado (testes automáticos passando), validado (conferido com dados reais) e bloqueado.

O sistema já existia quando o prompt v2 chegou: a maior parte dos módulos M1 a M7 está implementada e testada,
mas **nada está validado**, porque a coleta real ainda não rodou (Fase 0 abaixo). Este arquivo mapeia o prompt
contra o código e lista o que falta, sem refazer o que já está pronto. Decisões de arquitetura em
[`DECISIONS.md`](DECISIONS.md); regras com status em [`BUSINESS_RULES.md`](BUSINESS_RULES.md); limitações em
[`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md). O detalhe de cada regra implementada continua no `CLAUDE.md`.

## Fase 0 (portão): **pronto para ligar; a decisão é do dono**

[`collector/FEASIBILITY.md`](collector/FEASIBILITY.md): viável com limites. A lista geral exige login (resolvido
em 21/11/2026 com conta dedicada, login feito por uma pessoa). Os termos gerais da CAIXA (que o portal linka) foram
lidos em 02/12/2026: não falam de robôs nem de coleta, mas a cláusula de direitos sobre o conteúdo é ampla; o portal
não tem `robots.txt`. Em 03/12/2026: o termo próprio do Loterias Online fica em `#/termo-de-uso` (só abre do Brasil;
ainda não lido) e a lotérica já aceitou os termos do Marketplace no Conexão Parceiros ao pôr cotas à venda. Ligar a
coleta real é decisão do dono, na opção 3 do `Radar.bat`; recomendação: ler esses dois termos antes.

## Módulos

| Módulo | Estado | Onde | Falta |
| --- | --- | --- | --- |
| M1 Coletor e histórico | testado; **bloqueado** para dados reais (Fase 0) | `apps/worker`, `packages/core/coleta`, `packages/core/eventos`, `packages/db` (snapshots particionados por dia, retenção de 90 dias), `/status` | 7 dias seguidos no VPS ou no computador; medir o ritmo real numa abertura gravada |
| M2 Minha lotérica | testado | `/minha/boloes`, `/minha/financeiro`, `/minha/conferencia`, `/minha/posicao`, `packages/core/minha`, `packages/core/regras`, `packages/core/conferencia` | G1 aprovação da lotérica por um administrador; G2 franquia sem as cotas do balcão (confirmar); G3 tela de detalhe do bolão |
| M3 Raio-X de concorrentes | testado | `/`, `/comparar`, `/ranking`, `/ao-vivo`, `/concorrencia`, `/concorrencia/raio`, `/elite`, `/monitoradas`, ficha em `/estatisticas/lotericas/[codigo]`, `packages/core/raio-x` | — (G4 e G5 feitos em 02/12) |
| M4 Monitoramento e "Vai zerar?" | testado | `/mercado`, `/mercado/vai-zerar`, `/minha/sugestoes`, `packages/core/mercado` (previsão com backtest exibido na tela), alertas em `packages/avisos` | — (G7, G8 e G9 feitos em 02/12) |
| M5 Estatísticas e filas | testado | `/mercado/filas`, `/estatisticas`, `/mega-da-virada`, ficha da lotérica | — (G6 fechado em 03/12: a CAIXA não publica ranking oficial por lotérica; fica a colocação estimada) |
| M6 Mídias e site | testado | `apps/web/lib/artes.ts`, `/minha/midias`, `/minha/site`, `app/(site)/[slug]` | — (04/12: vídeo do resultado no navegador, galeria de prêmios com link por prêmio e aviso "arte pronta" quando o resultado chega) |
| M7 Apoio | testado | `/calendario`, `/simulador`, `/notificacoes`, `/equipe`, `/planos` | — (tarifa "até 35%" confirmada em 03/12) |
| Fora do escopo do prompt (gestão da loja) | testado | `/gestao/*` | Já tinha sido pedido antes; fica como está |
| Segurança | testado | `apps/web/lib/contas`, `middleware.ts`, auditoria (migração 0027), aprovação de lotérica | — (G1, G11 e G11b feitos em 02/12) |
| Testes | testado | 670 testes (vitest) + e2e com Playwright; integração com Postgres; CI sobe os dois compose e roda o e2e ([`TEST_REPORT.md`](TEST_REPORT.md)) | — |
| Documentação | implementado | `docs/` (todos os documentos do prompt v2, menos o `SYSTEM_INVENTORY.md`, que não veio e fica fora do git) | — |

## Lacunas (fazer depois da aprovação da Fase 0)

| # | Lacuna | Tipo | Precisa de decisão? |
| --- | --- | --- | --- |
| G1 | ✅ 02/12 — Vínculo da lotérica com **aprovação manual** por um administrador (`/admin/lotericas`) | Regra nova | Feito |
| G2 | ✅ 02/12 — Franquia: cotas impressas no balcão não entram | Regra financeira | Feito (confirmado com "faça tudo") |
| G3 | ✅ 02/12 — Detalhe do bolão (`/minha/boloes?bolao=`) | Tela | Feito ("cota reservada" segue PENDENTE: não aparece na vitrine) |
| G4 | ✅ 02/12 — Mudança de padrão do concorrente (página da lotérica + alerta semanal para quem monitora) | Regra nova + alerta | Feito |
| G5 | ✅ 02/12 — Concorrentes por distância (`/concorrencia/raio`): a conta informa a localização (coordenadas ou link do Maps); sem serviço externo, porque a vitrine não traz endereço para geocodificar | Dados | Feito |
| G6 | ✅ 03/12 — Tempo para esgotar já existia; a CAIXA **não publica** ranking oficial de lotéricas nos especiais (procurado em 03/12/2026: só listas de ganhadores e números agregados), então a ficha mantém a colocação estimada pelo R$ colocado, marcada como estimativa | Fonte | Fechado |
| G7 | ✅ 02/12 — "Pode zerar" só com a previsão mantida 45 min e nas 6 h finais (os dois alertas) | Ajuste de alerta | Feito |
| G8 | ✅ 02/12 — Limiares em `RADAR_LIMITES_ZERAR`, explicados na tela | Configuração | Feito |
| G9 | ✅ 02/12 — Prêmio do próximo concurso informado no Panorama até o oficial sair | Tela + dado | Feito |
| G11 | ✅ 02/12 — Trilha de auditoria (Equipe › Atividade da conta) | Segurança | Feito |
| G11b | ✅ 02/12 — scrypt N=2^17, regravado no próximo login | Segurança | Feito |
| G12 | ✅ 02/12 — e2e com Playwright (`e2e/fluxos.e2e.cjs`) no CI contra o sistema completo; achou e corrigiu 2 bugs | Teste | Feito |
| G13 | ✅ 02/12 — Regras financeiras e franquia em centavos inteiros (DECISIONS D3) | Arquitetura | Feito |
| G15 | ✅ 02/12 — `DATA_MODEL`, `API_SPECIFICATION` (OpenAPI da API pública), `PERMISSION_MATRIX`, `TEST_REPORT`, `DEPLOYMENT_GUIDE`, `collector/OPERATIONS` | Documentação | Feito |

## Critérios do MVP (M1 a M3)

| Critério | Estado |
| --- | --- |
| Coletor 7 dias seguidos no VPS com histórico íntegro e painel de saúde | Painel pronto; **bloqueado** na Fase 0 |
| As duas lotéricas com bolões, financeiro, conferência e posição batendo com o que o dono vê, por 1 semana | Telas prontas; depende da coleta real e da conferência em paralelo |
| Raio-X com 10 ou mais concorrentes da região | Telas prontas; depende da coleta real |
| Cálculos financeiros com testes (zerados, arredondamento, estorno, franquia) | Testado (`packages/core/test`) |
| Instalação e deploy documentados, limitações registradas | `deploy/hostinger-vps/LEIAME.md`, `deploy/computador/LEIAME.md`, `docs/producao.md`, `KNOWN_LIMITATIONS.md` |

## Última tarefa concluída

04/12/2026 (sessão 16): a lista do Gabriel (vídeo do resultado, "acertou X de Y" no alerta pode zerar, galeria de
prêmios com link por prêmio, atalhos de período na Conferência, design sem cara de IA em três etapas) e, em
seguida, "continue com os próximos passos": verificação de layout em 33 telas no computador e no celular (rolagem
lateral e números cortados corrigidos), aviso "arte pronta" quando o resultado oficial chega e aviso diário de
fiados a cobrar; por fim, o visual novo do painel (moldura escura com um ícone por tela, mesa escura com fichas
brancas no modo claro, título de cartão com ladrilho) e, com mais fotos de referência, o complemento: cabeçalho
petróleo em cada tela, Início completo (saudação, indicadores da loja agora, pendências, loterias com sigla e barra
na cor delas, sorteiam hoje, mídias prontas, equipe), calendário do mês "abriu rápido?", Calendário em colunas,
Entrar em duas colunas, Comunicados com "foi útil?" (migração 0028) e Curso com progresso. Detalhe em
[`proximos-passos.md`](proximos-passos.md), sessão 16.

No mesmo dia, a comparação completa com o concorrente (relatório do Gabriel, fora do git) virou a seção 9 de
`docs/backlog-paridade.md` e todos os itens de código foram feitos: JSON bruto da 1ª sessão e caça de campos,
coleta do Brasil fora da abertura com medição em Status, ranking oficial pesquisado (não há página pública), prazo de
cadastro, tempo por faixa, prêmio editável no plano, previsão minuto a minuto, Elite/Top com franquia que resta,
aviso de página e som por aparelho, estilos do Monitoramento, anexo nos comunicados (migração 0029), mais fundos do
site (0030), 28 aulas, trilha própria e vídeos do "Saiu aqui!" e do maior bolão da Virada. Ficam com o Gabriel os
[?]: limite de franquia da loja, preços e lojas por plano, OCR, arte por modelo e chat.

## Próxima tarefa

Decisão de 03/12/2026: por enquanto só a demonstração no GitHub Pages, até consolidar a marca (DECISIONS D8).

1. **Gabriel**: quando a marca estiver firme, contratar o VPS da Hostinger no Brasil e seguir
   `deploy/hostinger-vps/LEIAME.md` (ou `docs/producao.md`).
2. **Gabriel**: ler `#/termo-de-uso` (do Brasil) e os termos do Marketplace no Conexão Parceiros; decidir se liga.
3. Ligando, no VPS: conta dedicada, sessão (`preparar-sessao-vnc.sh`), 1ª abertura gravada
   (`pnpm observar-abertura`) e 7 dias de coleta para os critérios do MVP.
