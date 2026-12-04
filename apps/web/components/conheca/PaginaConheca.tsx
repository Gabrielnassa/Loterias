import { DIAS_TESTE, PLANOS } from '@radar/core';
import Image from 'next/image';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MarcaRadar } from '@/components/moldura/MarcaRadar';
import { FaixaDoDia } from './FaixaDoDia';
import { ChegadaIlustrada, VitrineIlustrada } from './Ilustracoes';
import imgRaiox from './imagens/raiox.webp';
import imgSite from './imagens/site-celular.webp';
import imgStory from './imagens/story.webp';

/**
 * Página de apresentação do Radar Lotérico (/conheca). Textos, desenho e imagens próprios: as
 * imagens são telas do próprio painel com dados simulados. Na web, quem chega sem sessão em "/" vem
 * para cá; na demonstração, a página aponta para as telas da própria demonstração.
 */
export interface PropsConheca {
  /** Na demonstração estática: sem cadastro, os atalhos abrem as telas da própria demonstração. */
  demo?: boolean;
  /** Endereço da demonstração pública (na web), para "ver na demonstração". */
  demoUrl?: string | null;
}

const reais = (v: number) => (v === 0 ? 'R$ 0' : v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' }));

function Secao({ id, titulo, intro, children, fundo = false }: { id: string; titulo: ReactNode; intro?: ReactNode; children: ReactNode; fundo?: boolean }) {
  return (
    <section id={id} className={`scroll-mt-20 py-16 sm:py-24 ${fundo ? 'border-y border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900' : ''}`}>
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
        <h2 className="max-w-[760px] text-[26px] leading-[1.15] font-semibold tracking-[-0.02em] text-balance sm:text-[32px]">{titulo}</h2>
        {intro ? <p className="mt-3 max-w-[680px] text-[16.5px] text-pretty text-zinc-600 dark:text-zinc-400">{intro}</p> : null}
        <div className="mt-10 sm:mt-12">{children}</div>
      </div>
    </section>
  );
}

function Itens({ itens }: { itens: { t: string; d: string }[] }) {
  return (
    <ul className="grid gap-5">
      {itens.map((i) => (
        <li key={i.t} className="grid grid-cols-[auto_1fr] gap-3">
          <span className="mt-[11px] inline-block h-px w-3 bg-zinc-400 dark:bg-zinc-500" aria-hidden />
          <span>
            <span className="font-semibold">{/[.!?]$/.test(i.t) ? i.t : `${i.t}.`}</span> <span className="text-zinc-600 dark:text-zinc-400">{i.d}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Quadro({ legenda, children, className = '' }: { legenda: string; children: ReactNode; className?: string }) {
  return (
    <figure className={`overflow-hidden rounded-md border border-zinc-300 bg-white dark:border-zinc-700 dark:bg-zinc-900 ${className}`}>
      <figcaption className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-2.5 text-[12.5px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
        <span className="truncate">{legenda}</span>
        <span className="shrink-0">dados simulados</span>
      </figcaption>
      {children}
    </figure>
  );
}

function Celular({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`overflow-hidden rounded-[24px] border-[6px] border-zinc-900 bg-zinc-900 dark:border-zinc-700 ${className}`}>{children}</div>;
}

export function PaginaConheca({ demo = false, demoUrl = null }: PropsConheca) {
  // atalho para a tela citada: na demonstração abre a própria tela; na web, a demonstração pública
  const tela = (rota: string, texto?: string): ReactNode => {
    if (demo)
      return (
        <Link href={rota} className="link text-[14px]">
          {texto ?? 'ver a tela'} →
        </Link>
      );
    if (!demoUrl) return null;
    return (
      <a href={`${demoUrl.replace(/\/+$/, '')}${rota}/`} className="link text-[14px]" target="_blank" rel="noopener noreferrer">
        {texto ? `${texto} na demonstração` : 'ver na demonstração'} →
      </a>
    );
  };
  const acaoPrincipal = demo ? { href: '/', texto: 'Abrir a demonstração' } : { href: '/cadastro', texto: 'Criar conta grátis' };

  const dia = [
    {
      hora: '05:00',
      titulo: 'A franquia abre',
      texto: 'As sugestões do dia dizem quanto subir e em qual formato, pela chance de esgotar de bolões parecidos da sua UF.',
      rota: '/minha/sugestoes',
    },
    {
      hora: 'Ao longo do dia',
      titulo: 'Vai zerar?',
      texto: 'Cada concurso à venda ganha uma previsão de sobra, comparada com concursos parecidos, e o celular avisa quando dá para abrir mais.',
      rota: '/mercado/vai-zerar',
    },
    {
      hora: '21:00',
      titulo: 'Sorteio',
      texto: 'Os prêmios dos seus bolões são conferidos faixa por faixa, sozinhos, e a arte do resultado sai com a marca da sua lotérica.',
      rota: '/minha/conferencia',
    },
    {
      hora: '21:45',
      titulo: 'Abertura',
      texto: 'Cronômetro, fila pré-montada e, assim que o bolão entra, a posição e a página dele na cidade, no estado e no Brasil.',
      rota: '/ao-vivo',
      destaque: true,
    },
    {
      hora: '23:00',
      titulo: 'A franquia fecha',
      texto: 'O financeiro do dia, bolão a bolão: recebido, tarifa, comissão, sobra e lucro, num calendário do mês.',
      rota: '/minha/financeiro',
    },
  ];

  const perguntas: { p: string; r: ReactNode }[] = [
    {
      p: 'O Radar é da CAIXA?',
      r: 'Não. É um serviço independente, sem vínculo com a CAIXA. Ele lê a mesma vitrine pública de bolões que qualquer apostador vê.',
    },
    {
      p: 'Vou precisar passar a senha da minha conta da CAIXA?',
      r: 'Nunca. Você só informa o código da lotérica. Ninguém do Radar pede a sua senha da CAIXA, do Conexão Parceiros ou do terminal.',
    },
    {
      p: 'Os números de outras lotéricas são oficiais?',
      r: 'São estimativas feitas a partir das leituras da vitrine (vendas, sobras e colocação), e a tela sempre avisa isso. Os seus números ficam certos porque você completa o que a vitrine não mostra, como cotas impressas no balcão e estornos.',
    },
    {
      p: 'Qualquer pessoa pode cadastrar a minha lotérica?',
      r: 'Não. Antes de liberar os dados da loja, a equipe confere se a lotérica é de quem fez o cadastro.',
    },
    {
      p: 'Precisa instalar alguma coisa?',
      r: 'Não. Funciona no navegador do computador e do celular, e pode ser instalado como aplicativo para receber os avisos.',
    },
    {
      p: 'Meus funcionários podem usar?',
      r: 'Sim. Cada pessoa entra com o próprio acesso, e você escolhe quais telas e quais lojas ela vê.',
    },
    {
      p: 'Como funciona o teste e o cancelamento?',
      r: `A conta nova tem ${DIAS_TESTE} dias com tudo liberado, sem cartão. Depois, você escolhe um plano ou continua no Grátis. Dá para cancelar quando quiser; o que já foi pago vale até o fim do período.`,
    },
    {
      p: 'E os dados dos apostadores?',
      r: 'O Radar não coleta dado de apostador. No site da lotérica, as visitas são contadas com um número aleatório do navegador, sem nome, telefone ou IP.',
    },
  ];

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      {/* topo */}
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-zinc-50/90 backdrop-blur dark:border-zinc-800/80 dark:bg-zinc-950/90">
        <div className="mx-auto flex h-16 max-w-[1180px] items-center justify-between gap-4 px-4 sm:px-6">
          <Link href="/conheca" aria-label="Radar Lotérico" className="text-zinc-900 dark:text-zinc-100">
            <MarcaRadar />
          </Link>
          <nav aria-label="Seções" className="hidden items-center gap-6 text-[14px] text-zinc-600 lg:flex dark:text-zinc-400">
            <a href="#dia" className="hover:text-zinc-900 dark:hover:text-white">
              O dia da lotérica
            </a>
            <a href="#vitrine" className="hover:text-zinc-900 dark:hover:text-white">
              Vitrine
            </a>
            <a href="#concorrencia" className="hover:text-zinc-900 dark:hover:text-white">
              Concorrência
            </a>
            <a href="#vender" className="hover:text-zinc-900 dark:hover:text-white">
              Vender mais
            </a>
            <a href="#planos" className="hover:text-zinc-900 dark:hover:text-white">
              Planos
            </a>
            <a href="#perguntas" className="hover:text-zinc-900 dark:hover:text-white">
              Perguntas
            </a>
          </nav>
          <div className="flex items-center gap-2">
            {demo ? null : (
              <Link href="/entrar" className="botao hidden sm:inline-flex">
                Entrar
              </Link>
            )}
            <Link href={acaoPrincipal.href} className="botao botao-primario">
              {demo ? 'Abrir a demonstração' : 'Criar conta'}
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* abertura da página */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto max-w-[1180px] px-4 pt-14 pb-10 sm:px-6 sm:pt-20">
            <div className="lg:grid lg:grid-cols-[1fr_220px] lg:items-center lg:gap-16">
              <div>
                <p className="text-[14px] font-medium text-zinc-500 dark:text-zinc-400">Para lotéricas que vendem no Marketplace de Bolões da CAIXA</p>
                <h1 className="mt-3 max-w-[820px] text-[36px] leading-[1.08] font-semibold tracking-[-0.03em] text-balance sm:text-[48px]">
                  A vitrine de bolões da CAIXA, lida o dia inteiro para a sua lotérica.
                </h1>
                <p className="mt-5 max-w-[640px] text-[17px] leading-relaxed text-pretty text-zinc-600 dark:text-zinc-400">
                  O Radar lê a vitrine de bolões o dia inteiro e transforma cada leitura em decisão: quanto subir da franquia, em qual formato, quando abrir e em que página o
                  apostador vai encontrar o seu bolão.
                </p>
                <div className="mt-8 flex flex-wrap items-center gap-3">
                  <Link href={acaoPrincipal.href} className="botao botao-primario h-11 px-5 text-[15px]">
                    {acaoPrincipal.texto}
                  </Link>
                  {demo ? (
                    <a href="#dia" className="botao h-11 px-5 text-[15px]">
                      Ver o que ele faz
                    </a>
                  ) : demoUrl ? (
                    <a href={demoUrl} className="botao h-11 px-5 text-[15px]" target="_blank" rel="noopener noreferrer">
                      Ver a demonstração
                    </a>
                  ) : (
                    <Link href="/entrar" className="botao h-11 px-5 text-[15px]">
                      Já tenho conta
                    </Link>
                  )}
                </div>
                <p className="mt-4 text-[14px] text-zinc-500 dark:text-zinc-400">
                  {demo ? 'Demonstração com lotéricas fictícias, calculada no seu navegador.' : `Cadastro aberto, sem convite · ${DIAS_TESTE} dias com tudo liberado · sem cartão`}
                </p>
              </div>
              <Celular className="hidden lg:block">
                <Image src={imgStory} alt="Story de bolão gerado pelo Radar com a marca da lotérica" className="h-auto w-full" sizes="220px" priority unoptimized />
              </Celular>
            </div>
            <div className="mt-10">
              <FaixaDoDia />
            </div>
          </div>
          <div className="relative mx-auto max-w-[1180px] px-4 pb-16 sm:px-6">
            <Quadro legenda="Raio-X de abertura: a hora do 1º bolão e a colocação em cada noite">
              {/* no celular a grade rola de lado (em miniatura ninguém leria) */}
              <div className="overflow-x-auto overscroll-x-contain" tabIndex={0} aria-label="Grade do Raio-X (role para o lado no celular)">
                <Image
                  src={imgRaiox}
                  alt="Grade semanal de aberturas de uma lotérica: para cada noite, a hora em que o 1º bolão entrou, a colocação no estado, a página e a loteria."
                  className="h-auto w-full min-w-[760px]"
                  sizes="(min-width: 1180px) 1132px, 760px"
                  priority
                  unoptimized
                />
              </div>
            </Quadro>
          </div>
        </section>

        {/* números do produto */}
        <section aria-label="O que o Radar mede" className="border-y border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
          <ul className="mx-auto flex max-w-[1180px] flex-wrap gap-x-8 gap-y-2 px-4 py-5 text-[14.5px] text-zinc-600 sm:px-6 dark:text-zinc-400">
            {[
              ['5 s', 'entre leituras na meia hora da abertura'],
              ['3 escopos', 'de colocação: cidade, estado e Brasil'],
              ['10 loterias', 'com conferência de prêmios'],
              ['16 concursos', 'anteriores testam cada previsão'],
            ].map(([n, t]) => (
              <li key={t}>
                <strong className="font-semibold text-zinc-900 tabular-nums dark:text-zinc-100">{n}</strong> {t}
              </li>
            ))}
          </ul>
        </section>

        {/* o dia da lotérica */}
        <Secao
          id="dia"
          titulo="O dia da lotérica, hora a hora"
          intro="Da franquia que abre às 5h até a abertura das 21:45, cada momento do dia tem uma tela pronta para a decisão daquela hora."
        >
          <ol className="relative grid gap-8 lg:grid-cols-5 lg:gap-6">
            <span aria-hidden className="absolute top-[11px] right-0 left-0 hidden h-px bg-zinc-300 lg:block dark:bg-zinc-700" />
            <span aria-hidden className="absolute top-0 bottom-0 left-[11px] w-px bg-zinc-300 lg:hidden dark:bg-zinc-700" />
            {dia.map((d) => (
              <li key={d.hora} className="relative grid grid-cols-[24px_1fr] gap-4 lg:block">
                <span
                  aria-hidden
                  className={`relative z-10 mt-0.5 block size-[23px] rounded-full border-[5px] ${d.destaque ? 'border-ocre-claro bg-zinc-900 dark:bg-white' : 'border-zinc-50 bg-sky-600 dark:border-zinc-950 dark:bg-sky-400'}`}
                />
                <div className="lg:mt-5">
                  <p className={`text-[14px] font-semibold tabular-nums ${d.destaque ? 'text-ocre' : 'text-sky-700 dark:text-sky-300'}`}>{d.hora}</p>
                  <h3 className="mt-1 text-[19px] font-semibold tracking-[-0.01em]">{d.titulo}</h3>
                  <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{d.texto}</p>
                  <p className="mt-3">{tela(d.rota)}</p>
                </div>
              </li>
            ))}
          </ol>
        </Secao>

        {/* vitrine */}
        <Secao
          id="vitrine"
          fundo
          titulo="Em que página o apostador encontra o seu bolão"
          intro="A vitrine mostra primeiro o 1º bolão de cada lotérica (a 1ª fila), depois o 2º, e assim por diante, 30 por página. O Radar mostra onde cada bolão seu caiu e o que fazer para subir."
        >
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-[1fr_1.35fr] lg:items-center">
            <Itens
              itens={[
                {
                  t: 'Zona quente',
                  d: 'as páginas 1 e 2, onde a venda acontece. O painel marca quando um bolão seu cai para fora dela.',
                },
                {
                  t: 'Filas e páginas',
                  d: 'a régua de cada concurso mostra onde termina cada fila e em que página estão os seus bolões.',
                },
                {
                  t: 'Colocação em três escopos',
                  d: 'na cidade, no estado e no Brasil, com o aviso no celular quando muda de página.',
                },
                {
                  t: 'Simulador de posição',
                  d: 'em que página você cai se o 1º bolão entrar 10, 30 ou 60 segundos depois da abertura, pelas últimas 8 semanas.',
                },
                {
                  t: 'Empate de verdade',
                  d: 'quantas cotas ainda faltam vender para o grupo de bolões parar de dar prejuízo, contando tarifa, sobra e comissão.',
                },
              ]}
            />
            <div className="grid min-w-0 gap-3">
              <VitrineIlustrada />
              <p className="flex flex-wrap gap-x-6 gap-y-2">
                {tela('/minha/boloes', 'ver os seus bolões')}
                {tela('/minha/simulador', 'ver o simulador de posição')}
              </p>
            </div>
          </div>
        </Secao>

        {/* concorrência */}
        <Secao
          id="concorrencia"
          titulo="Quem abre antes de você"
          intro="O Raio-X de abertura registra, para qualquer lotérica da vitrine, a hora do 1º bolão e a colocação em cada abertura. Dá para ver quem chega primeiro na sua cidade e desde quando."
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
            <ChegadaIlustrada />
            <div className="grid gap-x-8 gap-y-8 sm:grid-cols-2">
              {[
                {
                  t: 'Ranking da cidade e do estado',
                  d: 'quem mais abriu, quem chega mais rápido e quem mais cai na página 1, por semana.',
                  r: '/ranking',
                },
                {
                  t: 'Comparar lotéricas',
                  d: 'até 6 lado a lado: aberturas, atraso, melhor colocação e quem foi o primeiro do dia.',
                  r: '/comparar',
                },
                {
                  t: 'Concorrentes num raio',
                  d: 'as lotéricas a 1, 2, 3, 5 ou 10 km da sua, com o desempenho de cada uma na abertura.',
                  r: '/concorrencia',
                },
                {
                  t: 'Mudança de hábito',
                  d: 'aviso quando uma concorrente que você acompanha começa a abrir, para de abrir ou passa a chegar mais cedo.',
                  r: '/monitoradas',
                },
                {
                  t: 'Ao vivo na abertura',
                  d: 'a ordem de chegada das lotéricas da sua região, segundo a segundo, com a sua em destaque.',
                  r: '/ao-vivo',
                },
                {
                  t: 'Elite e Top',
                  d: 'as lotéricas que abriram nas 7 últimas noites, e quanto da franquia ainda sobra para elas.',
                  r: '/elite',
                },
              ].map((x) => (
                <div key={x.t} className="border-t border-zinc-300 pt-5 dark:border-zinc-700">
                  <h3 className="text-[17px] font-semibold">{x.t}</h3>
                  <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{x.d}</p>
                  <p className="mt-3">{tela(x.r)}</p>
                </div>
              ))}
            </div>
          </div>
        </Secao>

        {/* vender mais */}
        <Secao
          id="vender"
          fundo
          titulo="Site e artes com a marca da sua lotérica"
          intro="Um site próprio com os bolões à venda e pedido pelo WhatsApp, e artes prontas para o Instagram e o status, sempre com os dados do dia."
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-[1fr_auto] lg:items-center">
            <Itens
              itens={[
                {
                  t: 'Site da lotérica',
                  d: 'bolões à venda com a cota já com tarifa, chance de prêmio, horário de funcionamento, como chegar e o botão de pedido pelo WhatsApp. Pode usar o seu domínio.',
                },
                {
                  t: 'Saiu aqui!',
                  d: 'os prêmios da sua lotérica, pela lista oficial de ganhadores e pelos bolões premiados, no site e em arte pronta.',
                },
                {
                  t: 'Aviso de bolão novo',
                  d: 'quem visitou o site pode receber um aviso no celular quando você põe bolão à venda, sem deixar nome nem telefone.',
                },
                {
                  t: 'Artes e stories',
                  d: 'resultado, bolões do dia, premiado, sorteios da semana e Mega da Virada, com logo, WhatsApp e endereço da loja.',
                },
                {
                  t: 'Impressos',
                  d: 'adesivo com o QR do site e etiquetas de cota prontas para imprimir em folha A4 ou Carta.',
                },
              ]}
            />
            <div className="flex min-w-0 items-end justify-center gap-4 sm:gap-5">
              <Celular className="w-[52%] max-w-[230px] lg:w-[230px]">
                <Image
                  src={imgSite}
                  alt="Site público de uma lotérica no celular, com bolões à venda e contagem até o fechamento."
                  className="h-auto w-full"
                  sizes="230px"
                  unoptimized
                />
              </Celular>
              <Celular className="mb-8 w-[42%] max-w-[190px] lg:w-[190px]">
                <Image src={imgStory} alt="Story de um bolão à venda com a marca da lotérica." className="h-auto w-full" sizes="190px" unoptimized />
              </Celular>
            </div>
          </div>
          <p className="mt-8 flex flex-wrap gap-x-6 gap-y-2">
            {tela('/minha/site', 'ver o site da lotérica')}
            {tela('/minha/midias', 'ver as artes')}
          </p>
        </Secao>

        {/* loja */}
        <Secao
          id="loja"
          titulo="Gestão da loja física"
          intro="Para quem quer fechar o caixa, cuidar do cofre e cobrar os fiados no mesmo lugar onde acompanha os bolões."
        >
          <div className="grid gap-px overflow-hidden rounded-md border border-zinc-200 bg-zinc-200 sm:grid-cols-2 lg:grid-cols-3 dark:border-zinc-800 dark:bg-zinc-800">
            {[
              {
                t: 'Fechamento de caixa',
                d: 'esperado x contado em cada gaveta, com a quebra do dia.',
              },
              {
                t: 'Cofre separado',
                d: 'o numerário da CAIXA nunca se mistura com o dinheiro da lotérica.',
              },
              {
                t: 'Fiados',
                d: 'quem deve, quanto e quando, com a cobrança pronta para o WhatsApp.',
              },
              {
                t: 'Despesas e DRE',
                d: 'contas fixas, lançamentos e o resultado do mês, com as tarifas de bolão entrando sozinhas.',
              },
              {
                t: 'Equipe',
                d: 'cada funcionário com o próprio acesso, só nas telas e lojas que você liberar.',
              },
              {
                t: 'Curso dentro do painel',
                d: '20 aulas curtas, de abertura a divulgação, cada uma levando direto à tela certa.',
              },
            ].map((x) => (
              <div key={x.t} className="bg-white p-6 dark:bg-zinc-900">
                <h3 className="text-[17px] font-semibold">{x.t}</h3>
                <p className="mt-2 text-[15px] text-zinc-600 dark:text-zinc-400">{x.d}</p>
              </div>
            ))}
          </div>
        </Secao>

        {/* confiança */}
        <Secao id="confianca" fundo titulo="De onde vêm os números" intro="Cada número do painel diz se é medido, estimado ou informado por você.">
          <dl className="grid gap-x-12 sm:grid-cols-2">
            {[
              {
                t: 'Estimativa tem nome',
                d: 'vendas e sobras de outras lotéricas aparecem marcadas como estimativa, com o intervalo entre as leituras.',
              },
              {
                t: 'A previsão mostra o próprio erro',
                d: 'cada previsão de sobra é testada nos concursos anteriores, e o acerto aparece na tela.',
              },
              {
                t: 'Sua senha fica com você',
                d: 'o Radar nunca pede o acesso da sua conta da CAIXA nem do terminal.',
              },
              {
                t: 'Nenhum dado de apostador',
                d: 'só a vitrine pública e o que você mesmo informa sobre a sua loja.',
              },
            ].map((x) => (
              <div key={x.t} className="border-t border-zinc-200 py-5 dark:border-zinc-800">
                <dt className="text-[16px] font-semibold">{x.t}</dt>
                <dd className="mt-1 text-[15px] text-zinc-600 dark:text-zinc-400">{x.d}</dd>
              </div>
            ))}
          </dl>
        </Secao>

        {/* planos */}
        <Secao id="planos" titulo="Planos e preços" intro={`Toda conta começa com ${DIAS_TESTE} dias de tudo liberado. Depois você escolhe o plano, ou fica no Grátis.`}>
          <div className="overflow-x-auto rounded-md border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
            <table className="w-full min-w-[640px] text-left text-[15px]">
              <thead className="border-b border-zinc-200 text-[13px] text-zinc-500 dark:border-zinc-800 dark:text-zinc-400">
                <tr>
                  <th className="px-5 py-3 font-medium">Plano</th>
                  <th className="px-5 py-3 text-right font-medium">Por mês</th>
                  <th className="px-5 py-3 font-medium">Inclui</th>
                  <th className="px-5 py-3 font-medium">Limites</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {PLANOS.map((p) => (
                  <tr key={p.id} className="align-top">
                    <td className="px-5 py-4 font-semibold whitespace-nowrap">{p.nome}</td>
                    <td className="px-5 py-4 text-right font-semibold whitespace-nowrap tabular-nums">{reais(p.precoMensal)}</td>
                    <td className="px-5 py-4 text-zinc-600 dark:text-zinc-400">{p.resumo}.</td>
                    <td className="px-5 py-4 text-[14px] text-zinc-500 dark:text-zinc-400">
                      {p.limites.lojas} {p.limites.lojas === 1 ? 'lotérica' : 'lotéricas'} · {p.limites.pessoas} pessoas · {p.limites.monitoradas} monitoradas
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-4 text-[14px] text-zinc-500 dark:text-zinc-400">Valores por conta, por mês, no Pix ou no cartão. Cancele quando quiser.</p>
        </Secao>

        {/* perguntas */}
        <Secao id="perguntas" fundo titulo="Perguntas frequentes">
          <div className="grid max-w-[860px] divide-y divide-zinc-200 border-y border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
            {perguntas.map((q) => (
              <details key={q.p} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                  {q.p}
                  <span aria-hidden className="text-[22px] leading-none font-normal text-sky-700 transition-transform group-open:rotate-45 dark:text-sky-300">
                    +
                  </span>
                </summary>
                <p className="mt-3 max-w-[720px] text-[15.5px] text-zinc-600 dark:text-zinc-400">{q.r}</p>
              </details>
            ))}
          </div>
        </Secao>

        {/* chamada final */}
        <section className="mx-auto max-w-[1180px] px-4 py-14 sm:px-6 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-6 border-t border-zinc-300 pt-8 dark:border-zinc-700">
            <div>
              <h2 className="text-[24px] leading-tight font-semibold tracking-[-0.02em] sm:text-[28px]">{demo ? 'Veja as telas com dados de exemplo' : 'Teste com a sua lotérica'}</h2>
              <p className="mt-2 max-w-[560px] text-[16px] text-zinc-600 dark:text-zinc-400">
                {demo ? 'A demonstração usa lotéricas fictícias e roda no seu navegador.' : `Cadastre a lotérica pelo código da CAIXA e use tudo por ${DIAS_TESTE} dias.`}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href={acaoPrincipal.href} className="botao botao-primario h-11 px-5 text-[15px]">
                {acaoPrincipal.texto}
              </Link>
              {demo ? null : (
                <Link href="/entrar" className="botao h-11 px-5 text-[15px]">
                  Entrar
                </Link>
              )}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-zinc-200 dark:border-zinc-800">
        <div className="mx-auto grid max-w-[1180px] gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_auto]">
          <div>
            <MarcaRadar />
            <p className="mt-4 max-w-[560px] text-[13px] text-zinc-500 dark:text-zinc-400">
              O Radar Lotérico é um serviço independente e não tem relação com a Caixa Econômica Federal. Loterias CAIXA e os nomes das modalidades pertencem à CAIXA. Vendas,
              sobras e colocações de terceiros são estimativas a partir da vitrine pública. Jogo proibido para menores de 18 anos.
            </p>
          </div>
          <nav aria-label="Rodapé" className="flex flex-wrap gap-x-6 gap-y-2 text-[14px] text-zinc-600 lg:justify-end dark:text-zinc-400">
            {demo ? (
              <Link href="/" className="hover:text-zinc-900 dark:hover:text-white">
                Demonstração
              </Link>
            ) : (
              <>
                <Link href="/entrar" className="hover:text-zinc-900 dark:hover:text-white">
                  Entrar
                </Link>
                <Link href="/cadastro" className="hover:text-zinc-900 dark:hover:text-white">
                  Criar conta
                </Link>
                {demoUrl ? (
                  <a href={demoUrl} target="_blank" rel="noopener noreferrer" className="hover:text-zinc-900 dark:hover:text-white">
                    Demonstração
                  </a>
                ) : null}
              </>
            )}
            <a href="#perguntas" className="hover:text-zinc-900 dark:hover:text-white">
              Perguntas
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
}
