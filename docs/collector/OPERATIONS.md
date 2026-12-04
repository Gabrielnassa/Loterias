# Operação do coletor

O coletor (`apps/worker`) lê a vitrine da CAIXA num navegador real, grava as leituras e gera os alertas. Ele só
lê: nunca compra, publica, responde a pergunta de idade, aceita termos ou faz login. Antes de ligar a coleta real,
veja [`FEASIBILITY.md`](FEASIBILITY.md) (termos de uso pendentes).

## Modos

| `FONTE` | O que lê | Precisa |
| --- | --- | --- |
| `simulada` | Abertura simulada (dados fictícios, o painel avisa) | nada |
| `caixa-navegador` | Lista geral da vitrine (cidade da conta → UF → Brasil, conforme `CAIXA_ESCOPOS`) | sessão de uma conta **dedicada**, preparada por uma pessoa, e `CAIXA_CONTA_DEDICADA=true` |
| `caixa-links` | Só os bolões das lotéricas em `CAIXA_LOTERICAS`, pelo link público | sessão com a pergunta de idade respondida por uma pessoa |

## Ritmo

- Dia todo: contagem a cada 60 s e varredura completa de 5 a 10 min por concurso.
- Abertura (T0 − 1 min até T0 + 60 min): 5 s até T0 + 30 min, 15 s depois, só o concurso que abriu. Se a leitura
  completa passar de 5 s, lê só a borda da 1ª fila e faz uma completa a cada 60 s.
- Mínimo de 3 s entre ações no navegador (`CAIXA_INTERVALO_MS`). Não diminua.
- T0 por concurso: previsto pela tabela `regras_abertura` e corrigido pelo 1º bolão visto.

## Rotina

| Quando | O quê | Onde |
| --- | --- | --- |
| Todo dia | Conferir o indicador de leitura no topo do painel (ok, atrasado, parado) | `/status` mostra buracos e leituras por hora |
| Sessão expirou (alerta "sessão da conta dedicada expirou") | Uma pessoa refaz a sessão | Servidor: `preparar-sessao-vnc.sh`; computador: opção 3 do `Radar.bat` |
| Pergunta de idade ou termos voltaram | Idem: a coleta para sozinha até uma pessoa responder | — |
| Desafio anti-robô, 401 ou 403 | A coleta **para** e avisa. Não insistir nem contornar; ver o que mudou no portal | logs do worker |
| Mudança no formato do JSON | Alerta de mudança de formato; atualizar o contrato em `packages/core/fonte/adaptadores/caixa-bruto.ts` com uma amostra real (sem nomes no git) | `MonitorSaudeFonte` |
| 1ª abertura real | Gravar e medir a ordem dentro da fila | `pnpm observar-abertura`, depois `pnpm analisar-abertura` → `VITRINE_ORDEM` |
| Toda semana | Conferir que o backup diário existe e testar uma restauração de vez em quando | `backups/` |

## Comandos úteis

```bash
docker compose logs -f worker
```

```bash
docker compose restart worker
```

```bash
docker compose ps
```

O worker toca `/tmp/radar-worker-vivo` a cada 30 s; o healthcheck do Docker reinicia o container se parar por
mais de 2 minutos. Partições de snapshots são criadas 8 dias à frente e apagadas depois de 90 dias, sozinhas.

## JSON bruto da 1ª sessão real (caçar campos que faltam)

Na 1ª sessão com a conta dedicada, ligue `CAIXA_GUARDAR_BRUTO=apps/worker/observacoes/bruto` (pasta fora do git; no
Docker, um volume montado). O adaptador `caixa-navegador` guarda o JSON das respostas que o próprio site pede nas
rotas de bolões (lista, lista por link, detalhe e parâmetros; NUNCA `usuarios/recuperar-dados`), sem os valores de
chaves pessoais (CPF, e-mail, telefone etc.), no máximo 2.000 arquivos por execução. Depois:

    pnpm caixa:cacar-campos -- apps/worker/observacoes/bruto

lista todas as chaves com exemplos e marca as candidatas a situação do bolão (esgotado / retirado / cancelado), cotas
impressas no balcão, cotas em confirmação e hora de inclusão. O que for confirmado vai para `docs/fonte-caixa.md`
(sem nomes de lotéricas) e vira migração + `normalizarBolao` + telas. Desligue a variável depois da caça.
