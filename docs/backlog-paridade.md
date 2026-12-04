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
- [x] "Tamanho que vende": últimos 30 dias por faixa de cota (até 10, 10–25, 25–50, 50–100, >100), além da sobra por
      faixa nos concursos parecidos.
- [x] "Horário de venda": venda por hora nas 24 h antes do fechamento (últimos 8 concursos), horas mais fortes.
- [x] Histórico de acerto da previsão (backtest mostrado em cada card).

## 2. Site público da lotérica
- [x] Porta de entrada +18 (o visitante confirma; guardado no navegador). Nunca automatizar isso no coletor.
- [x] "Confira seu jogo": último resultado de cada loteria e o visitante digita os números para ver os acertos.
- [x] "Como chegar" (link de mapa pelo endereço) e rodapé legal (razão social, CNPJ, permissionária, reserva, +18).
- [x] Forma de venda (WhatsApp, CAIXA ou ambos), aviso em destaque, horário estruturado (seg–sex, sáb, dom/feriado)
      com "aberto agora".
- [x] Bolões premiados da loja no site (liga/desliga em Meu site; últimos 90 dias da Conferência).
- [x] Destaque "Saiu aqui!" por prazo (7/15/30/60/90 dias) com a lista oficial de ganhadores (só quando a CAIXA traz o
      nome da lotérica) e os bolões premiados da loja.
- [x] Topo com resumo (bolões à venda, cotas livres, maior prêmio) e contagem regressiva do próximo sorteio.
- [x] Origem das visitas por link rastreado (`?o=wa`, `?o=ig`, `?o=fb`) nas métricas (sem IP, sem robôs).
- [x] Esconder/mostrar bolões no site (um a um ou todos); ligar/desligar o site (pausa fora da busca).
- [x] Aviso de bolão novo por push para visitantes (agrupado, no máx. 1 a cada 3 h, nunca entre 22 h e 8 h).
- [x] Logo da lotérica (upload) usado no site, na prévia do link e nas artes.
- [x] Reserva de bolão de BALCÃO (Bolão CAIXA registrado no TFL que não foi para o Marketplace): o site só reserva
      pelo WhatsApp, com o aviso de que a cota só vale depois da confirmação da loja. Bolão informal (fora do terminal):
      NUNCA (a permissionária só presta serviços autorizados pela CAIXA; decisão do Gabriel em 30/11/2026).
- [x] Palpite da sorte (raspar para ver números aleatórios), com aviso de que não aumenta a chance.

## 3. Mídias
- [x] Arte por bolão à venda (formato story 1080x1920): loteria, concurso, sorteio, prêmio, jogos, cota, cotas
      restantes com barra, marca da loja, selo 18+.
- [x] Impressão de etiquetas (PDF): folhas A4 e Carta de etiquetas 25,4 mm (modelos comuns de papelaria), com página
      de teste de alinhamento; textos próprios.
- [x] Gerador de arte de bolão de balcão: o dono digita loteria, concurso, jogos, cotas e valor; 3 estilos próprios.
- [x] Premiados com os jogos do bolão e os números acertados em destaque.
- [x] Mídias de resultado do dia com filtro por data (últimos 7 dias de sorteio) e "corre amanhã" (prêmios estimados).
- [?] Arte a partir da foto do bilhete (OCR) e vídeos animados: avaliar custo/benefício.

## 4. Minha lotérica
- [x] Bolões MKP: chance de esgotar por bolão, alerta de pouca visibilidade (página alta), régua de páginas por fila
      com "zona quente" (págs. 1–2), tempo no ar.
- [x] Financeiro: calendário do período com resultado por dia, melhor/pior dia, formato mais usado, maiores lucros e
      prejuízos, "resumo para imprimir", correção manual de cotas "em pagamento" no fechamento.
- [x] Conferência: filtros (premiados / seu prêmio / todos), busca, ordenação, períodos longos.
- [x] Abertura (planejamento): página típica dos seus bolões na abertura (mediana 30 dias) e quanto da franquia usar
      na abertura, modo seguro x arriscado.
