# Estado do projeto (fonte de continuidade)

Atualizado em 02/12/2026, ao receber o "prompt mestre v2". Estados: não iniciado, em implementação, implementado,
testado (testes automáticos passando), validado (conferido com dados reais) e bloqueado.

O sistema já existia quando o prompt v2 chegou: a maior parte dos módulos M1 a M7 está implementada e testada,
mas **nada está validado**, porque a coleta real ainda não rodou (Fase 0 abaixo). Este arquivo mapeia o prompt
contra o código e lista o que falta, sem refazer o que já está pronto. Decisões de arquitetura em
[`DECISIONS.md`](DECISIONS.md); regras com status em [`BUSINESS_RULES.md`](BUSINESS_RULES.md); limitações em
[`KNOWN_LIMITATIONS.md`](KNOWN_LIMITATIONS.md). O detalhe de cada regra implementada continua no `CLAUDE.md`.

## Fase 0 (portão): **bloqueada nos termos de uso**

[`collector/FEASIBILITY.md`](collector/FEASIBILITY.md): viável com limites. A lista geral exige login (resolvido
em 21/11/2026 com conta dedicada, login feito por uma pessoa). Os **termos de uso ainda não foram lidos**: o
portal recusa acesso de fora do Brasil. Uma pessoa precisa salvar o texto em PDF. Até lá, a coleta real fica
desligada.

## Módulos

| Módulo | Estado | Onde | Falta |
| --- | --- | --- | --- |
| M1 Coletor e histórico | testado; **bloqueado** para dados reais (Fase 0) | `apps/worker`, `packages/core/coleta`, `packages/core/eventos`, `packages/db` (snapshots particionados por dia, retenção de 90 dias), `/status` | 7 dias seguidos no VPS ou no computador; medir o ritmo real numa abertura gravada |
| M2 Minha lotérica | testado | `/minha/boloes`, `/minha/financeiro`, `/minha/conferencia`, `/minha/posicao`, `packages/core/minha`, `packages/core/regras`, `packages/core/conferencia` | G1 aprovação da lotérica por um administrador; G2 franquia sem as cotas do balcão (confirmar); G3 tela de detalhe do bolão |
| M3 Raio-X de concorrentes | testado | `/`, `/comparar`, `/ranking`, `/ao-vivo`, `/concorrencia`, `/elite`, `/monitoradas`, ficha em `/estatisticas/lotericas/[codigo]`, `packages/core/raio-x` | G4 alerta de mudança de padrão; G5 escolher por raio (precisa de coordenadas); G6 tempo para esgotar na ficha |
| M4 Monitoramento e "Vai zerar?" | testado | `/mercado`, `/mercado/vai-zerar`, `/minha/sugestoes`, `packages/core/mercado` (previsão com backtest exibido na tela), alertas em `packages/avisos` | G7 alerta "pode zerar" até 6 h antes do fechamento; G8 limiares configuráveis; G9 prêmio do próximo concurso editável |
| M5 Estatísticas e filas | testado | `/mercado/filas`, `/estatisticas`, `/mega-da-virada`, ficha da lotérica | G6 ranking OFICIAL da CAIXA nos especiais (fonte desconhecida; hoje é a colocação estimada pelo R$ colocado) |
| M6 Mídias e site | testado | `apps/web/lib/artes.ts`, `/minha/midias`, `/minha/site`, `app/(site)/[slug]` | Artes saem sob demanda (sempre com o último resultado); aviso "arte pronta" depois do sorteio é opcional |
| M7 Apoio | testado | `/calendario`, `/simulador`, `/notificacoes`, `/equipe`, `/planos` | Taxa de 35% do simulador a conferir no manual de produtos vigente |
| Fora do escopo do prompt (gestão da loja) | testado | `/gestao/*` | Já tinha sido pedido antes; fica como está |
| Segurança | testado | `apps/web/lib/contas`, `middleware.ts` | G11 trilha de auditoria; G11b custo do hash de senha (ver DECISIONS D2) |
| Testes | testado | ~600 testes (vitest: 444 no core, 102 na web, mais worker, banco e avisos), integração com Postgres, CI sobe os dois compose | G12 e2e com Playwright na aplicação |
| Documentação | em implementação | `docs/` | G15 `DATA_MODEL.md`, `API_SPECIFICATION.md` (OpenAPI), `PERMISSION_MATRIX.md`, `TEST_REPORT.md`, `DEPLOYMENT_GUIDE.md`, `collector/OPERATIONS.md` |

