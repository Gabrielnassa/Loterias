import QRCode from 'qrcode';
import { limitarAjuste, MODELOS_FOLHA, modeloFolha, posicoesEtiquetas } from '@radar/core';
import { BotaoImprimir } from '@/components/BotaoImprimir';
import { Indisponivel } from '@/components/Indisponivel';
import { fonteDeDados } from '@/lib/fonte-dados';
import { fmtMoeda } from '@/lib/formato';
import { minhaLoterica, MinhaIndisponivel } from '@/lib/minha';
import { boloesDoSite, sitesConhecidos } from '@/lib/site';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Etiquetas' };

type Modelo = 'recibo' | 'contato' | 'texto';
const MODELOS: [Modelo, string][] = [
  ['recibo', 'Cota de bolão (para colar no recibo)'],
  ['contato', 'Contato da loja (WhatsApp, site e QR)'],
  ['texto', 'Texto livre (até 3 linhas)'],
];

const fone = (w: string) => w.replace(/^55(\d{2})(\d{4,5})(\d{4})$/, '($1) $2-$3');

/**
 * Etiquetas adesivas de 25,4 mm (A4 e Carta) com textos próprios: cota de bolão, contato da loja ou texto livre.
 * Imprime pelo navegador em tamanho real (ou salva em PDF); a página de teste mostra os contornos para acertar
 * a impressora com o ajuste em mm.
 */
