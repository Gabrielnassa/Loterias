# Matriz de permissões

Tudo é conferido **no servidor**: o porteiro (`apps/web/middleware.ts`) valida a sessão, classifica a rota
(`classificarRota` em `packages/core/contas/permissoes.ts`) e barra a tela que o papel ou o plano não libera; as
rotas de API repetem a checagem (conta, loja, papel). O contexto vai num cabeçalho interno; o que vier do navegador
com o mesmo nome é descartado. Atualizado em 02/12/2026.

## Papéis (por conta)

| Tela | Responsável | Sócio | Colaborador |
| --- | :-: | :-: | :-: |
| Raio-X de Abertura (início, ranking, Elite e Top, comparar, ao vivo, concorrência, concorrentes por distância) | ✓ | ✓ | ✓ padrão |
| Monitoradas e alertas da abertura | ✓ | ✓ | se marcado |
| Mercado (monitoramento, Vai zerar?, filas, estatísticas, Mega da Virada) | ✓ | ✓ | se marcado |
| Bolões MKP (com detalhe do bolão) | ✓ | ✓ | ✓ padrão |
| Financeiro MKP | ✓ | ✓ | se marcado |
| Conferência | ✓ | ✓ | ✓ padrão |
| Posição na abertura | ✓ | ✓ | se marcado |
| Sugestões | ✓ | ✓ | se marcado |
| Simulador de posição | ✓ | ✓ | se marcado |
| Cronômetro da abertura | ✓ | ✓ | ✓ padrão |
| Meu site | ✓ | ✓ | se marcado |
| Mídias (artes) | ✓ | ✓ | se marcado |
| Ferramentas (calendário, simulador de bolões, Loteca) | ✓ | ✓ | ✓ padrão |
| Gestão: caixas e fechamento | ✓ | ✓ | ✓ padrão |
| Gestão: fiados | ✓ | ✓ | ✓ padrão |
| Gestão: fluxo de caixa, despesas e DRE | ✓ | ✓ | se marcado |
| Equipe e lojas (inclui a Atividade da conta) | ✓ | ✓ (gerencia só colaboradores) | nunca |
| Plano e cobrança | ✓ | nunca | nunca |
| Conta, notificações, ajuda, curso, comunicados, status | ✓ | ✓ | ✓ |

- **Colaborador**: só as telas marcadas no convite (padrão acima) e, se marcado, só algumas lojas; nunca equipe
  nem plano. Dados de lojas fora da lista dele não aparecem em nenhuma tela nem alerta.
- **Sócio**: tudo menos o plano; convida, altera e remove colaboradores (não sócios).
- **Responsável**: um por conta, transferível; não sai da conta sem transferir.

## Plano da conta

| Plano | Telas a mais | Limites (lojas / pessoas / monitoradas) |
| --- | --- | --- |
| Grátis | Raio-X, ferramentas, Bolões MKP, cronômetro, equipe, plano | 1 / 2 / 3 |
| Pro | Mercado, monitoradas, financeiro, conferência, posição, site, mídias | 2 / 5 / 15 |
| Pro+ | Sugestões e simulador de posição | (ver `core/planos/planos.ts`) |
| Gestão | Gestão da loja física | 10 / 40 / 50 |

A tela fora do plano manda para `/planos` (colaborador vê um aviso; API responde 402). `RADAR_PLANOS=livre`
(uso próprio) libera tudo. Preços e limites são provisórios.

## Administração do sistema

E-mails em `RADAR_ADMINS`:

| Ação | Quem |
| --- | --- |
| Aprovar ou recusar lotéricas cadastradas (`/admin/lotericas`) | Só administradores. Sem nenhum configurado, não há aprovação |
| Publicar e moderar o mural de comunicados | Só administradores (os demais mandam material para avaliação) |
| Informar o prêmio do próximo concurso (enquanto a CAIXA não publica) | Administradores; sem nenhum configurado, quem usa o painel |

## Sem login

Site público da lotérica (`/{slug}` e domínio próprio), `/api/site/*`, artes públicas, `/entrar`, `/cadastro`,
convite, link de acesso, webhook do Asaas (token próprio) e a API pública `/api/publica/v1` (chave da conta,
120 por minuto).