## Lacunas (fazer depois da aprovação da Fase 0)

| # | Lacuna | Tipo | Precisa de decisão? |
| --- | --- | --- | --- |
| G1 | Vínculo da lotérica pelo código CAIXA com **aprovação manual** por um administrador (hoje fica "não verificada") | Regra nova | Não: o prompt v2 decidiu |
| G2 | Franquia: cotas impressas no balcão não entram (hoje entram as cotas totais do bolão) | Regra financeira | **Sim**: confirmar com o Gabriel (BUSINESS_RULES) |
| G3 | Detalhe do bolão: cotas internet/balcão/à venda, break-even com e sem comissão, cota com e sem tarifa, tarifa, comissão, recebido, dezenas, eventos com hora, taxa de sobra da faixa de preço | Tela | Não ("cota reservada aguardando confirmação" não aparece na vitrine: fica PENDENTE) |
| G4 | Alerta quando um concorrente muda de padrão (ex.: começou a abrir na terça) | Regra nova + alerta | Não |
| G5 | Concorrentes por raio a partir da minha lotérica | Dados | **Sim**: de onde vêm as coordenadas (geocodificar endereços num serviço externo) |
| G6 | Ficha: tempo para esgotar; ranking oficial dos especiais | Regra nova / fonte | Tempo: não. Ranking oficial: **sim** (fonte) |
| G7 | "Pode zerar" só com a previsão mantida 45 min, até 6 h antes do fechamento | Ajuste de alerta | Não |
| G8 | Limiares do "Vai zerar?" configuráveis (hoje constantes documentadas) | Configuração | Não |
| G9 | Prêmio do próximo concurso editável até sair o rateio oficial | Tela + dado | Não |
| G11 | Trilha de auditoria (login, troca de senha, equipe, plano, exclusão, estorno) | Segurança | Não |
| G11b | Custo do hash de senha abaixo do recomendado (scrypt N=2^14; subir para 2^17 ou Argon2id, regravando no próximo login) | Segurança | Não |
| G12 | e2e com Playwright nas telas principais | Teste | Não |
| G13 | Dinheiro sem ponto flutuante no domínio | Arquitetura | Ver DECISIONS (proposta: centavos inteiros nas funções financeiras) |
| G15 | Documentos que faltam | Documentação | Não |

## Critérios do MVP (M1 a M3)

| Critério | Estado |
| --- | --- |
| Coletor 7 dias seguidos no VPS com histórico íntegro e painel de saúde | Painel pronto; **bloqueado** na Fase 0 |
| As duas lotéricas com bolões, financeiro, conferência e posição batendo com o que o dono vê, por 1 semana | Telas prontas; depende da coleta real e da conferência em paralelo |
| Raio-X com 10 ou mais concorrentes da região | Telas prontas; depende da coleta real |
| Cálculos financeiros com testes (zerados, arredondamento, estorno, franquia) | Testado (`packages/core/test`) |
| Instalação e deploy documentados, limitações registradas | `deploy/hostinger-vps/LEIAME.md`, `deploy/computador/LEIAME.md`, `docs/producao.md`, `KNOWN_LIMITATIONS.md` |

## Última tarefa concluída

Fase 0 escrita (`collector/FEASIBILITY.md`) e este mapa (02/12/2026). Antes: kit de uso próprio no computador
(`deploy/computador`, 01/12/2026).

## Próxima tarefa

1. **Gabriel**: salvar os termos de uso do portal em PDF (FEASIBILITY, item 2), aprovar a Fase 0 e responder G2, G5 e G6.
2. Depois da aprovação: G11b, G1, G3, G4, G7, G8, G9, G11 (nessa ordem), com teste em cada um; G12 e G15 em paralelo.