export default async function Etiquetas({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  let loja;
  try {
    loja = await minhaLoterica(fonte, sp.loja ?? null);
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const folha = modeloFolha(sp.folha);
  const modelo: Modelo = sp.modelo === 'contato' || sp.modelo === 'texto' ? sp.modelo : 'recibo';
  const teste = sp.teste === '1';
  const dx = limitarAjuste(sp.dx);
  const dy = limitarAjuste(sp.dy);
  const posicoes = posicoesEtiquetas(folha, { inicio: Number(sp.inicio) || 1, ...(sp.quantidade ? { quantidade: Number(sp.quantidade) } : {}), dx, dy });
  const site = (await sitesConhecidos(fonte)).find((s) => s.loterica.codigoCaixa === loja.codigoCaixa);
  const boloes = site ? await boloesDoSite(fonte, site).catch(() => []) : [];
  const bolao = boloes.find((b) => b.id === sp.bolao) ?? null;
  const base = process.env.RADAR_SITE_URL?.replace(/\/+$/, '');
  const urlSite = site?.dominio ? `https://${site.dominio}` : base && site ? `${base}/${site.slug}` : null;
  const qr = urlSite ? await QRCode.toString(`${urlSite}${urlSite.includes('?') ? '&' : '?'}o=qr`, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }) : null;
  const linhasLivres = [sp.l1, sp.l2, sp.l3].map((x) => (x ?? '').slice(0, 60)).filter(Boolean);
  const nome = loja.nome;

  const conteudo = () => {
    if (teste) return null;
    if (modelo === 'texto') {
      return (
        <div className="flex h-full flex-col justify-center gap-[0.6mm] px-[2.5mm] text-center">
          {(linhasLivres.length ? linhasLivres : [nome]).map((t, i) => (
            <div key={i} className={i === 0 ? 'text-[3.6mm] font-bold leading-tight' : 'text-[2.8mm] leading-tight'}>
              {t}
            </div>
          ))}
        </div>
      );
    }
    const comQr = !!qr && modelo === 'contato';
    return (
      <div className="flex h-full items-center gap-[2mm] px-[2.5mm]">
        <div className="flex min-w-0 flex-1 flex-col gap-[0.5mm] leading-tight">
          <div className="truncate text-[3.3mm] font-bold">{nome}</div>
          {modelo === 'recibo' ? (
            <>
              <div className="truncate text-[2.7mm]">{bolao ? `Bolão ${bolao.nomeModalidade} ${bolao.concurso} · ${bolao.formato}` : 'Bolão CAIXA · concurso ______'}</div>
              <div className="text-[2.7mm]">
                Cota ____ de {bolao ? bolao.cotasTotal : '____'}
                {bolao ? ` · ${fmtMoeda(bolao.valorCota)}` : ''}
              </div>
              <div className="truncate text-[2.3mm]">{site?.whatsapp ? `Resultado e prêmio: WhatsApp ${fone(site.whatsapp)}` : 'Guarde este recibo até a conferência'}</div>
            </>
          ) : (
            <>
              {site?.whatsapp ? <div className="text-[2.8mm]">WhatsApp {fone(site.whatsapp)}</div> : null}
              {site?.instagram ? <div className="text-[2.6mm]">@{site.instagram}</div> : null}
              <div className="truncate text-[2.4mm]">{urlSite ? urlSite.replace(/^https?:\/\//, '') : 'Bolões oficiais CAIXA'}</div>
            </>
          )}
        </div>
        {comQr ? <div className="size-[19mm] shrink-0 [&_svg]:size-full" dangerouslySetInnerHTML={{ __html: qr! }} /> : null}
      </div>
    );
  };

  const papel = folha.papel === 'A4' ? 'A4' : 'letter';
  const escala = 0.62;
  return (
    <div className="mx-auto max-w-5xl space-y-4 print:max-w-none">
      {/* papel e margens da impressão; o formulário some na hora de imprimir (globals.css) */}
      <style>{`@page { size: ${papel}; margin: 0; }`}</style>
      <div className="nao-imprimir flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-xl font-semibold">Etiquetas · {nome}</h1>
        <a className="link text-sm" href={`/minha/midias?loja=${loja.codigoCaixa}`}>
          voltar para Mídias
        </a>
      </div>
      <form method="get" className="cartao nao-imprimir grid gap-3 md:grid-cols-4">
        <input type="hidden" name="loja" value={loja.codigoCaixa} />
        <label className="flex flex-col gap-1 md:col-span-2">
          <span className="rotulo">Folha</span>
          <select name="folha" defaultValue={folha.id} className="campo">
            {MODELOS_FOLHA.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nome}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 md:col-span-2">
          <span className="rotulo">Conteúdo</span>
          <select name="modelo" defaultValue={modelo} className="campo">
            {MODELOS.map(([id, n]) => (
              <option key={id} value={id}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 md:col-span-2">
          <span className="rotulo">Bolão (para a cota)</span>
          <select name="bolao" defaultValue={bolao?.id ?? ''} className="campo">
            <option value="">em branco (preencher à mão)</option>
            {boloes.map((b) => (
              <option key={b.id} value={b.id}>
                {b.nomeModalidade} {b.concurso} · {b.formato} · {fmtMoeda(b.valorCota)}
              </option>
            ))}
          </select>
        </label>
        {(['l1', 'l2', 'l3'] as const).map((k, i) => (
          <label key={k} className="flex flex-col gap-1">
            <span className="rotulo">Texto livre, linha {i + 1}</span>
            <input name={k} defaultValue={sp[k] ?? ''} maxLength={60} className="campo" />
          </label>
        ))}
        <label className="flex flex-col gap-1">
          <span className="rotulo">Começar na etiqueta nº</span>
          <input name="inicio" type="number" min={1} max={folha.colunas * folha.linhas} defaultValue={sp.inicio ?? '1'} className="campo" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Quantas (vazio = até o fim)</span>
          <input name="quantidade" type="number" min={1} defaultValue={sp.quantidade ?? ''} className="campo" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Ajuste horizontal (mm)</span>
          <input name="dx" defaultValue={String(dx)} inputMode="decimal" className="campo" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="rotulo">Ajuste vertical (mm)</span>
          <input name="dy" defaultValue={String(dy)} inputMode="decimal" className="campo" />
        </label>
        <label className="flex items-center gap-2 text-sm md:col-span-2">
          <input type="checkbox" name="teste" value="1" defaultChecked={teste} />
          Página de teste (só os contornos, para conferir o alinhamento numa folha comum)
        </label>
        <div className="flex flex-wrap items-end gap-2 md:col-span-2">
          <button className="botao" type="submit">
            Atualizar
          </button>
          <BotaoImprimir />
        </div>
        <p className="text-xs text-zinc-500 md:col-span-4">
          Na janela de impressão: papel {folha.papel === 'A4' ? 'A4' : 'Carta'}, escala 100% (&quot;tamanho real&quot;, sem &quot;ajustar à página&quot;) e sem margens. Imprima primeiro a página de teste numa folha
          comum, coloque por cima da folha de etiquetas contra a luz e ajuste os milímetros se precisar.
        </p>
      </form>

      <div className="folha-previa overflow-x-auto">
        <div className="folha-previa" style={{ width: `${folha.larguraPapel * escala}mm`, height: `${folha.alturaPapel * escala}mm` }}>
          <div
            className="imprimir relative bg-white text-black shadow-md"
            style={{ width: `${folha.larguraPapel}mm`, height: `${folha.alturaPapel}mm`, transform: `scale(${escala})`, transformOrigin: 'top left', fontFamily: 'Arial, Helvetica, sans-serif' }}
          >
            {(teste ? posicoesEtiquetas(folha, { dx, dy }) : posicoes).map((p) => (
              <div
                key={p.numero}
                className={`absolute overflow-hidden ${teste ? 'flex items-center justify-center border border-black text-[4mm]' : ''}`}
                style={{ left: `${p.x}mm`, top: `${p.y}mm`, width: `${p.largura}mm`, height: `${p.altura}mm`, ...(teste ? {} : { outline: '0.2mm dashed rgba(0,0,0,0.12)' }) }}
              >
                {teste ? p.numero : conteudo()}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
