# Regras de negócio

Status:
- **CONFIRMADA**: decidida pelo dono do produto ou vista no portal ou em fonte oficial.
- **INFERIDA**: deduzida de observação ou de referência, ainda sem confirmação. Pode ser usada, mas a interface
  avisa que é estimativa.
- **PENDENTE**: não se sabe. Nunca vira regra financeira.

Onde cada regra está no código: tabela "Como está implementado" do `CLAUDE.md`. Atualizado em 02/12/2026.

## Financeiro do bolão

| Regra | Status | Fonte | Código |
| --- | --- | --- | --- |
| Tarifa de serviço = até 35% sobre o valor base, só nas cotas vendidas (internet e balcão) | CONFIRMADA | Dono (SPEC, prompt v2); portal mostra `valorTarifaServico` | `core/regras/financeiro.ts` |
| Tarifa por cota **truncada** no centavo (20,16 → 7,05; 5 × 4,32 → 7,55); quando o portal informa a tarifa, vale a dele (33,60 → 11,75) | CONFIRMADA | Observado no portal (21/11/2026) | idem |
| Comissão = 8,61% sobre as apostas dos bolões que venderam ao menos 1 cota, paga pela CAIXA | CONFIRMADA | Dono (SPEC, prompt v2) | idem |
| Sobra = cotas não vendidas até o fechamento × valor da aposta por cota | CONFIRMADA | Dono | idem |
| Cota impressa no balcão conta como vendida: gera tarifa, libera a comissão, não vira sobra | CONFIRMADA | Dono (21/11/2026) | idem |
| Lucro = tarifa − sobras + comissão | CONFIRMADA | Dono | idem |
| Bolão estornado zera tudo, fica escondido e pode ser desfeito; só a pessoa marca | CONFIRMADA | Dono | `lib/minha.ts` (`marcarEstorno`) |
| Break-even = cotas que faltam vender (e % do total) para o lucro do grupo chegar a zero; a 1ª cota de um bolão sem venda também libera a comissão dele | CONFIRMADA (fórmula decidida em 21/11/2026) | Dono | `breakEvenGrupo` |
| Break-even **sem** comissão (só a tarifa paga a sobra) | CONFIRMADA | Prompt v2 | `detalheDoBolao` |
| Sobra corrigida à mão (cotas "em pagamento" no fechamento) | CONFIRMADA | Pedido do dono | `validarCorrecaoSobra` |
| "Cota reservada aguardando confirmação" como evento | PENDENTE | Prompt v2; o campo não aparece na vitrine lida | — |

## Franquia diária

| Regra | Status | Fonte | Código |
| --- | --- | --- | --- |
| Teto em R$ por dia, sobre o valor **sem tarifa** | CONFIRMADA | Dono | `core/regras/franquia.ts` |
| Vale até 23:00 (horário de São Paulo) | CONFIRMADA | Dono (prompt v2) | idem |
| Início da janela às 05:00 | INFERIDA | SPEC | idem |
| Bolão estornado **não** conta | CONFIRMADA | Dono (22/11/2026, repetido no prompt v2) | idem |
| Cotas impressas no balcão **não** entram: só as colocadas na internet | CONFIRMADA | Prompt v2; confirmado pelo dono em 02/12/2026 ("faça tudo") | `franquiaUsada` (`cotasDigitais`) |
| O que se usa durante o dia sai da franquia da abertura | CONFIRMADA | Dono (prompt v2); é consequência do teto diário | `franquia livre` nas Sugestões e na Posição |
| Limite por loja editável (padrão R$ 8.000) | CONFIRMADA | Dono | `lojas.franquia_limite`, `RADAR_FRANQUIA_LIMITE` |

## Prêmios

| Regra | Status | Fonte | Código |
| --- | --- | --- | --- |
| Prêmio da loja = prêmio total ÷ cotas totais × cotas que sobraram com a lotérica | CONFIRMADA | Dono | `core/conferencia/premios.ts` |
| Faixas e chances de cada loteria | CONFIRMADA | Tabelas oficiais (testes copiam as tabelas) | `core/conferencia/probabilidade.ts` |
| "Saiu aqui!" só com mesma UF, cidade e nome da unidade batendo na lista oficial; canal eletrônico nunca conta | CONFIRMADA (regra própria e conservadora) | `listaMunicipioUFGanhadores` do resultado oficial | `core/conferencia/ganhadores.ts` |

