import { semAcento } from '../dominio/jogo';

/**
 * Ajuda do Radar (textos próprios): passo a passo curto para o que mais se pergunta. Cada tópico tem palavras
 * de busca e links para a tela certa.
 */
export interface TopicoAjuda {
  id: string;
  titulo: string;
  resumo: string;
  passos: string[];
  dicas?: string[];
  links: [string, string][];
  palavras: string;
}

export const TOPICOS_AJUDA: readonly TopicoAjuda[] = [
  {
    id: 'instalar',
    titulo: 'Instalar o Radar como aplicativo',
    resumo: 'O Radar abre como app, com ícone na tela inicial, sem loja de aplicativos.',
    passos: [
      'Android (Chrome): abra o Radar, toque no menu ⋮ e escolha "Instalar app" ou "Adicionar à tela inicial".',
      'iPhone (Safari): toque em Compartilhar (o quadrado com a seta) e depois em "Adicionar à Tela de Início".',
      'Computador (Chrome ou Edge): clique no ícone de instalar no fim da barra de endereço.',
      'Depois é só abrir pelo ícone: ele entra direto no painel, em tela cheia.',
    ],
    dicas: ['No iPhone, as notificações só funcionam com o Radar instalado na Tela de Início.'],
    links: [['/notificacoes', 'Notificações']],
    palavras: 'app aplicativo celular iphone android tela inicial instalar atalho pwa',
  },
  {
    id: 'notificacoes',
    titulo: 'Ligar as notificações',
    resumo: 'Avisos de venda, resultado, prêmio, "vai zerar" e posição na vitrine, direto no celular.',
    passos: [
      'Abra Notificações e, em "Este aparelho", toque em Ligar. Aceite a permissão do navegador.',
      'Em "Seus aparelhos", escolha o que cada aparelho recebe (vendas, resultados, prêmios, posição na vitrine…).',
      'Se quiser só prêmios grandes, preencha o "prêmio mínimo" daquele aparelho.',
      'Use as abas da central (vendas, resultados, encerrados, avisos) para achar o que passou.',
    ],
    dicas: ['Bloqueou sem querer? Libere as notificações do site nas configurações do navegador e ligue de novo.'],
    links: [['/notificacoes', 'Notificações'], ['/monitoradas', 'Monitoradas']],
    palavras: 'push aviso alerta celular notificação permissão aparelho iphone android',
  },
  {
    id: 'site',
    titulo: 'Vender pelo seu site',
    resumo: 'Um site da sua lotérica com os bolões à venda, pedido pelo WhatsApp e link para a CAIXA.',
    passos: [
      'Em Meu site, preencha WhatsApp, endereço, horário (seg a sex, sábado, domingo), logo e o texto "sobre".',
      'Escolha a forma de venda: WhatsApp, site da CAIXA ou os dois. O aviso em destaque serve para feriados e novidades.',
      'Divulgue com os links rastreados (WhatsApp, Instagram, Facebook, QR): as visitas aparecem separadas por origem.',
      'Imprima o adesivo com o QR code (Mídias) para a vitrine e o balcão.',
      'Bolão registrado no terminal que não foi para o Marketplace pode aparecer só para reserva: a cota vale depois que a loja confirma.',
    ],
    dicas: ['Quem visitar pode pedir aviso de bolão novo no celular (no máximo 1 a cada 3 h, nunca de madrugada).', 'Domínio próprio: cadastre em Meu site e aponte o DNS para o sistema.'],
    links: [['/minha/site', 'Meu site'], ['/minha/midias', 'Mídias']],
    palavras: 'site whatsapp vender divulgar qr domínio logo horário reserva balcão carrinho',
  },
  {
    id: 'midias',
    titulo: 'Usar as mídias',
    resumo: 'Artes prontas com a sua marca para Instagram, WhatsApp e balcão.',
    passos: [
      'Resultados do dia: escolha a data e compartilhe a arte de cada loteria sorteada.',
      'Story de um bolão à venda: escolha o bolão e poste no status ou nos stories.',
      'Arte de balcão: digite loteria, jogos, números e cotas; o valor da cota sai pelas regras oficiais, com a tarifa.',
      'Etiquetas: imprima em folha A4 ou Carta; antes, imprima a página de teste e ajuste os milímetros.',
      'No celular, "Compartilhar" abre o WhatsApp e o Instagram; no computador, a imagem é baixada.',
    ],
    links: [['/minha/midias', 'Mídias'], ['/calendario', 'Calendário (arte da semana)']],
    palavras: 'arte imagem instagram story status etiqueta imprimir resultado premiado saiu aqui',
  },
  {
    id: 'abertura',
    titulo: 'Entender a abertura e a vitrine',
    resumo: 'Por que entrar cedo na abertura deixa o seu bolão na frente.',
    passos: [
      'Na vitrine, o 1º bolão de cada lotérica forma a 1ª fila; o 2º, a 2ª fila, e assim por diante.',
      'Dentro da fila conta a ordem de chegada; cada página tem 30 bolões. Págs. 1 e 2 são a zona quente.',
      'Raio-X mostra quem abre, a que horas e em que página; o Simulador de posição estima a página pelo segundo em que você entrar.',
      'O Cronômetro avisa 2 minutos antes e guarda a sua fila de bolões pronta, do mais valioso para o menos.',
    ],
    links: [['/minha/posicao', 'Posição na abertura'], ['/minha/cronometro', 'Cronômetro'], ['/minha/simulador', 'Simulador de posição']],
    palavras: 'abertura fila página zona quente posição cronômetro raio-x colocação 21:45',
  },
  {
    id: 'decidir',
    titulo: 'Decidir quanto e o que colocar',
    resumo: 'Vai zerar?, Sugestões e Bolões MKP ajudam a não sobrar cota.',
    passos: [
      'Vai zerar? compara o concurso com concursos parecidos e diz se deve zerar, se está em aberto ou se deve sobrar.',
      'Veja também o tamanho de cota que mais vende e as horas mais fortes antes do fechamento.',
      'Em Sugestões, a franquia de amanhã é dividida pelas loterias com mais procura na sua UF.',
      'Em Bolões MKP, cada bolão à venda mostra a chance de esgotar e se está numa página com pouca visibilidade.',
    ],
    dicas: ['Tudo isso é estimativa a partir das leituras da vitrine pública, não dado oficial da CAIXA.'],
    links: [['/mercado/vai-zerar', 'Vai zerar?'], ['/minha/sugestoes', 'Sugestões'], ['/minha/boloes', 'Bolões MKP']],
    palavras: 'vai zerar sobra previsão sugestão formato franquia chance esgotar decidir',
  },
  {
    id: 'financeiro',
    titulo: 'Franquia, financeiro e fechamento',
    resumo: 'Quanto ainda dá para subir hoje e quanto cada concurso deu de resultado.',
    passos: [
      'A franquia diária é o teto em R$ (sem tarifa) que a loja pode subir entre 5h e 23h. Cada loja tem o seu valor em Equipe e lojas.',
      'Resultado = tarifa − sobras + comissão. O break-even diz quantas cotas ainda faltam vender para empatar.',
      'No Financeiro, o calendário mostra o resultado de cada dia; "Imprimir resumo" sai sem o menu.',
      'Se havia cotas "em pagamento" no fechamento, corrija a sobra em "Conferir os fechamentos".',
    ],
    links: [['/minha/financeiro', 'Financeiro MKP'], ['/equipe', 'Equipe e lojas']],
    palavras: 'franquia limite financeiro lucro tarifa comissão sobra break-even fechamento em pagamento imprimir',
  },
  {
    id: 'privacidade',
    titulo: 'Privacidade e sua conta',
    resumo: 'O que o Radar guarda e como sair.',
    passos: [
      'O Radar lê só a vitrine pública dos bolões: nenhum dado de apostador é coletado.',
      'No site da lotérica, as visitas são contadas com um número anônimo do navegador; anúncios só carregam se o visitante aceitar.',
      'Em Minha conta, "Excluir minha conta" bloqueia na hora e apaga os seus dados em até 30 dias.',
    ],
    links: [['/conta', 'Minha conta']],
    palavras: 'privacidade lgpd dados excluir conta apagar cookies',
  },
];

/** Tópicos que contêm todas as palavras buscadas (sem acento, radical simples), no título, resumo, passos ou palavras-chave. */
export function buscarAjuda(termo: string | null | undefined, topicos: readonly TopicoAjuda[] = TOPICOS_AJUDA): TopicoAjuda[] {
  const t = semAcento(termo ?? '').toLowerCase().split(/\s+/).filter(Boolean);
  if (!t.length) return [...topicos];
  return topicos.filter((x) => {
    const texto = semAcento(`${x.titulo} ${x.resumo} ${x.passos.join(' ')} ${(x.dicas ?? []).join(' ')} ${x.palavras}`).toLowerCase();
    // radical simples para singular/plural ("notificação" acha "notificações")
    return t.every((p) => texto.includes(p.length >= 6 ? p.slice(0, -2) : p));
  });
}
