import { diaSP, ehModalidade, MODALIDADES, sorteiosDoDia, somarDias, type ModalidadeSlug } from '@radar/core';
import Link from 'next/link';
import { CompartilharArte } from '@/components/CompartilharArte';
import { IconeMenu } from '@/components/moldura/IconeMenu';
import { Indisponivel } from '@/components/Indisponivel';
import { VideoResultado } from '@/components/VideoResultado';
import { dadosDoVideo, dadosVideoDestaque, modalidadesComResultado } from '@/lib/artes-dados';
import { ESTILOS_BALCAO } from '@/lib/artes';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtDataCurta, fmtMoeda, NOME_MODALIDADE } from '@/lib/formato';
import { minhaLoterica, MinhaIndisponivel } from '@/lib/minha';
import { boloesDoSite, sitesConhecidos } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Mídias' };

const ARTES: [string, string, string][] = [
  ['boloes', 'Bolões disponíveis', 'Os bolões à venda agora, com o valor da cota'],
  ['amanha', 'Corre amanhã', 'Os sorteios de amanhã com o prêmio estimado'],
  ['premiado', 'Bolão premiado', 'O maior prêmio dos seus bolões em 30 dias, com os números acertados'],
  ['saiu-aqui', 'Saiu aqui!', 'Para comemorar o prêmio na lotérica'],
  ['adesivo', 'Adesivo "Bolões aqui"', 'Com o QR code do seu site: imprima para a vitrine e o balcão'],
];

const juntar = (xs: string[]) => (xs.length < 2 ? (xs[0] ?? '') : `${xs.slice(0, -1).join(', ')} e ${xs.at(-1)}`);

const NOME_ESTILO: Record<string, string> = { faixa: 'Faixa', cartaz: 'Cartaz (escuro)', minimo: 'Mínimo (branco)' };

function Arte({ url, titulo, desc, nome, alta = false }: { url: string; titulo: string; desc?: string; nome: string; alta?: boolean }) {
  return (
    <figure className="cartao space-y-2">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`${url}&tamanho=540`} alt={titulo} width={540} height={alta ? 960 : 540} className={`h-auto w-full rounded-lg ${alta ? 'mx-auto max-w-xs' : ''}`} loading="lazy" />
      <figcaption className="space-y-2.5 pt-1">
        <span className="block">
          <strong className="font-semibold">{titulo}</strong>
          {desc ? <span className="mt-0.5 block text-[12.5px] leading-snug text-zinc-500 dark:text-zinc-400">{desc}</span> : null}
        </span>
        <span className="flex gap-2">
          <CompartilharArte url={url} nome={nome} />
          <a className="botao" href={`${url}&baixar=1`}>
            Baixar
          </a>
        </span>
      </figcaption>
    </figure>
  );
}

