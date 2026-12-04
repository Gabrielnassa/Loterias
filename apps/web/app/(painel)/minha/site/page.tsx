import { Grafico } from '@/components/Grafico';
import { Indisponivel } from '@/components/Indisponivel';
import { Kpi } from '@/components/Kpi';
import { QrDoSite } from '@/components/QrDoSite';
import { fonteDeDados } from '@/lib/fonte-dados';
import { boloesBalcao } from '@/lib/balcao';
import { fmtDataCurta, fmtHora, fmtInt, fmtMoeda, fmtPct, NOME_MODALIDADE } from '@/lib/formato';
import { minhaLoterica, MinhaIndisponivel } from '@/lib/minha';
import { boloesDoSite, inscritosDoSite, metricasDoSiteNoPeriodo, sitesConhecidos, urlFachada, urlLogo } from '@/lib/site';
import { estadoDaLoja, FORMAS_VENDA, FUNDOS_SITE, linkComOrigem, MODOS_PREMIADOS, NOME_FORMA_VENDA, NOME_FUNDO_SITE, NOME_MODO_PREMIADOS, ORIGENS_VISITA, textoHorarios, type OrigemVisita } from '@radar/core';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Meu site' };

export default async function MeuSite({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const fonte = fonteDeDados();
  let loja;
  try {
    loja = await minhaLoterica(fonte, sp.loja ?? null);
  } catch (e) {
    if (e instanceof MinhaIndisponivel) return <Indisponivel mensagem={e.message} />;
    throw e;
  }
  const site = (await sitesConhecidos(fonte)).find((s) => s.loterica.codigoCaixa === loja.codigoCaixa);
  if (!site) return <Indisponivel mensagem="Sem site para esta lotérica: o nome não gera um endereço válido. Cadastre um slug." />;
  const m = await metricasDoSiteNoPeriodo(fonte, site, 30);
  const editavel = fonte.tipo === 'postgres';
  const balcao = editavel ? await boloesBalcao(fonte, loja.codigoCaixa) : [];
  const boloesMkp = await boloesDoSite(fonte, site).catch(() => []);
  const inscritos = await inscritosDoSite(fonte, site).catch(() => 0);
  const ocultos = new Set(site.boloesOcultos);
  const enderecoSite = `${process.env.RADAR_SITE_URL?.replace(/\/$/, '') ?? ''}/${site.slug}`;
  const logo = urlLogo(site);
  const fachada = urlFachada(site);
  const estado = estadoDaLoja(site.horarios, fonte.agora());
  // retorno do formulário: só na seção que foi salva (o de balcão volta sem `secao`)
  const retorno = (secao: string) =>
    sp.secao !== secao ? null : sp.erro ? <p className="text-sm text-rose-700 dark:text-rose-300">{sp.erro}</p> : sp.ok ? <p className="text-sm text-emerald-700 dark:text-emerald-400">Salvo.</p> : null;
  return (
    <div className="space-y-6">
      <section className="cartao space-y-2">
        <h2 className="text-lg font-semibold">Seu site público</h2>
        <p className="text-sm">
          Endereço:{' '}
          <a className="link" href={`/${site.slug}`} target="_blank" rel="noopener noreferrer">
            /{site.slug}
          </a>
          {site.dominio ? (
            <>
              {' '}
              e{' '}
              <a className="link" href={`https://${site.dominio}`} target="_blank" rel="noopener noreferrer">
                {site.dominio}
              </a>
            </>
          ) : null}{' '}
          · ver nos temas{' '}
          {([['classico', 'Clássico'], ['noite', 'Noite'], ['sorte', 'Sorte']] as const).map(([t, nome], i) => (
            <span key={t}>
              {i ? ', ' : ''}
              <a className="link" href={`/${site.slug}?tema=${t}`} target="_blank" rel="noopener noreferrer">
                {nome}
              </a>
            </span>
          ))}
        </p>
        <p className="text-xs text-zinc-500">Configuração: {site.origem === 'banco' ? 'banco' : site.origem === 'configuracao' ? 'variável RADAR_SITES' : 'padrão (complete abaixo)'}.</p>
        {!site.publicado ? <p className="text-sm font-semibold text-amber-700 dark:text-amber-400">O site está EM PAUSA: o visitante vê só o nome e o WhatsApp, e ele sai da busca do Google. Religue em "Dados do site".</p> : null}
      </section>
      <section className="cartao space-y-3">
        <h2 className="font-semibold">QR code do site</h2>
        <QrDoSite slug={site.slug} nome={site.loterica.nome} />
      </section>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Kpi rotulo="Visitas (30 dias)" valor={fmtInt(m.visitas)} />
        <Kpi rotulo="Pessoas" valor={fmtInt(m.pessoas)} detalhe="navegadores distintos (anônimo)" />
        <Kpi rotulo="Cliques WhatsApp" valor={fmtInt(m.whatsapp)} />
        <Kpi rotulo="Cliques CAIXA" valor={fmtInt(m.caixa)} />
        <Kpi rotulo="Carrinho" valor={fmtInt(m.carrinho)} detalhe={`conversão ${fmtPct(m.conversao)}`} />
      </div>
      <section className="cartao space-y-3">
        <h2 className="font-semibold">Links rastreados</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Use um link para cada lugar onde você divulga o site. As visitas aparecem separadas por origem (sem guardar quem é o visitante).</p>
        <div className="grid gap-2 md:grid-cols-2">
          {(['wa', 'ig', 'fb', 'qr'] as OrigemVisita[]).map((o) => (
            <label key={o} className="flex flex-col gap-1">
              <span className="rotulo">{ORIGENS_VISITA[o]}</span>
              <input readOnly value={linkComOrigem(enderecoSite, o)} className="campo font-mono text-xs" />
            </label>
          ))}
        </div>
        {m.porOrigem.length ? (
          <div className="overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Origem (30 dias)</th>
                <th className="text-right">Visitas</th>
                <th className="text-right">Pessoas</th>
              </tr>
            </thead>
            <tbody>
              {m.porOrigem.map((o) => (
                <tr key={o.origem ?? 'direto'}>
                  <td>{o.origem ? (ORIGENS_VISITA[o.origem as OrigemVisita] ?? o.origem) : 'Direto / outros'}</td>
                  <td className="tabular text-right">{fmtInt(o.visitas)}</td>
                  <td className="tabular text-right">{fmtInt(o.pessoas)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
        ) : null}
      </section>
      <section className="cartao">
        <Grafico titulo="Visitas por dia" tipo="barras" rotulos={m.porDia.map((d) => fmtDataCurta(d.dia))} series={[{ nome: 'visitas', valores: m.porDia.map((d) => d.visitas), cor: 'text-sky-500' }, { nome: 'WhatsApp', valores: m.porDia.map((d) => d.whatsapp), cor: 'text-emerald-500' }]} />
      </section>
      <section id="dados" className="cartao space-y-3">
        <h2 className="font-semibold">Dados do site</h2>
        {!editavel ? <p className="text-sm text-amber-700 dark:text-amber-400">Para editar, ligue o banco (DATABASE_URL). Na simulação vale a variável RADAR_SITES.</p> : null}
        {retorno('dados')}
        <form method="post" action={`/api/minha/site?loja=${loja.codigoCaixa}`} className="grid gap-3 md:grid-cols-2">
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="hidden" name="publicado" value="off" />
            <input type="checkbox" name="publicado" value="on" defaultChecked={site.publicado} disabled={!editavel} />
            <strong>Site no ar</strong> <span className="text-zinc-500">(desmarque para pôr em pausa: o visitante vê só o nome e o WhatsApp)</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Forma de venda</span>
            <select name="formaVenda" defaultValue={site.formaVenda} className="campo" disabled={!editavel}>
              {FORMAS_VENDA.map((f) => (
                <option key={f} value={f}>
                  {NOME_FORMA_VENDA[f]}
                </option>
              ))}
            </select>
            <span className="text-xs text-zinc-500">Sem número de WhatsApp, o site mostra só o botão da CAIXA.</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Aviso em destaque (opcional, até 240 letras)</span>
            <input name="aviso" defaultValue={site.aviso ?? ''} maxLength={240} placeholder="Ex.: Fechado na quarta (feriado). Bolões da Mega da Virada já à venda!" className="campo" disabled={!editavel} />
          </label>
          {(
            [
              ['slug', 'Endereço (slug)', site.slug],
              ['whatsapp', 'WhatsApp (com DDD)', site.whatsapp ?? ''],
              ['instagram', 'Instagram (sem @)', site.instagram ?? ''],
              ['endereco', 'Endereço da loja', site.endereco ?? ''],
              ['horarioSegSex', 'Horário seg a sex (ex.: 8h às 18h)', site.horarios.segSex ?? ''],
              ['horarioSabado', 'Horário sábado (ou "fechado")', site.horarios.sabado ?? ''],
              ['horarioDomingo', 'Horário domingo e feriados (ou "fechado")', site.horarios.domingo ?? ''],
              ['horario', 'Horário em texto livre (só se os de cima estiverem vazios)', site.horario ?? ''],
            ] as const
          ).map(([nome, rotulo, valor]) => (
            <label key={nome} className="flex flex-col gap-1">
              <span className="rotulo">{rotulo}</span>
              <input name={nome} defaultValue={valor} className="campo" disabled={!editavel} />
            </label>
          ))}
          <label className="flex flex-col gap-1">
            <span className="rotulo">Tema</span>
            <select name="tema" defaultValue={site.tema} className="campo" disabled={!editavel}>
              <option value="classico">Clássico (claro)</option>
              <option value="noite">Noite (escuro)</option>
              <option value="sorte">Sorte (verde)</option>
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Razão social (rodapé do site)</span>
            <input name="razaoSocial" defaultValue={site.razaoSocial ?? ''} className="campo" disabled={!editavel} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">CNPJ (rodapé do site)</span>
            <input name="cnpj" defaultValue={site.cnpj ?? ''} placeholder="00.000.000/0000-00" inputMode="numeric" className="campo" disabled={!editavel} />
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Destaque "Saiu aqui!" no topo do site</span>
            <select name="saiuAquiDias" defaultValue={String(site.saiuAquiDias)} className="campo" disabled={!editavel}>
              <option value="0">Desligado</option>
              {[7, 15, 30, 60, 90].map((d) => (
                <option key={d} value={d}>
                  Prêmios dos últimos {d} dias
                </option>
              ))}
            </select>
            <span className="text-xs text-zinc-500">Lista oficial de ganhadores da CAIXA (quando ela informa o nome da lotérica) e os seus bolões premiados.</span>
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="hidden" name="avisosVisitantes" value="off" />
            <input type="checkbox" name="avisosVisitantes" value="on" defaultChecked={site.avisosVisitantes} disabled={!editavel} />
            Visitantes podem pedir aviso de bolão novo no celular ({fmtInt(inscritos)} {inscritos === 1 ? 'inscrito' : 'inscritos'}; no máximo 1 aviso a cada 3 h, nunca entre 22h e 8h)
          </label>
          <label className="flex items-center gap-2 text-sm md:col-span-2">
            <input type="hidden" name="mostrarPremios" value="off" />
            <input type="checkbox" name="mostrarPremios" value="on" defaultChecked={site.mostrarPremios !== false} disabled={!editavel} />
            Mostrar no site os bolões premiados da loja (últimos 90 dias, da Conferência)
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Premiados em destaque</span>
            <select name="premiadosModo" defaultValue={site.premiadosModo} className="campo" disabled={!editavel}>
              {MODOS_PREMIADOS.map((m) => (
                <option key={m} value={m}>
                  {NOME_MODO_PREMIADOS[m]}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Fundo do topo do site</span>
            <select name="fundo" defaultValue={site.fundo} className="campo" disabled={!editavel}>
              {FUNDOS_SITE.map((f) => (
                <option key={f} value={f}>
                  {NOME_FUNDO_SITE[f]}
                </option>
              ))}
            </select>
            <span className="text-xs text-zinc-500">Com foto da fachada, a foto vale como fundo. Animação desligada para quem pede "reduzir movimento".</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Domínio próprio (opcional)</span>
            <input name="dominio" defaultValue={site.dominio ?? ''} placeholder="bolao.suafachada.com.br" className="campo" disabled={!editavel} />
            <span className="text-xs text-zinc-500">No DNS do domínio, crie um CNAME para o endereço deste sistema (ou um registro A para o IP do servidor). O HTTPS sai sozinho em alguns minutos.</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">ID do Pixel da Meta (opcional)</span>
            <input name="pixelMeta" defaultValue={site.pixelMeta ?? ''} placeholder="1234567890123456" inputMode="numeric" className="campo" disabled={!editavel} />
            <span className="text-xs text-zinc-500">Para anúncios no Instagram/Facebook. Só carrega depois que o visitante aceita o aviso de cookies (LGPD).</span>
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Tag do Google (opcional)</span>
            <input name="tagGoogle" defaultValue={site.tagGoogle ?? ''} placeholder="G-ABC123XYZ" className="campo" disabled={!editavel} />
            <span className="text-xs text-zinc-500">Google Analytics (G-…) ou Google Ads (AW-…). Também só depois do aceite.</span>
          </label>
          <label className="flex flex-col gap-1 md:col-span-2">
            <span className="rotulo">Sobre a lotérica</span>
            <textarea name="sobre" defaultValue={site.sobre ?? ''} rows={3} className="campo" disabled={!editavel} />
          </label>
          <div className="flex flex-wrap items-center gap-3 md:col-span-2">
            <button className="botao botao-primario" type="submit" disabled={!editavel}>
              Salvar
            </button>
            {textoHorarios(site.horarios) ? (
              <span className="text-xs text-zinc-500">
                No site: {textoHorarios(site.horarios)}
                {estado ? ` (${estado.texto})` : ''}
              </span>
            ) : null}
          </div>
        </form>
      </section>
      <section id="logo" className="cartao space-y-3">
        <h2 className="font-semibold">Logo da lotérica</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Aparece no topo do site e na prévia quando o link é compartilhado. PNG, JPEG ou WebP, até 300 KB (quadrada fica melhor).</p>
        {retorno('logo')}
        <div className="flex flex-wrap items-center gap-4">
          {logo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logo} alt="Logo atual" className="size-20 rounded-md border border-zinc-200 object-contain dark:border-zinc-700" />
          ) : (
            <span className="text-sm text-zinc-500">Sem logo.</span>
          )}
          <form method="post" encType="multipart/form-data" action={`/api/minha/site?loja=${loja.codigoCaixa}`} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="acao" value="logo" />
            <input type="file" name="logo" accept="image/png,image/jpeg,image/webp" className="text-sm" disabled={!editavel} />
            <button className="botao botao-primario" type="submit" disabled={!editavel}>
              Enviar
            </button>
          </form>
          {logo ? (
            <form method="post" encType="multipart/form-data" action={`/api/minha/site?loja=${loja.codigoCaixa}`}>
              <input type="hidden" name="acao" value="logo" />
              <input type="hidden" name="remover" value="1" />
              <button className="botao" type="submit" disabled={!editavel}>
                Tirar a logo
              </button>
            </form>
          ) : null}
        </div>
      </section>
      <section id="fachada" className="cartao space-y-3">
        <h2 className="font-semibold">Foto da fachada</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Fica no topo do site, atrás do nome da loja (com um véu escuro para o texto ler bem). PNG, JPEG ou WebP, até 600 KB, de preferência deitada.</p>
        <div className="flex flex-wrap items-center gap-4">
          {fachada ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={fachada} alt="Fachada atual" className="h-20 w-36 rounded-md border border-zinc-200 object-cover dark:border-zinc-700" />
          ) : (
            <span className="text-sm text-zinc-500">Sem foto.</span>
          )}
          <form method="post" encType="multipart/form-data" action={`/api/minha/site?loja=${loja.codigoCaixa}`} className="flex flex-wrap items-center gap-2">
            <input type="hidden" name="acao" value="fachada" />
            <input type="file" name="fachada" accept="image/png,image/jpeg,image/webp" className="text-sm" disabled={!editavel} />
            <button className="botao botao-primario" type="submit" disabled={!editavel}>
              Enviar
            </button>
          </form>
          {fachada ? (
            <form method="post" encType="multipart/form-data" action={`/api/minha/site?loja=${loja.codigoCaixa}`}>
              <input type="hidden" name="acao" value="fachada" />
              <input type="hidden" name="remover" value="1" />
              <button className="botao" type="submit" disabled={!editavel}>
                Tirar a foto
              </button>
            </form>
          ) : null}
        </div>
      </section>
      <section id="boloes-no-site" className="cartao space-y-3">
        <h2 className="font-semibold">Bolões do Marketplace no site</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">Os bolões que você tem à venda na vitrine da CAIXA aparecem no site sozinhos. Aqui dá para esconder um a um ou todos.</p>
        {retorno('boloes-no-site')}
        <form method="post" action={`/api/minha/site?loja=${loja.codigoCaixa}`} className="space-y-3">
          <input type="hidden" name="acao" value="boloes" />
          <label className="flex items-center gap-2 text-sm">
            <input type="hidden" name="mostrarBoloes" value="off" />
            <input type="checkbox" name="mostrarBoloes" value="on" defaultChecked={site.mostrarBoloes} disabled={!editavel} />
            Mostrar os bolões no site
          </label>
          {boloesMkp.length ? (
            <div className="overflow-x-auto">
              <table className="tabela whitespace-nowrap">
                <thead>
                  <tr>
                    <th>No site</th>
                    <th>Bolão</th>
                    <th className="text-right">Cota (com tarifa)</th>
                    <th className="text-right">Restam</th>
                  </tr>
                </thead>
                <tbody>
                  {boloesMkp.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <input type="hidden" name="todos" value={b.id} />
                        <input type="checkbox" name="mostrar" value={b.id} defaultChecked={!ocultos.has(b.id)} disabled={!editavel} aria-label={`Mostrar ${b.nomeModalidade} ${b.concurso} ${b.formato}`} />
                      </td>
                      <td>
                        {b.nomeModalidade} {b.concurso} <span className="font-mono text-xs">{b.formato}</span>
                      </td>
                      <td className="tabular text-right">{fmtMoeda(b.valorCota)}</td>
                      <td className="tabular text-right">
                        {fmtInt(b.disponiveis)}/{fmtInt(b.cotasTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="text-sm text-zinc-500">Nenhum bolão seu à venda agora.</p>
          )}
          <button className="botao botao-primario" type="submit" disabled={!editavel}>
            Salvar
          </button>
        </form>
      </section>
      <section id="balcao" className="cartao space-y-3">
        <h2 className="font-semibold">Bolões de balcão no site (só reserva)</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          Para Bolão CAIXA <strong>já registrado no terminal</strong> que você não colocou no Marketplace: o site mostra o bolão e o cliente reserva pelo WhatsApp; a cota só fica garantida quando a loja confirma.
          Bolão montado fora do terminal não pode ir para o site. Na dúvida, confirme com o seu gerente de rede da CAIXA. O bolão sai do site 1 hora antes do sorteio.
        </p>
        {sp.erro && !sp.secao ? <p className="text-sm text-rose-700 dark:text-rose-300">{sp.erro}</p> : null}
        {!editavel ? (
          <p className="text-sm text-amber-700 dark:text-amber-400">Precisa do banco (DATABASE_URL).</p>
        ) : (
          <>
            <form method="post" action={`/api/minha/balcao?loja=${loja.codigoCaixa}`} className="grid gap-3 md:grid-cols-4">
              <input type="hidden" name="acao" value="criar" />
              <label className="flex flex-col gap-1">
                <span className="rotulo">Loteria</span>
                <select name="modalidade" className="campo" defaultValue="mega-sena">
                  {['mega-sena', 'lotofacil', 'quina', 'dupla-sena', 'dia-de-sorte', 'timemania', 'lotomania', 'mais-milionaria', 'super-sete'].map((m) => (
                    <option key={m} value={m}>
                      {NOME_MODALIDADE[m]}
                    </option>
                  ))}
                </select>
              </label>
              {(
                [
                  ['concurso', 'Concurso', 'number'],
                  ['jogos', 'Jogos', 'number'],
                  ['numeros', 'Números por jogo', 'number'],
                  ['cotas', 'Cotas (total)', 'number'],
                  ['disponiveis', 'Cotas à venda', 'number'],
                  ['sorteioEm', 'Sorteio (data e hora)', 'datetime-local'],
                ] as const
              ).map(([nome, rotulo, tipo]) => (
                <label key={nome} className="flex flex-col gap-1">
                  <span className="rotulo">{rotulo}</span>
                  <input name={nome} type={tipo} required className="campo" min={tipo === 'number' ? 0 : undefined} />
                </label>
              ))}
              <label className="flex items-start gap-2 text-sm md:col-span-4">
                <input type="checkbox" name="registradoNoTerminal" required className="mt-1" />
                Declaro que este bolão foi registrado no terminal da CAIXA da lotérica (não é bolão informal).
              </label>
              <div>
                <button className="botao botao-primario" type="submit">
                  Colocar no site
                </button>
              </div>
            </form>
            {balcao.length ? (
              <div className="overflow-x-auto">
              <table className="tabela">
                <thead>
                  <tr>
                    <th>Bolão</th>
                    <th>Sorteio</th>
                    <th className="text-right">Cota (com tarifa)</th>
                    <th>Cotas à venda</th>
                    <th>No site</th>
                  </tr>
                </thead>
                <tbody>
                  {balcao.map((b) => (
                    <tr key={b.id}>
                      <td>
                        {b.nomeModalidade} {b.concurso} <span className="font-mono text-xs">{b.formato}</span>
                      </td>
                      <td className="tabular text-xs">
                        {fmtDataCurta(b.sorteioEm)} {fmtHora(b.sorteioEm).slice(0, 5)}
                      </td>
                      <td className="tabular text-right">{fmtMoeda(b.valorCota)}</td>
                      <td>
                        <form method="post" action={`/api/minha/balcao?loja=${loja.codigoCaixa}`} className="flex items-center gap-1">
                          <input type="hidden" name="acao" value="cotas" />
                          <input type="hidden" name="id" value={b.id} />
                          <input name="disponiveis" type="number" min={0} max={b.cotasTotal} defaultValue={b.disponiveis} className="campo w-20" />
                          <span className="text-xs text-zinc-500">/{b.cotasTotal}</span>
                          <button className="botao" type="submit">
                            ok
                          </button>
                        </form>
                      </td>
                      <td>
                        <form method="post" action={`/api/minha/balcao?loja=${loja.codigoCaixa}`} className="flex items-center gap-2">
                          <input type="hidden" name="acao" value={b.ativo ? 'ocultar' : 'mostrar'} />
                          <input type="hidden" name="id" value={b.id} />
                          <span className="text-xs">{b.noSite ? 'aparecendo' : b.ativo ? 'fora (sem cotas ou perto do sorteio)' : 'escondido'}</span>
                          <button className="botao" type="submit">
                            {b.ativo ? 'Esconder' : 'Mostrar'}
                          </button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            ) : (
              <p className="text-sm text-zinc-500">Nenhum bolão de balcão cadastrado.</p>
            )}
          </>
        )}
      </section>
    </div>
  );
}
