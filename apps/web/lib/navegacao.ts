import { telaDaRota } from '@radar/core';
import type { ContextoSessao } from './contas/sessao';

/** Menu lateral do painel: grupos de telas (o mesmo menu na web e na demonstração). */
export type IconeGrupo = 'painel' | 'loja' | 'radar' | 'mercado' | 'ferramentas' | 'caixa' | 'conta';

/** Ícone de cada tela no menu (o desenho fica em components/moldura/IconeMenu.tsx). */
export type IconeItem =
  | 'inicio' | 'sino' | 'megafone'
  | 'bilhete' | 'carteira' | 'conferir' | 'trofeu' | 'lampada' | 'mira' | 'cronometro' | 'site' | 'imagem'
  | 'ranking' | 'coroa' | 'balanca' | 'aovivo' | 'mapa' | 'olho'
  | 'atividade' | 'medidor' | 'grade' | 'filas' | 'pizza' | 'brilho'
  | 'calendario' | 'calculadora' | 'gol'
  | 'cofre' | 'fluxo' | 'planilha' | 'caderno'
  | 'equipe' | 'cartao' | 'perfil' | 'sinal' | 'curso' | 'ajuda';

export interface ItemMenu {
  href: string;
  titulo: string;
  icone: IconeItem;
  /** Palavras extras para a busca Ctrl+K. */
  busca?: string;
  /** Só faz sentido com contas ligadas (equipe, plano, gestão...). */
  exigeConta?: boolean;
  /** Fora do plano atual (abre a página de planos). */
  bloqueada?: boolean;
}

export interface GrupoMenu {
  id: string;
  titulo: string;
  icone: IconeGrupo;
  /** Itens direto no menu, sem o grupo recolhível por cima (o Painel). */
  solto?: boolean;
  itens: ItemMenu[];
}