- [x] Posição na abertura: concorrência por dia da semana (baixa…muito alta) e aviso da próxima abertura.

## 5. Notificações
- [x] Seu bolão mudou de página na vitrine (cidade/UF/Brasil; no máx. 1 a cada 30 min por bolão) e "primeira
      posição" logo depois de cadastrar.
- [x] "Vai zerar" sinal forte (a partir de ~3 h antes do fechamento, ainda no prazo de cadastro).
- [x] Prêmio na sua lotérica (lista oficial de ganhadores), com valor mínimo configurável.
- [x] Abas na central: todas / vendas / resultados / encerrados / avisos.

## 6. Estatísticas e calendário
- [x] Ficha da lotérica: evolução mês a mês, ranking nos concursos especiais (cidade/UF/Brasil).
- [x] Mega da Virada: dezenas mais marcadas (amostra), formatos mais colocados, por UF.
- [x] Calendário: concursos especiais (finais 0/5 da Mega etc.), próximos 7 dias, salvar como imagem.
- [x] Simulador: franquia, sugerir dezenas, prêmios a receber por nº de acertos.
- [x] Loteca: formatos mais usados no MKP (90 dias).

## 7. Conta e geral
- [x] Excluir minha conta (LGPD): bloqueio imediato, exclusão em até 30 dias.
- [x] Seletor da lotérica atual no menu lateral e "adicionar outra lotérica".
- [x] Botão de tamanho da letra.
- [x] Ajuda/aulas com textos próprios (instalar como app, ligar notificações, vender pelo site, usar as mídias).
- [x] Comunicados: mural mantido à mão (admin publica; lotéricos enviam material para avaliação). Nunca robô logando
      no portal de parceiros (decisão do Gabriel em 30/11/2026).
- [x] Indicação: 1 mês grátis para quem indicou quando o indicado paga a 1ª mensalidade. Sem corrente nem grupo
      fechado (cadastro aberto + teste de 14 dias).
- [?] Chat de suporte com assistente: decisão (quem atende?).

Nota: o levantamento cita franquia de R$ 4.000 como padrão do concorrente; no Radar a Coli usa R$ 8.000 (cada loja tem
o seu limite em Equipe). Break-even "8,6%" do levantamento é a comissão (já corrigido na nossa SPEC).

## 8. Comparação completa de 01/12/2026 (relatório do Gabriel, fora do git)

O relatório comparou tela por tela. Aqui só as funções que faltavam, com as nossas palavras e na ordem dele.

Bloqueia o lançamento (depende do Gabriel; o código já está pronto para isso):
- [?] Ligar a coleta real: preparar a sessão da conta dedicada, gravar uma abertura (`pnpm observar-abertura`) e
      calibrar a ordem dentro da fila (`pnpm analisar-abertura`); depois 7 dias de coleta conferindo colocações.
- [?] Asaas em produção, SMTP, chaves VAPID e teste de push num celular (`docs/producao.md`).
- [?] Como verificar a titularidade da lotérica no cadastro (questão aberta 7).
- [?] Revisar preços (hoje provisórios em `core/planos/planos.ts`).

Alto valor:
- [x] Sugestões para a franquia de HOJE (o que ainda cabe agora), além de amanhã, com 3 bolões prontos por loteria
      (barato, médio, alto) e "X de Y bolões assim esgotaram" (`core/sugestoes/prontos.ts`, "Sugerir dezenas" no cartão).
- [x] Plano da abertura por faixa de página (pág. 1–2, 3–9, 10+): formato e cota por loteria, franquia livre e
      prêmio do próximo concurso editáveis, base = o que esgotou nas aberturas da cidade (senão UF/Brasil), 45 dias,
      um bolão por loteria (o 1º de cada loja forma a 1ª fila). Feito com franquia livre editável e escopo UF/Brasil;
      o prêmio editável ficou de fora (não muda o formato que mais esgota).
- [x] Vai zerar?: como a previsão mudou ao longo do dia (série refeita em até 6 horários, "firme" ou "ainda mudando").
- [x] Vai zerar?: prazo de cadastro do bolão no card (feito em 04/12 com a regra INFERIDA, seção 9): falta a regra oficial (o horário limite que a CAIXA usa por
      modalidade); hoje o card mostra o fechamento das cotas com contagem.
