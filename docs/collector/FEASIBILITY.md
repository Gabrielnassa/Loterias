# Fase 0: viabilidade do coletor da vitrine de bolões da CAIXA

Atualizado em 02/12/2026. Fontes: observações no portal com um navegador real (21/11/2026, registradas em
[`docs/fonte-caixa.md`](../fonte-caixa.md)), uma foto real da vitrine de São Paulo (só agregados em
[`docs/observacoes/`](../observacoes/)), o adaptador `caixa-navegador` e os testes dele contra um portal falso.

## Veredito: **viável com limites**, condicionado a dois pontos que só uma pessoa resolve

| Condição | Estado |
| --- | --- |
| A lista geral da vitrine **exige login** | CONFIRMADA (21/11/2026). Decidido pelo dono em 21/11/2026: conta **dedicada** ao sistema, login feito por uma pessoa; sem conta, só o link público de cada lotérica |
| Termos de uso do portal sobre acesso automatizado | **PENDENTE**: não foi possível ler o texto daqui (o portal responde 403 fora do Brasil e o texto não está indexado). Uma pessoa precisa abri-lo no portal e guardar uma cópia (passo abaixo) |

Enquanto os termos não forem lidos, **não ligue a coleta real** (`FONTE=caixa-*`). O sistema funciona com dados
simulados, e o painel avisa.

## 1. Leitura sem login

| Rota do portal (AngularJS) | Sem login | Com login |
| --- | --- | --- |
| `#/bolao-caixa/{modalidade}` (lista geral) | Não: volta para a home | Sim: cidade da conta → resto da UF → resto do Brasil (presumido) |
| `#/bolao-caixa/{código da lotérica}` (link público da lotérica) | Sim, depois da pergunta de idade | Sim |

Antes de tudo, quem não está logado passa pela pergunta "Você tem mais de 18 anos?" e pelo aceite de termos.
**O sistema nunca responde isso nem faz login sozinho**: uma pessoa prepara a sessão uma vez
(`pnpm caixa:preparar-sessao`, `deploy/hostinger-vps/preparar-sessao-vnc.sh` ou a opção 3 do `Radar.bat`), e o
coletor só reaproveita os cookies. Nunca se usa a conta pessoal de ninguém.

Consequência para o produto: sem a conta dedicada, a colocação na vitrine (cidade, UF, Brasil) **não existe**; dá
para acompanhar só as lotéricas cujo código for informado (fila e hora de entrada dos bolões delas).

## 2. Termos de uso (PENDENTE)

Tentativas em 02/12/2026: o portal (`loteriasonline.caixa.gov.br`) responde 403 a acessos de fora do Brasil, e a
busca na web não encontrou o texto oficial. Os resultados trazem só material de terceiros, sem valor para esta
decisão. Por isso o resumo pedido não pode ser feito daqui.

O que fazer (uma pessoa, no Brasil, uns 10 minutos):

1. Abrir o portal, chegar à tela de termos de uso (aparece no 1º acesso e no cadastro) e salvar o texto em PDF.
2. Guardar o PDF **fora do git** (em `docs/levantamentos/`, que o `.gitignore` já ignora) e me avisar.
3. Eu resumo o que o texto diz sobre acesso automatizado, coleta, uso de dados e contas. Se proibir, o coletor
   fica desligado e o caso vai para um advogado antes de qualquer outra coisa.

O risco jurídico já estava anotado como "validar com advogado antes de vender" (`docs/fonte-caixa.md`, item 15).
Ele vale mesmo para uso próprio.

## 3. Como a vitrine é montada (o que o navegador carrega)

