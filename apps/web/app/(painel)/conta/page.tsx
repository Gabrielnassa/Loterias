import { CabecalhoPagina } from '@/components/moldura/CabecalhoPagina';
import Link from 'next/link';
import { souAdmin } from '@/lib/comunicados';
import { NOME_PAPEL, CONFIRMACAO_EXCLUSAO, PRAZO_EXCLUSAO_DIAS } from '@radar/core';
import { FormAcao, MensagemDaConsulta } from '@/components/FormAcao';
import { contexto } from '@/lib/contexto';

export const dynamic = 'force-dynamic';
export const metadata = { title: 'Minha conta' };

type Props = { searchParams: Promise<Record<string, string | undefined>> };

export default async function MinhaConta({ searchParams }: Props) {
  const sp = await searchParams;
  const ctx = await contexto();
  if (!ctx) {
    return (
      <div className="cartao space-y-2 text-sm">
        <h1 className="text-lg font-semibold">Minha conta</h1>
        <p>
          As contas estão desligadas (sem banco): o painel abre sem login e as lotéricas vêm de RADAR_MINHA_LOTERICA.{' '}
          <Link className="link" href="/entrar">
            Saiba como ligar
          </Link>
          .
        </p>
      </div>
    );
  }
  return (
    <div className="space-y-6">
      <CabecalhoPagina titulo="Minha conta">
        {ctx.usuario.email}
      </CabecalhoPagina>
      <MensagemDaConsulta ok={sp.ok} erro={sp.erro} />
      {souAdmin(ctx.usuario.email) ? (
        <p className="cartao text-sm">
          Você administra o sistema:{' '}
          <a className="link" href="/admin/lotericas">
            aprovar lotéricas cadastradas
          </a>{' '}
          ·{' '}
          <a className="link" href="/comunicados">
            moderar o mural
          </a>
        </p>
      ) : null}

      {ctx.plano ? (
        <section className="cartao flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            Plano da conta: <strong>{ctx.plano.nome}</strong>
            {ctx.plano.diasRestantesTeste ? ` (teste grátis, faltam ${ctx.plano.diasRestantesTeste} dias)` : ''}
          </span>
          {ctx.telas.includes('plano') ? (
            <Link className="botao" href="/planos">
              Ver planos
            </Link>
          ) : null}
        </section>
      ) : null}

      <section className="cartao space-y-3">
        <h2 className="font-semibold">Perfil</h2>
        <FormAcao acao="/api/conta" className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="acao" value="perfil" />
          <label className="flex flex-col gap-1">
            <span className="rotulo">Nome</span>
            <input name="nome" defaultValue={ctx.usuario.nome} required minLength={2} className="campo w-72" />
          </label>
          <button type="submit" className="botao botao-primario">
            Salvar
          </button>
        </FormAcao>
      </section>

      <section className="cartao space-y-3">
        <h2 className="font-semibold">{ctx.usuario.temSenha ? 'Trocar a senha' : 'Criar uma senha'}</h2>
        <p className="text-sm text-zinc-500">Sem senha, você entra pelo link que chega no e-mail. Trocar a senha encerra as outras sessões.</p>
        <FormAcao acao="/api/auth/senha" limpar className="flex flex-wrap items-end gap-3">
          {ctx.usuario.temSenha ? (
            <label className="flex flex-col gap-1">
              <span className="rotulo">Senha atual</span>
              <input name="atual" type="password" required autoComplete="current-password" className="campo w-56" />
            </label>
          ) : null}
          <label className="flex flex-col gap-1">
            <span className="rotulo">Nova senha (8+ com letras e números)</span>
            <input name="nova" type="password" required minLength={8} autoComplete="new-password" className="campo w-56" />
          </label>
          <button type="submit" className="botao botao-primario">
            Salvar senha
          </button>
        </FormAcao>
      </section>

      <section className="cartao space-y-3">
        <h2 className="font-semibold">Contas de que você participa</h2>
        <ul className="divide-y divide-zinc-100 text-sm dark:divide-zinc-800">
          {ctx.contas.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                {c.nome} <span className="text-zinc-500">({NOME_PAPEL[c.papel].toLowerCase()})</span>
              </span>
              {c.id === ctx.conta?.id ? (
                <span className="text-xs text-sky-600">conta ativa</span>
              ) : (
                <FormAcao acao="/api/auth/trocar-conta">
                  <input type="hidden" name="conta" value={c.id} />
                  <button type="submit" className="botao">
                    Usar esta conta
                  </button>
                </FormAcao>
              )}
            </li>
          ))}
          {!ctx.contas.length ? <li className="py-2 text-zinc-500">Nenhuma. Crie uma abaixo ou aceite um convite.</li> : null}
        </ul>
        {ctx.conta && ctx.papel !== 'responsavel' ? (
          <FormAcao acao="/api/equipe" confirmar={`Sair da conta ${ctx.conta.nome}?`}>
            <input type="hidden" name="acao" value="remover-membro" />
            <input type="hidden" name="usuario" value={ctx.usuario.id} />
            <button type="submit" className="text-xs text-red-600 underline-offset-2 hover:underline">
              Sair da conta {ctx.conta.nome}
            </button>
          </FormAcao>
        ) : null}
      </section>

      <section className="cartao space-y-3">
        <h2 className="font-semibold">Criar outra conta</h2>
        <p className="text-sm text-zinc-500">Para outra empresa (outro grupo de lotéricas). Você vira o responsável dela.</p>
        <FormAcao acao="/api/conta" limpar className="flex flex-wrap items-end gap-3">
          <input type="hidden" name="acao" value="criar-conta" />
          <label className="flex flex-col gap-1">
            <span className="rotulo">Nome da conta</span>
            <input name="nome" required minLength={2} className="campo w-56" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Código da 1ª lotérica</span>
            <input name="codigo" required className="campo w-40" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="rotulo">Nome da lotérica</span>
            <input name="nome_loja" className="campo w-56" />
          </label>
          <button type="submit" className="botao botao-primario">
            Criar
          </button>
        </FormAcao>
      </section>

      <section className="cartao space-y-3 border-rose-300 dark:border-rose-500/30">
        <h2 className="font-semibold">Excluir minha conta</h2>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          A sua conta é bloqueada na hora (você sai de todos os aparelhos e os avisos param) e os seus dados são apagados em até {PRAZO_EXCLUSAO_DIAS} dias: nome,
          e-mail, sessões, aparelhos e notificações. Se você for a única pessoa de uma conta, ela vai junto (lojas, equipe, gestão da loja, site e assinatura).
          Se for responsável por uma conta com outras pessoas, passe a responsabilidade em Equipe antes. Os dados públicos da vitrine da CAIXA não são dados
          pessoais e continuam no sistema.
        </p>
        <FormAcao acao="/api/conta" className="flex flex-wrap items-end gap-2" confirmar="Bloquear e excluir a sua conta? Depois do prazo não dá para desfazer.">
          <input type="hidden" name="acao" value="excluir-conta" />
          <label className="flex flex-col gap-1">
            <span className="rotulo">Para confirmar, digite {CONFIRMACAO_EXCLUSAO}</span>
            <input name="confirmacao" required autoComplete="off" className="campo w-40" />
          </label>
          <button type="submit" className="botao border-rose-400 text-rose-700 dark:text-rose-300">
            Excluir minha conta
          </button>
        </FormAcao>
      </section>
    </div>
  );
}
