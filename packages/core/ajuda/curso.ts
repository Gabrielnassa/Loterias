/**
 * Curso do Radar (textos próprios): módulos curtos, cada aula com 3 ou 4 passos e o atalho para a tela.
 * O progresso fica no navegador da pessoa (ids das aulas vistas).
 */
export interface AulaCurso {
  id: string;
  titulo: string;
  passos: string[];
  /** [href, texto] da tela onde fazer. */
  atalho?: [string, string];
}

export interface ModuloCurso {
  id: string;
  titulo: string;
  resumo: string;
  aulas: AulaCurso[];
}

export const CURSO: readonly ModuloCurso[] = [
  {
    id: 'comeco',
    titulo: 'Primeiros passos',
    resumo: 'Deixe o Radar pronto no celular e com a sua loja configurada.',
    aulas: [
      {
        id: 'instalar',
        titulo: 'Instale o Radar no celular',
        passos: ['No Android, abra o Radar no Chrome, toque no menu ⋮ e em "Instalar app".', 'No iPhone, use o Safari: Compartilhar → "Adicionar à Tela de Início".', 'Abra sempre pelo ícone: o Radar entra direto no painel, em tela cheia.'],
        atalho: ['/ajuda#instalar', 'Ajuda: instalar'],
      },
      {
        id: 'avisos',
        titulo: 'Ligue as notificações',
        passos: ['Em Notificações, toque em "Ligar" neste aparelho e aceite a permissão.', 'Escolha o que este aparelho recebe: vendas, resultados, prêmios, posição na vitrine.', 'Quer só prêmio grande? Preencha o prêmio mínimo do aparelho.'],
        atalho: ['/notificacoes', 'Notificações'],
      },
      {
        id: 'loja',
        titulo: 'Confira a sua loja e a franquia',
        passos: ['No menu lateral, veja se a loja certa está escolhida em "Loja atual".', 'Em Bolões MKP, confira a franquia do dia e o quanto ainda cabe.', 'Tem mais de uma lotérica? Adicione em Equipe e troque pelo menu.'],
        atalho: ['/minha/boloes', 'Bolões MKP'],
      },
      {
        id: 'site',
        titulo: 'Coloque o seu site no ar',
        passos: ['Em Meu site, preencha WhatsApp, endereço, horário e o texto "sobre".', 'Envie a logo e, se quiser, a foto da fachada.', 'Os bolões que você tem na vitrine aparecem sozinhos; esconda os que não quiser mostrar.', 'Copie o link e coloque na bio do Instagram e no status do WhatsApp.'],
        atalho: ['/minha/site', 'Meu site'],
      },
    ],
  },
  {
    id: 'abertura',
    titulo: 'A abertura das 21:45',
    resumo: 'Como a vitrine ordena os bolões e como chegar na frente.',
    aulas: [
      {
        id: 'filas',
        titulo: 'Filas e páginas da vitrine',
        passos: ['O 1º bolão de cada lotérica forma a 1ª fila; o 2º, a 2ª fila, e assim por diante.', 'A vitrine mostra a 1ª fila inteira antes da 2ª: o seu 1º bolão é o que disputa a página 1.', 'Cada página tem 30 bolões; as páginas 1 e 2 são a zona quente.'],
        atalho: ['/mercado/filas', 'Filas'],
      },
      {
        id: 'cronometro',
        titulo: 'Fila pré-montada e cronômetro',
        passos: ['No Cronômetro, monte antes a sua fila de bolões, do mais valioso para o menos.', 'O alerta toca 2 minutos antes da abertura.', 'Na hora, cadastre o 1º bolão primeiro: cada segundo conta na 1ª fila.'],
        atalho: ['/minha/cronometro', 'Cronômetro'],
      },
      {
        id: 'simulador-posicao',
        titulo: 'Em que página você cai',
        passos: ['No Simulador de posição, informe a hora em que costuma entrar.', 'Veja a página esperada e a chance de cair na página 1 naquele dia da semana.', 'Repare no "último segundo" com 50% e 80% de chance: é a sua meta de tempo.'],
        atalho: ['/minha/simulador', 'Simulador de posição'],
      },
      {
        id: 'plano',
        titulo: 'Plano por faixa de página',
        passos: ['Em Posição na abertura, veja o plano para as págs. 1–2, 3–9 e 10+.', 'Para cada loteria, o formato que mais esgotou entre quem caiu ali.', 'Ajuste a franquia livre: o plano mostra o que cabe, um bolão por loteria.'],
        atalho: ['/minha/posicao', 'Posição na abertura'],
      },
      {
        id: 'concorrentes',
        titulo: 'Vigie os concorrentes',
        passos: ['No Ranking, veja quem mais abre e quem chega mais rápido na sua UF.', 'Abra a ficha de um concorrente para ver a grade de 12 semanas.', 'Em Monitoradas, marque os vizinhos: você recebe aviso quando eles entram na abertura.'],
        atalho: ['/ranking', 'Ranking'],
      },
    ],
  },
  {
    id: 'vender',
    titulo: 'Vender mais e sobrar menos',
    resumo: 'Use os números do mercado para decidir o que subir e quando.',
    aulas: [
      {
        id: 'vai-zerar',
        titulo: 'Leia o "Vai zerar?"',
        passos: ['Cada loteria à venda ganha um veredito: deve zerar, em aberto, deve sobrar ou ainda cedo.', 'A recomendação diz se vale abrir bolão agora, com cuidado ou se é melhor evitar.', 'Veja "como a previsão mudou hoje": firme é mais confiável que "ainda mudando".'],
        atalho: ['/mercado/vai-zerar', 'Vai zerar?'],
      },
      {
        id: 'prontos',
        titulo: 'Bolões prontos para a franquia de hoje',
        passos: ['Em Sugestões, a aba Hoje usa a franquia que ainda está livre.', 'Por loteria, três opções (cota barata, média e alta) com "X de Y esgotaram".', 'Toque em "Sugerir dezenas" para montar os jogos no simulador.'],
        atalho: ['/minha/sugestoes', 'Sugestões'],
      },
      {
        id: 'tamanho-horario',
        titulo: 'Tamanho e horário que vendem',
        passos: ['No fim do Vai zerar?, veja quais faixas de cota venderam mais nos últimos 30 dias.', 'O horário de venda mostra as horas mais fortes antes do fechamento.', 'Suba os bolões antes dessas horas para estarem na vitrine quando a procura cresce.'],
        atalho: ['/mercado/vai-zerar', 'Vai zerar?'],
      },
      {
        id: 'acompanhar',
        titulo: 'Acompanhe os seus bolões na vitrine',
        passos: ['Em Bolões MKP, veja a página de cada bolão e a chance de esgotar.', '"Pouca visibilidade" = depois da página 5 na UF: pouca gente chega lá.', 'O break-even mostra quantas cotas ainda faltam para não ter prejuízo.'],
        atalho: ['/minha/boloes', 'Bolões MKP'],
      },
    ],
  },
  {
    id: 'divulgar',
    titulo: 'Divulgação',
    resumo: 'Artes, site e etiquetas para o cliente achar os seus bolões.',
    aulas: [
      {
        id: 'artes',
        titulo: 'Artes do dia e story',
        passos: ['Em Mídias, escolha o dia: sai uma arte por loteria sorteada, com a sua marca.', 'O story mostra um bolão à venda com a barra de cotas vendidas.', 'Toque em Compartilhar: no celular abre o WhatsApp ou o Instagram.'],
        atalho: ['/minha/midias', 'Mídias'],
      },
      {
        id: 'balcao',
        titulo: 'Bolão de balcão e etiquetas',
        passos: ['No gerador de balcão, digite o bolão registrado no terminal e escolha um dos 3 estilos.', 'Imprima etiquetas de cota (recibo) ou de contato com o QR do site.', 'Use a página de teste para acertar a impressora antes de gastar a folha.'],
        atalho: ['/minha/midias/etiquetas', 'Etiquetas'],
      },
      {
        id: 'links',
        titulo: 'Links rastreados',
        passos: ['Em Meu site, copie o link com a origem: WhatsApp, Instagram, QR…', 'Use cada link no lugar certo (bio, status, adesivo).', 'As métricas mostram de onde vieram as visitas e os cliques para comprar.'],
        atalho: ['/minha/site', 'Meu site'],
      },
    ],
  },
  {
    id: 'dinheiro',
    titulo: 'Dinheiro em dia',
    resumo: 'Financeiro dos bolões, prêmios e a gestão da loja.',
    aulas: [
      {
        id: 'financeiro',
        titulo: 'Tarifa, sobra e comissão',
        passos: ['Lucro do bolão = tarifa das cotas vendidas − sobra + comissão.', 'No Financeiro MKP, veja o resultado dia a dia no calendário.', 'Cotas "em pagamento" no fechamento? Corrija a sobra à mão no bolão encerrado.'],
        atalho: ['/minha/financeiro', 'Financeiro MKP'],
      },
      {
        id: 'conferencia',
        titulo: 'Conferência dos prêmios',
        passos: ['A Conferência confere os seus bolões com o resultado oficial de cada loteria.', 'Filtre "com prêmio para a loja" para ver o que sobrou de cota premiada.', 'Gere a arte do premiado em Mídias para divulgar.'],
        atalho: ['/minha/conferencia', 'Conferência'],
      },
      {
        id: 'gestao',
        titulo: 'Caixas, cofre e fiados',
        passos: ['Em Caixas e cofre, feche cada caixa do dia: o sistema calcula a quebra.', 'Sangrias e carro-forte ficam no cofre, separados do dinheiro da lotérica.', 'Em Fiados, a cobrança do dia já vem com a mensagem pronta para o WhatsApp.'],
        atalho: ['/gestao/caixas', 'Caixas e cofre'],
      },
      {
        id: 'dre',
        titulo: 'O resultado do mês (DRE)',
        passos: ['Lance as despesas fixas uma vez; marque "Paguei" quando pagar.', 'O DRE junta receitas, despesas e quebras do mês, por loja ou somadas.', 'Baixe em CSV para o contador.'],
        atalho: ['/gestao/dre', 'DRE'],
      },
    ],
  },
];

export interface ProgressoCurso {
  total: number;
  vistas: number;
  pct: number;
  porModulo: { id: string; total: number; vistas: number }[];
  /** A próxima aula não vista (na ordem do curso), ou null se terminou. */
  proxima: { modulo: string; aula: string } | null;
}

/** Progresso a partir dos ids das aulas vistas (ids desconhecidos são ignorados). */
export function progressoDoCurso(vistas: readonly string[], curso: readonly ModuloCurso[] = CURSO): ProgressoCurso {
  const feitas = new Set(vistas);
  let proxima: ProgressoCurso['proxima'] = null;
  const porModulo = curso.map((m) => {
    const v = m.aulas.filter((a) => feitas.has(`${m.id}/${a.id}`)).length;
    if (!proxima) {
      const a = m.aulas.find((x) => !feitas.has(`${m.id}/${x.id}`));
      if (a) proxima = { modulo: m.id, aula: a.id };
    }
    return { id: m.id, total: m.aulas.length, vistas: v };
  });
  const total = porModulo.reduce((s, m) => s + m.total, 0);
  const n = porModulo.reduce((s, m) => s + m.vistas, 0);
  return { total, vistas: n, pct: total ? n / total : 0, porModulo, proxima };
}