export const MENU: GrupoMenu[] = [
  {
    id: 'painel',
    titulo: 'Painel',
    icone: 'painel',
    solto: true,
    itens: [
      { href: '/', icone: 'inicio', titulo: 'Início', busca: 'resumo hoje kpi' },
      { href: '/notificacoes', icone: 'sino', titulo: 'Notificações', busca: 'avisos alertas push', exigeConta: true },
      { href: '/comunicados', icone: 'megafone', titulo: 'Comunicados', busca: 'mural avisos circulares manuais novidades', exigeConta: true },
    ],
  },
  {
    id: 'minha',
    titulo: 'Minha lotérica',
    icone: 'loja',
    itens: [
      { href: '/minha/boloes', icone: 'bilhete', titulo: 'Bolões MKP', busca: 'meus bolões franquia break-even estorno' },
      { href: '/minha/financeiro', icone: 'carteira', titulo: 'Financeiro MKP', busca: 'lucro tarifa comissão sobra resultado' },
      { href: '/minha/conferencia', icone: 'conferir', titulo: 'Conferência', busca: 'prêmios resultado rateio' },
      { href: '/minha/posicao', icone: 'trofeu', titulo: 'Posição na abertura', busca: 'abriu rápido colocação página' },
      { href: '/minha/sugestoes', icone: 'lampada', titulo: 'Sugestões', busca: 'franquia amanhã formato otimizador' },
      { href: '/minha/simulador', icone: 'mira', titulo: 'Simulador de posição', busca: 'em que página caio segundo' },
      { href: '/minha/cronometro', icone: 'cronometro', titulo: 'Cronômetro', busca: 'contagem regressiva abertura fila pré-montada' },
      { href: '/minha/site', icone: 'site', titulo: 'Meu site', busca: 'site público whatsapp tema qr' },
      { href: '/minha/midias', icone: 'imagem', titulo: 'Mídias', busca: 'artes resultado premiado saiu aqui' },
    ],
  },
  {
    id: 'raio-x',
    titulo: 'Raio-X da abertura',
    icone: 'radar',
    itens: [
      { href: '/ranking', icone: 'ranking', titulo: 'Ranking', busca: 'quem mais abriu mais rápida página 1' },
      { href: '/elite', icone: 'coroa', titulo: 'Elite e Top', busca: '7 de 7 noites' },
      { href: '/comparar', icone: 'balanca', titulo: 'Comparar lotéricas', busca: 'concorrentes grade' },
      { href: '/ao-vivo', icone: 'aovivo', titulo: 'Ao vivo', busca: 'ordem de chegada abertura agora' },
      { href: '/concorrencia', icone: 'mapa', titulo: 'Concorrência por bairro', busca: 'mapa bairro cidade concorrentes região' },
      { href: '/monitoradas', icone: 'olho', titulo: 'Monitoradas', busca: 'watchlist concorrentes alerta', exigeConta: true },
    ],
  },
  {
    id: 'mercado',
    titulo: 'Mercado',
    icone: 'mercado',
    itens: [
      { href: '/mercado', icone: 'atividade', titulo: 'Monitoramento', busca: 'vitrine ao vivo previsão retrato ticket' },
      { href: '/mercado/vai-zerar', icone: 'medidor', titulo: 'Vai zerar?', busca: 'previsão sobra fechamento recomendação abrir bolão' },
      { href: '/mercado/vitrine', icone: 'grade', titulo: 'Bolões abertos', busca: 'vitrine à venda bolões das lotéricas página posição' },
      { href: '/mercado/filas', icone: 'filas', titulo: 'Filas', busca: 'fila páginas formatos faixas' },
      { href: '/estatisticas', icone: 'pizza', titulo: 'Estatísticas', busca: 'panorama loterias lotéricas top 10 ficha' },
      { href: '/mega-da-virada', icone: 'brilho', titulo: 'Mega da Virada', busca: 'especial virada 31 dezembro 1 janeiro' },
    ],
  },
  {
    id: 'ferramentas',
    titulo: 'Ferramentas',
    icone: 'ferramentas',
    itens: [
      { href: '/calendario', icone: 'calendario', titulo: 'Calendário', busca: 'sorteios do mês' },
      { href: '/simulador', icone: 'calculadora', titulo: 'Simulador de bolões', busca: 'custo margem cotas limites' },
      { href: '/loteca', icone: 'gol', titulo: 'Loteca', busca: 'duplos triplos marcação probabilidade' },
    ],
  },
  {
    id: 'gestao',
    titulo: 'Loja física',
    icone: 'caixa',
    itens: [
      { href: '/gestao/caixas', icone: 'cofre', titulo: 'Caixas e cofre', busca: 'fechamento tfl sangria carro-forte quebra', exigeConta: true },
      { href: '/gestao', icone: 'fluxo', titulo: 'Fluxo e despesas', busca: 'fluxo de caixa despesas fixas', exigeConta: true },
      { href: '/gestao/dre', icone: 'planilha', titulo: 'DRE', busca: 'resultado do mês', exigeConta: true },
      { href: '/gestao/fiados', icone: 'caderno', titulo: 'Fiados', busca: 'cobrança clientes', exigeConta: true },
    ],
  },
  {
    id: 'conta',
    titulo: 'Conta',
    icone: 'conta',
    itens: [
      { href: '/equipe', icone: 'equipe', titulo: 'Equipe', busca: 'pessoas convites permissões chave api wordpress', exigeConta: true },
      { href: '/planos', icone: 'cartao', titulo: 'Plano', busca: 'assinatura cobrança pix', exigeConta: true },
      { href: '/conta', icone: 'perfil', titulo: 'Minha conta', busca: 'senha e-mail perfil' },
      { href: '/status', icone: 'sinal', titulo: 'Status do coletor', busca: 'saúde leituras falhas buracos' },
      { href: '/ajuda/curso', icone: 'curso', titulo: 'Curso', busca: 'aulas aprender módulos passo a passo treinamento' },
      { href: '/ajuda', icone: 'ajuda', titulo: 'Ajuda', busca: 'como instalar app notificações vender site mídias etiquetas franquia privacidade dúvidas' },
    ],
  },
];

/**
 * Menu que a pessoa vê: com contas, só as telas liberadas (as fora do plano aparecem com cadeado);
 * sem contas (painel aberto), tudo menos o que exige conta.
 */
export function menuPara(ctx: Pick<ContextoSessao, 'telas' | 'bloqueadas'> | null, todos = false): GrupoMenu[] {
  return MENU.map((g) => ({
    ...g,
    itens: g.itens
      .filter((i) => {
        if (todos) return true;
        if (!ctx) return !i.exigeConta;
        const t = telaDaRota(i.href);
        return !t || ctx.telas.includes(t.id);
      })
      .map((i) => {
        const t = ctx ? telaDaRota(i.href) : null;
        return t && ctx?.bloqueadas?.includes(t.id) ? { ...i, bloqueada: true } : i;
      }),
  })).filter((g) => g.itens.length);
}