| Item | Observado |
| --- | --- |
| Chamada da lista | `boloes/recuperar-boloes-disponiveis` (e `-link` para a lotérica), JSON, pedida pelo próprio site com um parâmetro `q` **cifrado pelo site**. O sistema nunca reproduz, decifra ou contorna o `q`: lê as respostas que o próprio site pede, num navegador real (Playwright) |
| Paginação | 30 bolões por página; `paginaAtual`, `ultimaPagina`, `totalRegistros`; botões Anterior/Seguinte |
| Escopo | Cidade do comprador (a da conta) → resto da UF (nova numeração e novo total) → resto do Brasil (presumido) |
| Filtros da tela | Loteria, lotérica (nome ou código), valor mínimo e máximo da cota, cotas, apostas, dezenas, números que quer ou não quer; ordenação por apostas, cotas disponíveis e valor |
| Campos por bolão | Id na vitrine, lotérica (código, nome, cidade, UF), loteria, concurso, data e hora do sorteio, prêmio estimado, jogos, dezenas, cotas totais e disponíveis, valor da cota **com e sem tarifa**, tarifa de serviço, `index` (a fila) |
| Ausentes | **Hora de inclusão do bolão** (vem da observação: 1ª leitura em que aparece) e página no Brasil/UF quando a conta é de outra cidade (calculada) |
| Detalhe | `detalhar-bolao` → apostas (formato exato de trevos, time, mês e Super Sete ainda a confirmar) |
| Resultados oficiais | API pública `servicebus2.caixa.gov.br/portaldeloterias/api/{modalidade}/{concurso}`, sem login, também bloqueada fora do Brasil |

## 4. Ritmo de leitura proposto

| Momento | Intervalo | Por quê |
| --- | --- | --- |
| Dia todo | Contagem a cada 60 s; varredura completa a cada 5 a 10 min por concurso | Venda e sobra mudam devagar |
| Abertura (T0 − 1 min até T0 + 30 min) | 5 s, só o concurso recém-aberto; se a leitura completa passar de 5 s, só as páginas onde termina a 1ª fila e uma completa a cada 60 s | É a janela que conta como participação; erro máximo de 5 s na hora de entrada |
| T0 + 30 a T0 + 60 min | 15 s | Volume da 1ª hora |
| Entre páginas | Mínimo de 3 s entre ações no navegador (`CAIXA_INTERVALO_MS`), sem paralelismo | Educado com o portal |

Comportamento em falha: backoff exponencial; **para** em 401, 403, captcha ou desafio anti-robô (há um
gerenciador anti-robô com cookies `__uzm*`; até agora sem desafio) e avisa. Depois de 3 falhas seguidas ou de
mudança no formato do JSON, alerta no painel de saúde (`/status`). Nada de contornar bloqueio, trocar de IP ou
disfarçar o navegador.

**Medição real pendente**: o intervalo de 5 s na abertura ainda não foi medido contra o portal. A 1ª abertura
gravada (`pnpm observar-abertura`) mede o tempo de cada leitura e confirma ou reduz esse ritmo.

Identificação honesta: o coletor é um navegador comum com a sessão de uma conta dedicada, sem se passar por outra
pessoa. O portal não oferece um canal para robôs se identificarem (o `robots.txt` também está bloqueado fora do
Brasil). Se os termos exigirem algo diferente, a regra muda aqui.

## 5. Riscos

| Risco | Efeito | Mitigação |
| --- | --- | --- |
| Termos proibirem acesso automatizado | Coleta real inviável | Ler os termos antes de ligar (item 2); advogado se houver dúvida |
| Conta dedicada bloqueada ou sessão expirada | Coleta para | Alerta no painel; uma pessoa refaz a sessão; nunca usar conta pessoal |
| Mudança no portal (rotas, campos, `q`) | Leituras falham | Validação com zod e alerta de mudança de formato; o adaptador é isolado |
| Desafio anti-robô | Coleta para | Parar e avisar; nunca resolver captcha |
| Bloqueio geográfico | Fora do Brasil nada funciona | Servidor ou computador **no Brasil** (VPS em São Paulo ou o kit `deploy/computador`) |
| Precisão | Venda, sobra e colocação de terceiros são estimativas entre leituras | A interface avisa; erro máximo = intervalo de leitura |
| Escopo da lista | Só a cidade da conta é certa; o resto do Brasil é presumido | `CAIXA_ESCOPOS=cidade` por padrão; confirmar com a conta dedicada |
| Ordem dentro da fila | Chegada x aleatória ainda não medida | Hipótese plugável (`VITRINE_ORDEM`); `pnpm analisar-abertura` decide com uma gravação |

## 6. Próximos passos desta fase

1. Uma pessoa salva os termos de uso (item 2) → resumo aqui → decisão de ligar ou não a coleta real.
2. Com os termos liberando: criar a conta dedicada, preparar a sessão e gravar uma abertura real
   (`pnpm observar-abertura`) para medir o ritmo e a ordem dentro da fila.
