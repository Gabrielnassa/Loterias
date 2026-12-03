# Fase 0: viabilidade do coletor da vitrine de bolões da CAIXA

Atualizado em 03/12/2026. Fontes: observações no portal com um navegador real (21/11/2026, registradas em
[`docs/fonte-caixa.md`](../fonte-caixa.md)), uma foto real da vitrine de São Paulo (só agregados em
[`docs/observacoes/`](../observacoes/)), o adaptador `caixa-navegador` e os testes dele contra um portal falso.

## Veredito: **viável com limites; ligar a coleta real é decisão do dono**

| Condição | Estado |
| --- | --- |
| A lista geral da vitrine **exige login** | CONFIRMADA (21/11/2026). Decidido pelo dono em 21/11/2026: conta **dedicada** ao sistema, login feito por uma pessoa; sem conta, só o link público de cada lotérica |
| Termos de uso sobre acesso automatizado | LIDOS em 02/12/2026 (os gerais do site da CAIXA, que o rodapé do portal linka): **não proíbem nem autorizam** robôs ou coleta. A cláusula de direitos sobre o conteúdo é ampla. Ver o item 2 |
| `robots.txt` do portal | **Não existe** (404, conferido do Brasil em 02/12/2026): nenhuma regra publicada para robôs |
| Termo próprio do Loterias Online (o "li e aceito" do cadastro) | **Endereço achado, texto não lido**: o Gabriel não o achou na tela de criar conta (03/12/2026). Fica em `#/termo-de-uso` (no singular; a pergunta de idade é `#/termos-de-uso`). O portal recusa abrir de fora do Brasil (403), então precisa ser aberto do Brasil |
| Termos do Marketplace para a lotérica (portal Conexão Parceiros) | Pela Circular CAIXA 1.039/2024 (mantido na 1.084/2025, segundo a imprensa do setor), a lotérica **aceita esses termos ao pôr cotas à venda pela 1ª vez**: a loja do dono já os aceitou. Área restrita, não lidos aqui |

**Decisão: ligar a coleta real é do dono.** O sistema está pronto e só liga quando uma pessoa faz a sessão (opção 3
do `Radar.bat`); até lá fica `FONTE=simulada`. Nada proíbe de forma expressa, mas também não há autorização, e a
cláusula de direitos sobre o conteúdo pode ser usada contra quem coleta dados. **Recomendação:** antes de ligar, ler
o termo do `#/termo-de-uso` e os do Marketplace no Conexão Parceiros e, se der, ouvir um advogado (perguntas no
item 2).

## 1. Leitura sem login

| Rota do portal (AngularJS) | Sem login | Com login |
| --- | --- | --- |
| `#/bolao-caixa/{modalidade}` (lista geral) | Não: volta para a home | Sim: cidade da conta → resto da UF → resto do Brasil (presumido) |
| `#/bolao-caixa/{código da lotérica}` (link público da lotérica) | Sim, depois da pergunta de idade | Sim |

Antes de tudo, quem não está logado passa pela pergunta "Você tem mais de 18 anos?" (rota `#/termos-de-uso`, que,
apesar do nome, não mostra texto de termos: depois da resposta o portal vai para a página inicial).
**O sistema nunca responde isso nem faz login sozinho**: uma pessoa prepara a sessão uma vez
(`pnpm caixa:preparar-sessao`, `deploy/hostinger-vps/preparar-sessao-vnc.sh` ou a opção 3 do `Radar.bat`), e o
coletor só reaproveita os cookies. Nunca se usa a conta pessoal de ninguém.

Consequência para o produto: sem a conta dedicada, a colocação na vitrine (cidade, UF, Brasil) **não existe**; dá
para acompanhar só as lotéricas cujo código for informado (fila e hora de entrada dos bolões delas).

## 2. Termos de uso (lidos em 02/12/2026)

**De onde veio o texto.** O endereço `#/termos-de-uso` do portal só mostra a pergunta de idade. O link "Termos de
Uso" do rodapé do Loterias Online leva aos **termos gerais do site da CAIXA** (caixa.gov.br, última atualização em
13/09/2016). A leitura foi feita do Brasil, num navegador comum, e o texto não foi copiado para o repositório.

**O que importa para o Radar:**

| Ponto | O que diz | Peso |
| --- | --- | --- |
| Aceite por uso | Usar o site já é aceitar os termos e as mudanças futuras; quem não concorda deve parar de usar | Médio: a conta dedicada aceita os termos ao usar |
| Direitos sobre o conteúdo | Textos, imagens, marcas e outras informações são da CAIXA e protegidos por lei; "uso não autorizado poderá gerar penalidades previstas em lei", sem dizer o que é uso autorizado | **Alto**: é a cláusula que a CAIXA poderia usar contra quem coleta dados |
| Limite de responsabilidade | A CAIXA não responde por falhas causadas por "mau uso do site", sem definir mau uso | Baixo |
| Cookies, privacidade, links de terceiros | Sem relação com acesso automático | — |
| Robôs, acesso automatizado, coleta de dados | **Nada**: nem permite, nem proíbe | — |