## Vitrine, filas e abertura

| Regra | Status | Fonte | Código |
| --- | --- | --- | --- |
| 30 bolões por página; página = teto(posição / 30) | CONFIRMADA | Portal | `core/regras` |
| O 1º bolão de cada lotérica forma a 1ª fila, o 2º a 2ª; a 1ª fila aparece inteira antes da 2ª | CONFIRMADA | Portal (`index`) | `core/regras/fila.ts` |
| Dentro da fila vale a ordem de chegada | INFERIDA (hipótese plugável `VITRINE_ORDEM`) | SPEC; a foto real mostrou quedas de fila | `core/regras/ordem-vitrine.ts` |
| A lista é por cidade do comprador → resto da UF → resto do Brasil | CONFIRMADA até a UF; Brasil INFERIDO | Foto real de SP (21/11/2026) | `core/fonte/escopos.ts` |
| Hora de entrada do bolão = 1ª leitura em que aparece (o portal não informa) | INFERIDA (erro ≤ intervalo de leitura) | Portal | `aplicarLeitura` |
| Sumiu da vitrine = esgotou, só depois de 2 leituras completas sem ele | INFERIDA (eventos marcados `inferido`) | Regra própria | `aplicarLeitura` |
| Abertura 21:45 (domingo 11:45) = 45 min depois do sorteio; T0 por concurso, ajustado pelo 1º bolão visto | INFERIDA, corrigida pela observação | SPEC, calendário oficial | `core/coleta/calendario.ts` |
| Participou da abertura = 1 bolão em [T0, T0 + 30 min] | CONFIRMADA | SPEC | `core/abertura/participacao.ts` |

## Previsões e sugestões (estimativas; a tela sempre avisa)

| Regra | Status | Fonte | Código |
| --- | --- | --- | --- |
| Previsão de sobra pelos 8 concursos fechados mais parecidos, na mesma fração da janela; backtest dos últimos 16 exibido na tela | INFERIDA (modelo próprio com backtest) | — | `core/mercado/previsao.ts` |
| Sinal "Vai zerar?": bom para abrir ≥ 70% de chance de zerar; evitar quando deve sobrar > 30% do R$ | INFERIDA (limiares próprios, documentados na tela e configuráveis em `RADAR_LIMITES_ZERAR`) | — | `core/mercado/vai-zerar.ts` |
| Alerta "pode zerar" só com a previsão mantida 45 min seguidos e nas 6 h finais (seus bolões e mercado) | CONFIRMADA | Prompt v2 | `core/notificacoes/alertas.ts`, `RADAR_LIMITES_ZERAR` |
| Prêmio do próximo concurso informado à mão vale só até a CAIXA publicar o estimado | CONFIRMADA | Prompt v2 | `core/mercado/premio.ts` |
| Sugestões a partir dos bolões encerrados das últimas 3 semanas na UF; 3 opções (barato, médio, alto) | CONFIRMADA (prompt v2; a janela padrão já é de 21 dias) | Prompt v2 | `core/sugestoes` |

## Simulador

| Regra | Status | Fonte | Código |
| --- | --- | --- | --- |
| Taxa de serviço de 35% sobre a cota | CONFIRMADA como teto ("até 35%", CAIXA; 03/12/2026). O simulador usa o teto; a tarifa real de cada bolão vem da vitrine | Prompt v2, CAIXA | `core/simulador/bolao.ts` |
| Cota mínima, cotas e bolão mínimos e máximos por loteria; até 10 jogos por recibo | CONFIRMADA | Páginas oficiais (21/11/2026) | `LIMITES_BOLAO` |

- INFERIDA (04/12/2026): o cadastro de bolão novo acaba 75 min antes do fechamento das cotas do concurso (`prazoDeCadastro`, configurável em `RADAR_LIMITES_ZERAR.cadastroMin`). Confirmar no portal na 1ª sessão real.
- INFERIDA (04/12/2026): Loteria Federal sorteia quarta à noite e domingo às 11h (o sábado passou para domingo em jul/2026); só aparece no calendário (não tem Bolão CAIXA no Marketplace).