- [?] Vídeos do resultado e do "Saiu aqui!" e foto do bilhete (OCR): custo/benefício (já estava em avaliação).

Paridade de detalhes:
- [x] Estatísticas: lotéricas "no ciclo" (com bolão no concurso aberto), prêmio e contagem por concurso; retirados x
      esgotados só se a fonte distinguir (hoje sumir = esgotar, inferido; avisado na tela).
- [x] Top 10 por R$ em aberto, receita (tarifa) e lucro MKP, além de inserido/vendido/bolões; "lucro total" com
      impressos não dá para terceiros (o balcão não aparece na vitrine). Calendário de sobras dia a dia na ficha.
- [x] Monitoramento: intervalo de atualização (30 s, 1 min, 5 min) e pausa, "ver só a minha UF", comparação com o
      concurso anterior na mesma altura da janela, gráfico único hora a hora com linhas que ligam e desligam.
- [x] Posição na abertura: filtro por loteria e calendário da página Brasil por loteria.
- [x] Site: escolher qual prêmio destacar (automático, 3 maiores, 7 últimos), foto da fachada, fundo animado próprio
      (ondas, brilho, pontos em CSS; nada copiado; logo "no padrão CAIXA" não: é a marca de outra empresa).
- [x] Mídias: visual da Mega da Virada (arte `virada`: contagem, prêmio estimado, menor cota) e faixa da marca
      configurável (nome e contatos, só o nome, sem faixa; frase opcional).
- [?] Mídias: "use a sua arte como modelo" (copiar layout de uma imagem enviada): avaliar.
- [x] Bolões MKP em cards agrupados por concurso (além da tabela) e lucro do dia no topo.
- [x] Início: próximos prêmios com selo de acumulada, prêmio nos sorteios de hoje, visitas e cliques do site, faixa
      do próximo especial em todas as telas.
- [x] Gestão: extrato (lançamento a lançamento com saldo corrido), tarifação (resultado do Financeiro MKP lançado no
      DRE com um clique, sem duplicar) e caixa central do dia (gavetas + cofre, cartão/Pix, caixas pendentes).
- [x] Simulador: salvar formato (no navegador, com nome, vira atalho); Loteca: compartilhar no WhatsApp, copiar e
      imprimir a marcação.

Suporte e retenção:
- [x] Curso com módulos e progresso (`/ajuda/curso`: 5 módulos, 20 aulas, textos próprios, progresso no navegador).
- [x] Comunicados com arquivos (link), busca e assuntos (já existiam: link https, busca e filtro por assunto).
      A avaliação útil/não útil de cada comunicado ficou de fora.
- [?] Chat de suporte: quem atende (já estava em decisão).

## 9. Comparação completa de 04/12/2026 (relatório do Gabriel, fora do git)

Mesma regra: o PDF e os números da conta da loja NÃO vão para o git. Só as funções, com as nossas palavras, na ordem
de prioridade do relatório. A retomada automática pega os itens [ ] daqui.

Dados e produção (depende do Gabriel):
- [?] Ligar a coleta real (item da seção 8) e, na 1ª sessão, confirmar o limite de franquia da loja do dono (o
      levantamento mostrou um valor diferente do configurado).
- [?] Preços e quantas lojas por plano (seção 8); foto do bilhete (OCR); arte a partir de modelo enviado; chat de
      suporte (quem atende?).

A fazer (código):
- [x] P0 · Gravar o JSON bruto completo da lista e do detalhe do bolão na 1ª sessão real (feito: `CAIXA_GUARDAR_BRUTO` + `pnpm caixa:cacar-campos`; falta rodar na sessão real, que é do Gabriel) (pasta local fora do git,
      nada de dado de apostador) e um comando que procura campos de situação (esgotado / retirado / cancelado),
      cotas impressas, cotas em confirmação e hora de inclusão. Se existirem: migração, `normalizarBolao`, telas.