export default async function Midias({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  let loja;
  try {
    loja = await minhaLoterica(fonte, sp.loja ?? null);
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const faixa = sp.faixa === 'nome' || sp.faixa === 'nenhuma' ? sp.faixa : 'completa';
  const frase = (sp.frase ?? '').slice(0, 60);
  const base = `loja=${loja.codigoCaixa}${faixa !== 'completa' ? `&faixa=${faixa}` : ''}${frase ? `&frase=${encodeURIComponent(frase)}` : ''}`;
  const q = (tipo: string, extra = '') => `/api/artes/${tipo}?${base}${extra}`;
  // resultados: os últimos 7 dias com sorteio (pelo calendário), um de cada loteria sorteada no dia escolhido
  const hoje = diaSP(fonte.agora());
  const diasComSorteio: string[] = [];
  for (let i = 0; diasComSorteio.length < 7 && i < 14; i++) {
    const d = somarDias(hoje, -i);
    if (sorteiosDoDia(d).sorteios.length) diasComSorteio.push(d);
  }
  const dia = sp.dia && diasComSorteio.includes(sp.dia) ? sp.dia : diasComSorteio[0]!;
  // com o banco, só as loterias que já têm resultado guardado (sem ele não há arte de verdade para mostrar)
  const comResultado = await modalidadesComResultado(fonte, dia).catch(() => null);
  const doDia = sorteiosDoDia(dia)
    .sorteios.map((s) => s.modalidade)
    .filter((m) => m !== 'loteca' && (!comResultado || comResultado.has(m)));
  // vídeo do resultado: a loteria escolhida, senão a 1ª do dia que já tem resultado
  const pedida = sp.vmod && (doDia as string[]).includes(sp.vmod) ? (sp.vmod as ModalidadeSlug) : null;
  let modVideo: ModalidadeSlug = pedida ?? doDia[0] ?? 'mega-sena';
  let video = await dadosDoVideo(fonte, { loja: loja.codigoCaixa, modalidade: modVideo, data: dia, frase });
  for (const m of pedida ? [] : doDia.slice(1)) {
    if (video) break;
    modVideo = m;
    video = await dadosDoVideo(fonte, { loja: loja.codigoCaixa, modalidade: m, data: dia, frase });
  }
  // vídeos de destaque: "Saiu aqui!" sempre; o maior bolão da Virada de novembro em diante (como a arte)
  const temVirada = Number(fonte.agora().toISOString().slice(5, 7)) >= 11;
  const tiposVideo: ['resultado' | 'saiu-aqui' | 'virada', string][] = [
    ['resultado', 'Resultado'],
    ['saiu-aqui', 'Saiu aqui!'],
    ...(temVirada ? [['virada', 'Maior bolão da Virada'] as ['virada', string]] : []),
  ];
  const tipoVideo = tiposVideo.find(([t]) => t === sp.video)?.[0] ?? 'resultado';
  const destaque = tipoVideo === 'resultado' ? null : await dadosVideoDestaque(fonte, tipoVideo, { loja: loja.codigoCaixa, frase });
  // story: um bolão à venda
  const site = (await sitesConhecidos(fonte)).find((s) => s.loterica.codigoCaixa === loja.codigoCaixa);
  // o que falta da loja no rodapé das artes
  const faltam = (
    [
      ['a logo', !!site?.logoEm],
      ['o WhatsApp', !!site?.whatsapp],
      ['o Instagram', !!site?.instagram],
      ['o endereço', !!site?.endereco],
    ] as [string, boolean][]
  )
    .filter(([, ok]) => !ok)
    .map(([nome]) => nome);
  const boloes = site ? await boloesDoSite(fonte, site).catch(() => []) : [];
  const bolao = boloes.find((b) => b.id === sp.bolao) ?? boloes[0] ?? null;
  // gerador de balcão
  const modBalcao: ModalidadeSlug = sp.bmod && ehModalidade(sp.bmod) ? sp.bmod : 'mega-sena';
  const balcao = { concurso: sp.bconc ?? '', jogos: sp.bjogos ?? '1', numeros: sp.bnum ?? '8', cotas: sp.bcotas ?? '10', sorteio: sp.bsorteio ?? '', estilo: sp.bestilo ?? 'faixa' };
  const extraBalcao = `&modalidade=${modBalcao}&concurso=${encodeURIComponent(balcao.concurso)}&jogos=${encodeURIComponent(balcao.jogos)}&numeros=${encodeURIComponent(balcao.numeros)}&cotas=${encodeURIComponent(balcao.cotas)}${balcao.sorteio ? `&sorteio=${encodeURIComponent(balcao.sorteio)}` : ''}`;
  const manter = (fora: string[]) =>
    Object.entries(sp)
      .filter(([k, v]) => v !== undefined && !fora.includes(k))
      .map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />);

  return (
    <div className="space-y-6">
      {faltam.length ? (
        <Link href={`/minha/site?loja=${loja.codigoCaixa}`} className="cartao group flex items-center gap-4 transition-colors hover:border-zinc-300 dark:hover:border-zinc-700">
          <span aria-hidden className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-white">
            <IconeMenu nome="imagem" className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <strong className="block text-[15px] font-semibold">As artes saem sem {juntar(faltam)}</strong>
            <span className="block text-[13px] text-zinc-500">O rodapé de cada arte usa os dados de Meu site. Preencha uma vez e todas as artes ficam com a sua marca.</span>
          </span>
          <span className="shrink-0 text-sm font-medium text-sky-700 group-hover:underline dark:text-sky-300">Completar →</span>
        </Link>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-zinc-500">A marca (nome, logo, WhatsApp, Instagram, endereço) vem de Meu site. Sem banco ou sem prêmio no período, as artes usam dados de demonstração.</p>
        <a className="botao" href={`/minha/midias/etiquetas?loja=${loja.codigoCaixa}`}>
          Imprimir etiquetas
        </a>
      </div>

      <form method="get" className="cartao flex flex-wrap items-end gap-3">
        {manter(['faixa', 'frase'])}
        <label className="flex flex-col gap-1">
          <span className="rotulo">Rodapé das artes</span>
          <select name="faixa" defaultValue={faixa} className="campo">
            <option value="completa">Nome, contatos e frase</option>
            <option value="nome">Só o nome (e a frase)</option>
            <option value="nenhuma">Sem faixa (fica o 18+)</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Frase da loja (opcional)</span>
          <input name="frase" defaultValue={frase} maxLength={60} placeholder="A sorte mora aqui" className="campo w-64" />
        </label>
        <button className="botao" type="submit">
          Aplicar nas artes
        </button>
      </form>

      {Number(fonte.agora().toISOString().slice(5, 7)) >= 11 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold">Mega da Virada</h2>
          <div className="grid gap-4 md:grid-cols-3">
            <Arte url={q('virada')} titulo="Contagem para a Virada" desc="Dias que faltam, prêmio estimado (com o banco) e a menor cota dos seus bolões da Virada" nome="mega-da-virada" />
          </div>
        </section>
      ) : null}

      {/* o aviso "arte pronta" do resultado traz para cá (?dia=&vmod=#resultado) */}
      <section id="resultado" className="scroll-mt-20 space-y-3">
        <h2 className="text-lg font-semibold">Resultados do dia</h2>
        <form method="get" className="flex flex-wrap items-end gap-2">
          {manter(['dia'])}
          {diasComSorteio.map((d) => (
            <button key={d} name="dia" value={d} className={`botao ${d === dia ? 'botao-primario' : ''}`} aria-pressed={d === dia} type="submit">
              {d === hoje ? 'hoje' : fmtDataCurta(d)}
            </button>
          ))}
        </form>
        {fonte.tipo === 'postgres' ? (
          <>
            {doDia.length ? null : <p className="text-sm text-zinc-500">Nenhum resultado guardado para este dia ainda. O coletor busca os resultados a cada 10 minutos depois do sorteio.</p>}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {doDia.map((m) => (
                <Arte key={m} url={q('resultado', `&modalidade=${m}&data=${dia}`)} titulo={`${NOME_MODALIDADE[m]} · ${fmtDataCurta(dia)}`} nome={`resultado-${m}-${dia}`} />
              ))}
            </div>
            <p className="text-xs text-zinc-500">Cada arte usa o resultado oficial daquele dia (ou o último antes dele, se ainda não saiu).</p>
          </>
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            <Arte url={q('resultado', '&modalidade=mega-sena')} titulo="Exemplo" desc="Sem banco, só o resultado real da Mega-Sena 3.088; com o coletor ligado, sai uma arte por loteria sorteada no dia" nome="resultado-exemplo" />
          </div>
        )}
      </section>

      <section id="video" className="scroll-mt-20 space-y-3">
        <div>
          <h2 className="text-lg font-semibold">Vídeos</h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {tipoVideo === 'resultado'
              ? 'As dezenas entram uma a uma, depois o resultado e o prêmio do próximo concurso, com a sua marca no rodapé.'
              : tipoVideo === 'saiu-aqui'
                ? 'O maior prêmio da loja nos últimos 30 dias: o valor conta até o total, depois a faixa e os parabéns.'
                : 'O maior bolão da Mega da Virada que você tem à venda: valor, jogos, cotas e os dias que faltam.'}
          </p>
        </div>
        <nav aria-label="Escolher o vídeo" className="flex flex-wrap gap-2">
          {tiposVideo.map(([t, nome]) => {
            const ps = new URLSearchParams(Object.entries(sp).filter((e): e is [string, string] => e[1] !== undefined && e[0] !== 'video'));
            if (t !== 'resultado') ps.set('video', t);
            return (
              <Link key={t} href={`/minha/midias?${ps.toString()}#video`} className={`botao ${t === tipoVideo ? 'botao-primario' : ''}`} aria-current={t === tipoVideo ? 'page' : undefined}>
                {nome}
              </Link>
            );
          })}
        </nav>
        {destaque ? (
          <VideoResultado dados={destaque} nomeArquivo={destaque.tipo === 'virada' ? 'maior-bolao-da-virada' : 'saiu-aqui'} />
        ) : (
          <>
            {fonte.tipo === 'postgres' && doDia.length > 1 ? (
              <form method="get" className="flex flex-wrap items-end gap-2">
                {manter(['vmod'])}
                {doDia.map((m) => (
                  <button key={m} name="vmod" value={m} className={`botao ${m === modVideo ? 'botao-primario' : ''}`} aria-pressed={m === modVideo} type="submit">
                    {NOME_MODALIDADE[m]}
                  </button>
                ))}
              </form>
            ) : null}
            {video ? (
              <VideoResultado dados={video} nomeArquivo={`resultado-${video.modalidade}-${video.concurso}`} />
            ) : (
              <p className="text-sm text-zinc-500">Ainda não há resultado da {NOME_MODALIDADE[modVideo]} até {fmtDataCurta(dia)}. Ele chega pelo coletor uns minutos depois do sorteio.</p>
            )}
          </>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Story de um bolão à venda</h2>
        {boloes.length ? (
          <form method="get" className="flex flex-wrap items-end gap-2">
            {manter(['bolao'])}
            <label className="flex min-w-0 max-w-full flex-col gap-1">
              <span className="rotulo">Bolão</span>
              <select name="bolao" defaultValue={bolao?.id} className="campo max-w-full">
                {boloes.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.nomeModalidade} {b.concurso} · {b.formato} · {fmtMoeda(b.valorCota)} · restam {b.disponiveis}
                  </option>
                ))}
              </select>
            </label>
            <button className="botao" type="submit">
              Gerar
            </button>
          </form>
        ) : (
          <p className="text-sm text-zinc-500">Nenhum bolão seu à venda agora: o story abaixo é um exemplo.</p>
        )}
        <div className="max-w-sm">
          <Arte url={q('story', bolao ? `&bolao=${encodeURIComponent(bolao.id)}` : '')} titulo="Story (1080 x 1920)" desc="Loteria, sorteio, prêmio, jogos, cota e cotas que restam" nome="story-bolao" alta />
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Arte de bolão de balcão</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Para o Bolão CAIXA que você registrou no terminal. O valor da cota sai do simulador (regras oficiais), já com a tarifa.</p>
        <form method="get" className="cartao grid gap-3 md:grid-cols-4">
          {manter(['bmod', 'bconc', 'bjogos', 'bnum', 'bcotas', 'bsorteio', 'bestilo'])}
          <label className="flex flex-col gap-1">
            <span className="rotulo">Loteria</span>
            <select name="bmod" defaultValue={modBalcao} className="campo">
              {(['mega-sena', 'lotofacil', 'quina', 'dupla-sena', 'dia-de-sorte', 'timemania', 'lotomania', 'mais-milionaria', 'super-sete'] as ModalidadeSlug[]).map((m) => (
                <option key={m} value={m}>
                  {MODALIDADES[m].nome}
                </option>
              ))}
            </select>
          </label>
          {(
            [
              ['bconc', 'Concurso', balcao.concurso, 'number'],
              ['bjogos', 'Jogos', balcao.jogos, 'number'],
              ['bnum', 'Números por jogo', balcao.numeros, 'number'],
              ['bcotas', 'Cotas', balcao.cotas, 'number'],
              ['bsorteio', 'Sorteio', balcao.sorteio, 'datetime-local'],
            ] as const
          ).map(([nome, rotulo, valor, tipo]) => (
            <label key={nome} className="flex flex-col gap-1">
              <span className="rotulo">{rotulo}</span>
              <input name={nome} type={tipo} defaultValue={valor} className="campo" min={tipo === 'number' ? 1 : undefined} />
            </label>
          ))}
          <label className="flex flex-col gap-1">
            <span className="rotulo">Estilo</span>
            <select name="bestilo" defaultValue={balcao.estilo} className="campo">
              {ESTILOS_BALCAO.map((e) => (
                <option key={e} value={e}>
                  {NOME_ESTILO[e]}
                </option>
              ))}
            </select>
          </label>
          <div className="flex items-end">
            <button className="botao" type="submit">
              Gerar
            </button>
          </div>
        </form>
        <div className="grid gap-4 md:grid-cols-3">
          {ESTILOS_BALCAO.map((e) => (
            <Arte key={e} url={q('balcao', `${extraBalcao}&estilo=${e}`)} titulo={`Balcão · ${NOME_ESTILO[e]}`} nome={`balcao-${e}`} />
          ))}
        </div>
        <p className="text-xs text-zinc-500">Se os números não formarem um bolão válido (limites oficiais), a imagem não é gerada: confira no Simulador de bolões.</p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Mais artes</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {ARTES.map(([tipo, titulo, desc]) => (
            <Arte key={tipo} url={q(tipo)} titulo={titulo} desc={desc} nome={`arte-${tipo}`} />
          ))}
        </div>
      </section>
    </div>
  );
}
