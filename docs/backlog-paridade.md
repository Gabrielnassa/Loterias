# Backlog de paridade de funções (30/11/2026)

Origem: levantamento de funções feito pelo Gabriel na própria conta (29/11/2026). O relatório e os prints NÃO vão
para o git (repositório público; têm dados da loja e telas de terceiros). Aqui ficam só as FUNÇÕES, descritas com
as nossas palavras. Regra do projeto: reproduzir funções, nunca marca, textos, artes ou código; nada do Radar chama
serviços do concorrente.

Legenda: [x] feito, [ ] a fazer, [?] depende de decisão do Gabriel. Ordem = valor para a lotérica.

## 1. Vai zerar? (painel de decisão por loteria)
- [x] Tela `/mercado/vai-zerar`: por concurso à venda, veredito (deve zerar / em aberto / deve sobrar / ainda cedo),
      maturidade da previsão, recomendação para abrir bolão (bom / com cuidado / evitar), % do R$ que deve sobrar,
      chance de zerar, faixa de sobra, prazo de cadastro, quando olhar de novo. Regra pura no core + teste.
- [~] "Tamanho que vende": hoje mostra a sobra por faixa de cota nos concursos parecidos (dentro de cada card); falta a
      visão dos últimos 30 dias por faixa (até 10, 10–25, 25–50, 50–100, >100).
- [ ] "Horário de venda": venda por hora nas 24 h antes do fechamento (últimos 8 concursos), horas mais fortes.
- [x] Histórico de acerto da previsão (backtest mostrado em cada card).

## 2. Site público da lotérica
- [ ] Porta de entrada +18 (o visitante confirma; guardado no navegador). Nunca automatizar isso no coletor.
- [ ] "Confira seu jogo": último resultado de cada loteria e o visitante digita os números para ver os acertos.
- [ ] "Como chegar" (link de mapa pelo endereço), forma de venda (WhatsApp, CAIXA ou ambos), aviso em destaque,
      horário estruturado (seg–sex, sáb, dom/feriado), razão social/CNPJ no rodapé.
- [ ] Bolões premiados da loja no site (liga/desliga) e destaque "Saiu aqui!" por prazo (7/15/30/60/90 dias).
- [ ] Topo com resumo (bolões à venda, cotas livres, maior prêmio) e contagem regressiva do próximo sorteio.
- [ ] Origem das visitas por link rastreado (`?o=wa`, `?o=ig`, `?o=fb`) nas métricas (sem IP, sem robôs).
- [ ] Esconder/mostrar bolões no site (um a um ou todos); ligar/desligar o site.
- [ ] Aviso de bolão novo por push para visitantes (agrupado, no máx. 1 a cada 3 h, nunca entre 22 h e 8 h).
- [ ] Logo da lotérica (upload) usado no site e nas artes.
- [?] "Bolão da casa" (vendido fora da CAIXA, pelo WhatsApp): confirmar se é permitido para lotérica antes de fazer.
- [?] Palpite aleatório ("raspadinha" de números): fácil, mas confirmar se o Gabriel quer (jogo de azar no site).

## 3. Mídias
- [ ] Arte por bolão à venda (formato story 1080x1920): loteria, concurso, sorteio, prêmio, jogos, cota, cotas
      restantes com barra, marca da loja, selo 18+.
- [ ] Impressão de etiquetas (PDF): folhas A4 e Carta de etiquetas 25,4 mm (modelos comuns de papelaria), com página
      de teste de alinhamento; textos próprios.
- [ ] Gerador de arte de bolão de balcão: o dono digita loteria, concurso, jogos, cotas e valor; 3 estilos próprios.
- [ ] Premiados com os jogos do bolão e os números acertados em destaque.
- [ ] Mídias de resultado do dia com filtro por data (últimos 7 dias de sorteio) e "corre amanhã" (prêmios estimados).
- [?] Arte a partir da foto do bilhete (OCR) e vídeos animados: avaliar custo/benefício.

## 4. Minha lotérica
- [ ] Bolões MKP: chance de esgotar por bolão, alerta de pouca visibilidade (página alta), régua de páginas por fila
      com "zona quente" (págs. 1–2), tempo no ar.
- [ ] Financeiro: calendário do período com resultado por dia, melhor/pior dia, formato mais usado, maiores lucros e
      prejuízos, "resumo para imprimir", correção manual de cotas "em pagamento" no fechamento.
- [ ] Conferência: filtros (premiados / seu prêmio / todos), busca, ordenação, períodos longos.
- [ ] Abertura (planejamento): página típica dos seus bolões na abertura (mediana 30 dias) e quanto da franquia usar
      na abertura, modo seguro x arriscado.
- [ ] Posição na abertura: concorrência por dia da semana (baixa…muito alta) e aviso da próxima abertura.

## 5. Notificações
- [ ] Seu bolão mudou de página na vitrine (cidade/UF/Brasil; no máx. 1 a cada 30 min por bolão) e "primeira
      posição" logo depois de cadastrar.
- [ ] "Vai zerar" sinal forte (a partir de ~3 h antes do fechamento, ainda no prazo de cadastro).
- [ ] Prêmio na sua lotérica (lista oficial de ganhadores), com valor mínimo configurável.
- [ ] Abas na central: todas / vendas / resultados / encerrados / avisos.

## 6. Estatísticas e calendário
- [ ] Ficha da lotérica: evolução mês a mês, ranking nos concursos especiais (cidade/UF/Brasil).
- [ ] Mega da Virada: dezenas mais marcadas (amostra), formatos mais colocados, por UF.
- [ ] Calendário: concursos especiais (finais 0/5 da Mega etc.), próximos 7 dias, salvar como imagem.
- [ ] Simulador: franquia, sugerir dezenas, prêmios a receber por nº de acertos.
- [ ] Loteca: formatos mais usados no MKP (90 dias).

## 7. Conta e geral
- [ ] Excluir minha conta (LGPD): bloqueio imediato, exclusão em até 30 dias.
- [ ] Seletor da lotérica atual no menu lateral e "adicionar outra lotérica".
- [ ] Botão de tamanho da letra.
- [ ] Ajuda/aulas com textos próprios (instalar como app, ligar notificações, vender pelo site, usar as mídias).
- [?] Comunicados da CAIXA: precisa de fonte pública ou mural mantido por alguém (decisão).
- [?] Convites em corrente (3 → 2 → 1) e "grupo fechado": decisão de negócio (hoje: teste de 14 dias).
- [?] Chat de suporte com assistente: decisão (quem atende?).

Nota: o levantamento cita franquia de R$ 4.000 como padrão do concorrente; no Radar a Coli usa R$ 8.000 (cada loja tem
o seu limite em Equipe). Break-even "8,6%" do levantamento é a comissão (já corrigido na nossa SPEC).