**robots.txt:** não existe (404). Nenhuma regra publicada para robôs.

**Ainda falta ler:**

- O termo próprio do Loterias Online: <https://www.loteriasonline.caixa.gov.br/silce-web/#/termo-de-uso> (só abre do
  Brasil). Segundo um artigo jurídico de 2019 que o analisa, o cadastro exige CPF, maior de 18 anos e o aceite do
  termo; o texto atual não está indexado e pode ter mudado. Pode ser mais específico que o geral.
- Os termos do Marketplace que a lotérica aceitou no portal Conexão Parceiros (área restrita, com o login da loja),
  e o capítulo de franquia do material de apoio de lá.

### Perguntas para o advogado

1. A cláusula de direitos sobre o conteúdo ("uso não autorizado poderá gerar penalidades") alcança ler, com um
   navegador comum e uma conta própria, as informações que a vitrine mostra a qualquer apostador, guardar o histórico
   e calcular estimativas (venda, sobra, colocação) para uso interno da lotérica?
2. Muda alguma coisa por ser o portal de um banco público (CAIXA) e por o acesso ser automatizado, mesmo em ritmo
   baixo, sem contornar bloqueio, sem login de terceiros e parando em qualquer bloqueio ou captcha?
3. Uso próprio (só as lotéricas do dono) e venda do sistema a outras lotéricas têm riscos diferentes?
4. Há restrição contratual para a lotérica permissionária (contrato com a CAIXA, Circulares 1.039/2024 e
   1.084/2025, termos do Marketplace aceitos no Conexão Parceiros) que se aplique a ferramentas de terceiros que
   leem a vitrine?
5. Mostrar dados de lotéricas concorrentes (vendas estimadas, colocação, horários) a quem usa o sistema exige algum
   cuidado (concorrência, LGPD para dados de pessoa jurídica, nome fantasia)?
6. O que o termo próprio do Loterias Online (`#/termo-de-uso`) acrescenta?

O que já está garantido no sistema e pode ir junto: só leitura (nunca compra, publica nem altera nada); a pergunta
de idade e o login são feitos por uma pessoa; conta dedicada, nunca a de outra pessoa; o parâmetro cifrado do site
nunca é reproduzido; ritmo mínimo de 3 s entre ações; parada automática em 401, 403, captcha ou desafio; nenhum dado
de apostador; números de terceiros sempre marcados como estimativa.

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
pessoa. O portal não oferece um canal para robôs se identificarem e não publica `robots.txt` (404). Se o advogado ou um
termo próprio do Loterias Online exigirem algo diferente, a regra muda aqui.

## 5. Riscos

| Risco | Efeito | Mitigação |
| --- | --- | --- |
| Cláusula de direitos sobre o conteúdo usada contra a coleta | Coleta real inviável ou com risco jurídico | Parecer de advogado antes de ligar (item 2) |
| Conta dedicada bloqueada ou sessão expirada | Coleta para | Alerta no painel; uma pessoa refaz a sessão; nunca usar conta pessoal |
| Mudança no portal (rotas, campos, `q`) | Leituras falham | Validação com zod e alerta de mudança de formato; o adaptador é isolado |
| Desafio anti-robô | Coleta para | Parar e avisar; nunca resolver captcha |
| Bloqueio geográfico | Fora do Brasil nada funciona | Servidor ou computador **no Brasil** (VPS em São Paulo ou o kit `deploy/computador`) |
| Precisão | Venda, sobra e colocação de terceiros são estimativas entre leituras | A interface avisa; erro máximo = intervalo de leitura |
| Escopo da lista | Só a cidade da conta é certa; o resto do Brasil é presumido | `CAIXA_ESCOPOS=cidade` por padrão; confirmar com a conta dedicada |
| Ordem dentro da fila | Chegada x aleatória ainda não medida | Hipótese plugável (`VITRINE_ORDEM`); `pnpm analisar-abertura` decide com uma gravação |

## 6. Próximos passos desta fase

1. O dono lê o termo do `#/termo-de-uso` e os do Marketplace no Conexão Parceiros (e, se quiser, leva ao advogado
   com as perguntas do item 2) e decide se liga.
2. Ligando: criar a conta dedicada, preparar a sessão (opção 3 do `Radar.bat`) e gravar uma abertura real
   (`pnpm observar-abertura`) para medir o ritmo e a ordem dentro da fila.