- [x] P0 · Coleta do Brasil inteiro fora da abertura (feito: `CAIXA_ESCOPOS_NORMAL=brasil` + medição em Status; ligar e medir no VPS é do Gabriel) (`CAIXA_ESCOPOS=brasil` num ritmo de ~1 min) medindo se o VPS
      aguenta; dentro da abertura continua só o concurso recém-aberto.
- [x] P0 · Ranking dos concursos especiais (pesquisado em 04/12: não há página pública; fica a colocação estimada; ver `docs/fonte-caixa.md`): procurar se a CAIXA publica a classificação por arrecadação numa página
      pública (`docs/fonte-caixa.md`); se só existir no portal de parceiros, continua sem (não logar lá).
- [x] P1 · Vai zerar?: prazo de cadastro do bolão por modalidade (padrão 1 h 15 antes do fechamento das cotas,
      configurável; regra INFERIDA até a 1ª sessão real confirmar), com contagem regressiva.
- [x] P1 · Plano da abertura: tempo típico até o bolão entrar em cada faixa de página (1–2, 3–9, 10+) com o aviso
      "deixe o bolão pronto antes" quando a faixa exige entrar em segundos.
- [x] P1 · Plano da abertura: prêmio do próximo concurso editável (reusa o prêmio informado; o oficial vence e a
      tela marca "atualizado").
- [x] P1 · Vai zerar?: previsão minuto a minuto (últimos 10–15 min, um valor por minuto, "firme" ou "mudando").
- [x] P1 · Monitoramento: painel Elite/Top com a franquia média que ainda resta hoje e a fila média por lotérica de
      cada grupo, com seletor de dia (45 dias).
- [x] P1 · Franquia usada hoje por qualquer lotérica (soma do valor sem tarifa dos bolões inseridos na janela),
      na ficha da lotérica e no Raio-X, marcada como estimativa (só internet).
- [x] P1 · Vídeos: trilha própria gerada no navegador (sem direitos autorais) no vídeo do resultado (`trilhaDoVideo`;
      gravada junto no MP4/WebM).
- [x] P1 · Vídeos: vídeo do "Saiu aqui!" e vídeo do maior bolão da Virada (mesma técnica: canvas + trilha;
      `roteiroVideoDestaque`, `desenharVideoDestaque`, escolha em Mídias › Vídeos e na demo).
- [x] P2 · Aviso de página configurável por aparelho: escolher cidade / UF / Brasil e avisar ao subir e/ou cair.
- [x] P2 · Som ao chegar aviso com o painel aberto (opção por aparelho; útil onde o push chega mudo).
- [x] P2 · Monitoramento: estilo dos cards (claro / colorido / lista), botão de ampliar o gráfico e maiores bolões no
      card (3 maiores e quantos passam de R$ 10 mil na Virada).
- [x] P2 · Federal no calendário (quarta à noite e domingo 11h desde a troca de sábado para domingo em jul/2026);
      só calendário: a Federal não tem Bolão CAIXA no Marketplace.
- [x] P2 · Comunicados: anexar arquivo (PDF ou imagem) além do link.
- [x] P2 · Início: card da equipe com convites abertos e lojas aguardando aprovação.
- [x] P2 · Site: mais fundos próprios do topo (bolas, trevos, confete etc.; nada copiado; respeitar
      `prefers-reduced-motion`).
- [x] P2 · Curso: de 20 para ~28 aulas (instalar no iPhone e no Android separados, "quando o aviso não chega", redes
      sociais passo a passo).
- [x] P2 · Concurso especial no simulador: a "Quina Friday" existiu (Quina 7.173, sorteio em 29/11/2026, vendas
      exclusivas desde 19/11 e aposta com preço próprio só naquele concurso). Já passou; o calendário já explica a
      parada da Quina. Incluir só se a CAIXA repetir, com a regra do cronograma.
- [x] P2 · Cartão recorrente: a assinatura já aceita CREDIT_CARD no Asaas (sandbox); falta só a produção ([?] acima).

Não fazer (decisões que continuam valendo): logo "no padrão CAIXA"; robô no portal de parceiros; convites em
corrente ou grupo fechado; copiar textos, artes, vídeos ou código de terceiros.
