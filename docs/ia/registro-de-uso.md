# Registro de uso de IA

Este registro documenta como a IA foi usada no TrilhaABC: ferramentas, método, prompts relevantes, decisões do grupo e falhas da IA corrigidas pelo grupo. Os prompts estão transcritos literalmente, com a grafia original.

## Ferramentas e modelos

| Ferramenta | Modelo | Uso |
|---|---|---|
| Claude Code (extensão do VS Code) | Claude Opus 5.5 (`claude-opus-5-5`) | Análise dos materiais, escrita da documentação (PRD, ADRs, specs) e implementação |
| Claude no navegador (claude.ai) | Claude Opus 5.5, com nível de esforço alto | Discussão inicial do modelo de dados a partir do documento de requisitos e da análise de ponto de função |

## Método

O projeto não usa um prompt único para gerar o código ou o SQL. O desenvolvimento é guiado por especificação:

1. A IA lê os materiais (documento de requisitos, planos de avaliação e projeto de referência do professor).
2. A IA faz perguntas com opções, vantagens e custos, e o grupo decide.
3. As decisões viram documentos: PRD (o que o sistema faz), ADRs (por que cada decisão estrutural) e specs (como cada parte é construída).
4. A implementação só começa quando o grupo ativa o modo de planejamento (plan mode) do Claude Code e pede a implementação de uma spec.

Por isso, o SQL entregue à disciplina de Banco de Dados é gerado a partir da [Spec 0002](../specs/0002-modelo-de-dados.md), que funciona como o prompt consolidado: ela reúne todas as decisões do grupo sobre o banco.

## Prompts relevantes

### Claude no navegador

A conversa já tinha o contexto do projeto e o documento de requisitos compartilhado, incluindo os requisitos funcionais e a análise de ponto de função. Ela não tinha as regras de entrega da disciplina de Banco de Dados. O prompt foi:

> sobre a modelagem de dados oq vc propoe?

A proposta levou em conta os pontos já presentes no documento de requisitos, a análise de ponto de função e os requisitos existentes. Como faltavam as regras de entrega de Banco de Dados, a proposta foi levada ao Claude Code para ser discutida junto com essas regras (prompt 7 abaixo).

### Claude Code

Mensagens do grupo ao Claude Code que definiram o processo e o banco de dados, em ordem cronológica (2026-11-25).

1. Escolha do banco:
   > colei errado e o prazo de banco de dados eh sexta mas o de poo eh dia 01 ta safe, sobre o sql a gente vai usar o postgreSQL mesmo sem problema.

2. Escopo de 10 requisitos, sugerido pela IA e confirmado pelo grupo:
   > 1 - nao tenho nd contra os 10 q vc escolheu perfeito, 2 - pode renumerar do jeito q vc escolheu. 3 - a pasta materias n vai pro git. dnv n implemente nd do projeto ainda

3. Regra do fluxo de trabalho:
   > coloca essas nossas decisoes no claude.md, importante, bom colocar tbm o fluxo q precisa ser respeito, nenhuma implementacao do sistema deve ser feita sem ter prd, adr e spec antes

4. Fidelidade ao documento de requisitos e papel da IA na escrita:
   > 1 - algumas decisoes pensadas em prod n precisam vier para esse MVP alias é um MVP ent n esquenta mt cm essas coisas nesse caso o proposto ta ok. 2 - prefiro q fique fiel aos requisitos n tem problema. 3- pode ser. 4 - se nao diz ent deixa de fora (inclusive deveria ter pensado nesse requisito droga). 5 - justo. se n me engano o professor deixou modelos de como ele quer escrito esses documentos, siga-os firmemente e nunca escreva eles totalmente sozinhos, prefito q passe por mim por meio de perguntas ou falas minhas, no maximo vc eh minha maquina de escrever digamos assim

5. Correção de uma decisão tomada pela IA sem consultar o grupo:
   > na adr 0001 me fala mais do modo strict implicacoes , outras opcoes e consequencias, nunca mais faça isso sem me perguintar, essa escolha tem q estar bem documentada nas adrs mesmo q seja algo q eventualmente vou aceitar

6. Implementação somente em plan mode:
   > antes de continuar coloca no claude.md q vc n vai implementar a spec sem antes eu dizer pra eu usar o modo planejar do claude.. por exemplo podemos escrever a spec juntos do jeito q fizemos a adr cm decisoes minhas e pa no mesmo modelo do prof porem na hora de implementar vc me pergunta se eu quero n e eu ja puxo o plan mode.. inclusive as specs podem ser feitas varias de uma vez pq dps de uma quantidade feita posso fazer apenas um implemente a spec 0001 usando o plan mode e fica td certo

7. Modelo de dados, trazendo a discussão feita no Claude do navegador:
   > sobre a spec 1 de modelagem de dados, temos q levar em conta os pontos levantados do doc de requisitos e seu ponto de funcao, sei q n vamos implementar todas as tabelas mas ja tive essa discussao cm o claude de navegador:

   A discussão colada definiu: tabela `usuario` separada (e-mail único no sistema inteiro), `escola_id` em todas as tabelas da escola, status no lugar de apagar, CPF sem máscara, datas em `TIMESTAMPTZ`, senha apenas como hash, nada calculado gravado no banco, regras que o `CHECK` não garante documentadas como trigger ou regra da aplicação, e a correspondência entre as 17 ALIs do ponto de função e as tabelas.

8. Chaves primárias:
   > pewfieo a segunda opcao mas ja vira um bvom adr de como normalmente a primeira opcao seria melhor porem para fins de mvp e explicacacao de banco fomos com um auto increment comum

9. Revisão cruzada das Specs 0001 e 0002 e dos ADRs 0017 e 0018:
   > tenho varias coisas para corrigir, rodei no opus 5.5 com contexto do projeto do doc de requisitos e um sem contexto nenhum aq estao os pontos

   O grupo pediu a duas sessões do Claude Opus 5.5 no navegador que revisassem os documentos: uma com o contexto do projeto e do documento de requisitos, outra sem nenhum contexto. As duas revisões foram trazidas ao Claude Code, que separou as correções diretas das decisões, e o grupo decidiu cada uma (2026-11-26).

10. Autorização para aplicar as correções, depois de responder às perguntas da IA sobre cada ponto da revisão:
    > C ok, pode aplicar tudo

11. Registro do uso de IA para a entrega:
    > lembrando q salve td isso la no prompts e pa, pra entrega do trabalho amnh

12. Segunda rodada de correções do grupo na Spec 0002 (2026-11-26):
    > custo do bcrypt no seed, node usa 10. delete ta mt liberado, pelas regras do docs so se apaga de vdd em conteudo_turma e vinculo_atividade e talvez em sessao. restrigir o delete a essas tabelas fecha o menor privilegio. alter default privileges daria delete nas tabelas novas tira dele tbm. on delete restrict, da quase no mesmo a spec promete restrict, escreva nas FKs. garanta q o service da alteracao da crianca de uma mensagem clara , em vez de estourar erro da FK

    A IA conferiu o PRD e apontou que a retirada de perfil (RF-02.5 a RF-02.8) também apaga linhas, em `profissional_perfil`. Também apontou um conflito: sem `DELETE` em `crianca_responsavel` e sem previsão no PRD de tirar um responsável da criança, a chave estrangeira da realização para essa ligação nunca seria acionada. O grupo decidiu cada ponto (tabela de decisões abaixo).

13. Terceira revisão, de novo com duas sessões do Claude Opus 5.5 no navegador, uma sem contexto e outra com o contexto do projeto (2026-11-26):
    > ia sem contexto: [revisão colada] // ia com contexto: [revisão colada]

    A IA conferiu cada ponto antes de aplicar. Um deles estava errado: a revisão com contexto dizia que a exclusão de conteúdo aparecia com dois números de RF diferentes (RF-07.6 e RF-07.7), mas no PRD são duas regras distintas, e as duas citações estavam certas. As correções técnicas foram aplicadas direto, e as decisões foram perguntadas ao grupo (tabela abaixo).

14. Correção do grupo sobre as senhas por variável do psql (2026-11-26):
    > Use \if :{?senha_app} para escolher entre o CREATE ROLE ... PASSWORD e o CREATE ROLE sem senha. O mesmo vale para o seed: \if :{?senha_gestor} decide entre usar a variável e pedir com \prompt. ,  senha passada com -v aparece no historico tbm, n eh algo absurdo mas tem isso. Se a variável não for passada, o psql deixa o texto :'senha_admin' literal no comando, e o CREATE ROLE ... PASSWORD :'senha_admin' dá erro de sintaxe. Para o "pode omitir as variáveis" funcionar, o preparar-banco.sql precisa de \if :{?senha_admin} em volta de cada senha. O seed precisa da mesma coisa para escolher entre senha_gestor e o \prompt.

15. Checagem final da modelagem contra o documento de requisitos e os critérios de Banco de Dados (2026-11-26):
    > revisao antes, vamo ver se a modelagem bate cm levantado no doc de requisitos, assim como ver se os criterios de entrega do trabalho de bd estao feitos, views, trigger etc. uma ultima checagem so pra ter crtz

    A IA cruzou a Spec 0002 com os RFs do escopo e as regras gerais do documento e confirmou os critérios de BD (as quatro integridades, trigger, índice, contas e permissões e view). Ela apontou regras do documento que não estavam nem no banco nem na lista de regras da aplicação, e reconheceu ter reescrito a decisão do ADR 0008, que já estava aceito, contrariando a skill de ADR do professor.

16. Início da implementação, com o plan mode do Claude Code ativado pelo grupo (2026-11-26):
    > implemente as specs 0001 e 0002

17. Correção do grupo ao plano de implementação proposto pela IA, que deixava o SQL para depois da fundação:
    > vamo escrever primeiro os .sql e priorizar entrega de bd, se for so dps da fase A provavelmente vamo se enrolar. a gente gera os arquivos necessarios teste local e gera o trilhaabc.sql e eh isso aii. se o professor abrir no pgAdmin a entrega nao roda.. podemos deixar uma instrucao de criacao das contas e dos bancos comentados no toipo e se ele for abrir por outro canto q n seja pgAdmin ta safe. pro npm teste nao ficar vermelho temos q resolver q o psql nao estaq no path da minha maquina. confere se os checks q vc citou estao mesmo a risca cm as specs. prefiro passar as senhas por env em vez de interpolar com secrets direto na linha do comando. sobre o job preparar-banco-sem-senha,, um job inteiro pra testar um /if so precisamos rodar o script sem as variaveis uma vez no meu pc

    Com isso, o SQL foi escrito e testado primeiro. As migrations rodaram, foram desfeitas e refeitas no banco de desenvolvimento. O seed rodou pela variável e pelo `\prompt`, e uma bateria de conferências cobriu `CHECK`s, FKs compostas, índices com `unaccent`, trigger (com, sem e com variável vazia), view, `SET NULL`, `RESTRICT` e permissões das três contas. O `docs/bd/trilhaabc.sql`, sem comandos do psql, rodou inteiro num schema limpo.

    Em seguida vieram a fundação (Spec 0001, com CI verde) e a ligação do SQL ao TypeORM. As 9 migrations leem os mesmos `.sql` da entrega, e as entidades de todas as tabelas são conferidas contra o banco. Os testes Jest do banco cobrem os 22 itens da Spec 0002: um caso para cada uma das constraints e índices únicos (com uma checagem que falha se alguma ficar sem caso), a trigger, a view, as exclusões, as permissões e o seed.

### Acréscimos da IA ao aplicar a revisão

Ao aplicar as correções, a IA acrescentou quatro detalhes que não vieram das revisões nem das respostas do grupo. Eles foram apresentados ao grupo para conferência antes da aprovação das specs:

| Acréscimo | Motivo dado pela IA |
|---|---|
| A conta `trilha_admin` deixou de ter `CREATEROLE` | As contas passaram a ser criadas pelo superusuário no script de preparação, então a conta administrativa não precisa mais criar contas (menor privilégio) |
| A função da trigger tem `search_path` fixo | Prática de segurança padrão para funções `SECURITY DEFINER`, que impede que um objeto com o mesmo nome em outro schema seja usado no lugar do original |
| A conta `trilha_app` tem permissão de uso nas sequences das colunas `IDENTITY` | Garante que os `INSERT`s da API funcionem |
| O ADR 0018 registra que os loaders do React Router se sobrepõem ao TanStack Query | As specs do frontend precisam definir qual dos dois carrega os dados de cada tela |
| Na implementação, o NestJS ficou na versão 11 e o TypeORM na 0.3 | O NestJS 12 só funciona como ESM, e o Jest tem suporte instável a ESM. O NestJS 11 (CommonJS) é o mais documentado, e o `@nestjs/typeorm` 11 exige o TypeORM 0.3. Os ADRs não fixam versão |
| O shadcn/ui foi iniciado com o preset padrão (Nova), em tons neutros | O visual definitivo depende do `design.md`, ainda a criar, e precisa respeitar o RNF01 e o RNF02 do documento de requisitos |

## Decisões do grupo sobre o banco

Respostas do grupo às perguntas feitas pela IA, em 2026-11-25 e 2026-11-26 (as linhas a partir de "Migrations" vieram da revisão cruzada).

| Pergunta | Decisão do grupo |
|---|---|
| Banco de dados | PostgreSQL 17 ([ADR 0004](../adr/0004-postgresql.md)) |
| Como criar o esquema | Apenas migrations, com a trigger, a view, o índice e as contas em SQL puro ([ADR 0003](../adr/0003-typeorm.md)) |
| Escopo do modelo de dados | Apenas as tabelas dos 10 requisitos do MVP |
| Row Level Security | Fora desta versão |
| Chaves primárias | `INTEGER GENERATED ALWAYS AS IDENTITY` ([ADR 0017](../adr/0017-chaves-inteiras-com-identity.md)) |
| Perfis do profissional | Tabela `profissional_perfil` |
| Listas de Conteúdo e Estado da criança | Tabelas com chave estrangeira |
| `ON DELETE` | `RESTRICT`, exceto nas exclusões previstas no PRD |
| Criação da escola e do primeiro gestor | Script SQL de seed separado |
| Auditoria do nível de alfabetização | Tabela específica `historico_nivel_crianca`, preenchida por trigger |
| Onde fica o CPF único | Nas tabelas `profissional` e `responsavel`, cada uma com `UNIQUE (escola_id, cpf)` (2026-11-26) |
| Bloqueio após 5 tentativas de login | Colunas no `usuario` |
| Como a trigger sabe quem alterou | Primeiro, coluna `atualizado_por` na criança. Depois da revisão cruzada, `SET LOCAL app.usuario_id` lido pela trigger com `current_setting()` |
| Regras do PRD que o banco consegue garantir | No banco (`CHECK` e índices únicos) e também na aplicação |
| Colunas da escola | Completas, conforme o RF01 do documento de requisitos |
| Tempo de realização e acertos | Calculados na view, não gravados |
| Data de término do conteúdo não informada | Gravada como início + 6 dias |
| Campo indexado | Dois índices: `realizacao (crianca_id, concluida_em)` e índice único em `lower(email)` |
| Referência da realização ao vínculo | Chave estrangeira composta `(crianca_id, atividade_id)` |
| Contas do banco | `trilha_admin`, `trilha_app` e `trilha_relatorio` |
| View | Uma linha por atividade vinculada, com tempo e acertos calculados |
| Seed | Escola, primeiro gestor e listas padrão |
| Chave das tabelas de ligação | Chave primária composta, como exceção registrada no ADR 0017 |
| Exclusão de conteúdo da turma | `ON DELETE SET NULL` nos vínculos, fiel ao documento de requisitos |
| Alternativas repetidas | Índice único com a extensão `unaccent` |
| Migrations | Escritas à mão com SQL puro, sem `migration:generate`, e um `.sql` comentado montado a partir delas para a entrega |
| Hash da senha no seed | Extensão `pgcrypto`, com a senha pedida por `\prompt` |
| Questão respondida e quem registra a realização | Garantidos no banco por chaves estrangeiras compostas |
| Isolamento entre escolas | Chaves estrangeiras compostas com `escola_id` em todas as tabelas raiz |
| Listas de Conteúdo e Estado da criança | Índice único com `unaccent`, fiel ao RF27 do documento de requisitos |
| Status "Aguardando confirmação" da escola | Retirado do MVP |
| Contas do banco | Criadas no script de preparação, pelo superusuário, e não nas migrations |
| Histórico do nível | Inserido só pela função da trigger (`SECURITY DEFINER`); a API tem apenas leitura |
| Custo do bcrypt no seed | 10, o mesmo da API: `gen_salt('bf', 10)` |
| `DELETE` da `trilha_app` | Apenas em `conteudo_turma`, `vinculo_atividade` e `profissional_perfil`; depois da terceira revisão, também em `crianca_cuidador` |
| `DELETE` em `sessao` | Não: sessões são só revogadas |
| Substituição do cuidador/pedagogo (RF-02.8) | Primeiro, o vínculo antigo continuava e o novo era inserido. Depois da terceira revisão, o antigo é apagado (`DELETE` em `crianca_cuidador`), para o cuidador substituído perder o acesso |
| Troca do responsável de uma criança específica | Fora do MVP, fiel ao PRD: a alteração de guarda desativa o responsável (RF-04.6) |
| Senhas das contas na CI | Variáveis do psql no `preparar-banco.sql`, vindas de secrets; o mesmo vale para a senha do gestor no seed |
| Onde fica o `preparar-banco.sql` | Na Spec 0001 (fundação), para ela não depender da Spec 0002 |
| Banco das migrations nos testes | O `data-source.ts` escolhe a variável pelo `NODE_ENV` |
| `trilha_relatorio` vendo todas as escolas | Aceito como decisão do MVP e registrado na spec |
| Carregamento de dados no frontend | Sempre pelo TanStack Query; os loaders do roteador só conferem login e perfil (ADR 0018) |
| Regras do documento sem garantia (conteúdo da turma da própria criança, atividade exclusiva, turma com crianças ativas, questões só no formato Questões) | Listadas como regras da aplicação, sem mudar tabelas |
| Validações simples do documento | `CHECK` no banco: CPF sem todos os dígitos iguais, e-mail em minúsculas, nome com pelo menos 3 caracteres e UF válida; dígito do CPF, DDD e nome e sobrenome na aplicação |
| Gatilhos da CI | ADR 0019 substitui o ADR 0008, que volta ao texto original |
| Permissões padrão de tabelas futuras | Sem `DELETE`; quando preciso, `GRANT` explícito na migration |
| `ON DELETE RESTRICT` | Escrito explicitamente em todas as chaves estrangeiras, exceto o `SET NULL` do conteúdo da turma |
| Erros de chave estrangeira | O service verifica antes e lança exceção de domínio com mensagem clara, nos casos reais: remover vínculo já realizado (RF-08.4) e excluir conteúdo com atividade realizada (RF-07.6) |

## Falhas da IA e correções

| Falha | Correção do grupo |
|---|---|
| A IA escreveu o PRD inteiro sozinha, preenchendo lacunas do documento de requisitos por conta própria | O grupo determinou que a IA não decide o conteúdo dos documentos: pergunta e escreve apenas o que o grupo decidir |
| A IA simplificou regras do documento de requisitos (substituição do professor e do cuidador ao desativar um profissional) | O grupo pediu fidelidade ao documento, e as regras foram restauradas |
| A IA incluiu no ADR 0001 o modo `strict` do TypeScript sem perguntar | O grupo pediu a explicação das opções e consequências, decidiu, e o ADR foi reescrito com as alternativas documentadas |
| A IA escreveu outras escolhas não discutidas nos ADRs (organização de pastas, sincronização do esquema, gerenciador de pacotes, banco dos testes) | Na revisão conjunta, cada uma virou uma pergunta ao grupo e foi documentada com alternativas |
| A Spec 0002 criava as contas do banco dentro das migrations. Como as contas valem para a instalação inteira do PostgreSQL, a migration falharia no segundo banco (teste), e desfazê-la em um banco apagaria a conta usada pelo outro | Apontado pela revisão cruzada; as contas passaram para o script de preparação |
| A trigger lia o autor da coluna `atualizado_por`, que depois da primeira alteração nunca fica nula. Se a aplicação esquecesse de preenchê-la, o histórico atribuiria a alteração a outra pessoa, sem erro | Apontado pela revisão cruzada; o grupo escolheu `SET LOCAL app.usuario_id`, e a trigger falha sem ele |
| A Spec 0002 dizia que o histórico era "preenchido apenas pela trigger", mas a API tinha permissão de inserir nele | Apontado pela revisão cruzada; a função da trigger passou a ser `SECURITY DEFINER` e a API ficou só com leitura |
| A Spec 0002 dizia que as migrations seriam "geradas", mas o TypeORM não gera trigger, view, extensões nem índices de expressão | Apontado pela revisão cruzada; o grupo decidiu que todas as migrations são escritas à mão |
| O seed previa uma senha com hash bcrypt, mas não dizia como gerá-lo em SQL puro | Apontado pela revisão cruzada; o grupo escolheu a extensão `pgcrypto` |
| O ADR 0017 prometia `GENERATED ALWAYS`, mas a forma indicada no TypeORM gera `BY DEFAULT` | Apontado pela revisão cruzada; o ADR passou a indicar a opção `generatedIdentity: 'ALWAYS'` |
| Faltavam garantias no banco (questão respondida ser da atividade, quem registra ser responsável da criança, mesma escola entre tabelas), índices em chaves estrangeiras e permissões para tabelas futuras | Apontado pela revisão cruzada; o grupo decidiu cada ponto |
| O seed usava `gen_salt('bf')`, que no `pgcrypto` tem custo 6, mais fraco que o custo 10 da API | Apontado pelo grupo; o custo passou a ser 10 |
| A conta `trilha_app` tinha `DELETE` em todas as tabelas, e as permissões padrão dariam `DELETE` também às tabelas futuras, contrariando o menor privilégio | Apontado pelo grupo; o `DELETE` ficou restrito às tabelas com exclusão prevista no PRD |
| A spec prometia `ON DELETE RESTRICT` sem exigir a cláusula no SQL (o padrão do PostgreSQL é `NO ACTION`) | Apontado pelo grupo; a cláusula passou a ser escrita em todas as chaves estrangeiras |
| A spec não dizia o que o usuário vê quando uma exclusão é bloqueada pela chave estrangeira | Apontado pelo grupo; o service verifica antes e responde com mensagem clara |
| Ao perguntar sobre a substituição do cuidador, a IA ofereceu "o vínculo antigo fica" sem avisar que o cuidador substituído continuaria vendo os dados da criança | Apontado pela terceira revisão; a IA reconheceu a falha e o grupo escolheu apagar o vínculo antigo |
| A spec dizia que o banco bloqueava a exclusão de conteúdo com atividade realizada, mas a chave estrangeira é `SET NULL` e a realização não aponta para o conteúdo | Apontado pela terceira revisão; a regra passou para as regras garantidas pela aplicação |
| As senhas das contas seriam definidas com `\password`, que é interativo e não funciona na CI | Apontado pela terceira revisão; o grupo escolheu variáveis do psql |
| A Spec 0001 exigia conectar com a conta `trilha_app`, que só era criada pela Spec 0002 | Apontado pela terceira revisão; o script de preparação foi para a Spec 0001 |
| A spec usava `SET LOCAL`, que não aceita parâmetro (convidando a concatenar o id no SQL), e `current_setting` sem tratar o texto vazio que a variável deixa nas conexões reaproveitadas do pool | Apontado pela terceira revisão; passou a usar `set_config(..., true)` com parâmetro, `current_setting(..., true)` e erro claro para nulo ou vazio, dentro de `manager.transaction()` |
| O `data-source.ts` só lia a variável do banco de desenvolvimento, sem jeito de rodar as migrations no banco de teste | Apontado pela terceira revisão; o grupo escolheu selecionar pelo `NODE_ENV` |
| Faltava o índice em `vinculo_atividade (conteudo_turma_id)`, usado pelo `ON DELETE SET NULL` | Apontado pela terceira revisão; índice acrescentado |
| A IA reescreveu a decisão do ADR 0008, já aceito, para mudar os gatilhos da CI, quando a skill de ADR do professor manda criar um ADR novo | Apontado pela própria IA na checagem final; o ADR 0008 voltou ao texto original, e o ADR 0019 registra a nova decisão |
| A Spec 0002 deixava regras do documento sem garantia no banco e fora da lista de regras da aplicação (RF-08.1, RF-08.2, RF-03.6, RG02 a RG05) | Apontado pela própria IA na checagem final; o grupo decidiu o que vai para o banco e o que fica na aplicação |
| O plano de implementação da IA deixava o SQL da entrega para depois da fundação do projeto, gerava um arquivo de entrega com comandos do psql (que não rodam no pgAdmin), interpolava os secrets direto na linha de comando da CI e criava um job inteiro só para testar o `\if` | Apontado pelo grupo; o SQL veio primeiro, o arquivo da entrega ficou sem comandos do psql (contas e bancos comentados no topo), as senhas entram por variável de ambiente e o teste sem variáveis foi feito uma vez na máquina do grupo |
| No arquivo da entrega, o comentário herdado do seed dizia que a senha nunca fica escrita, mas o arquivo usa uma senha de demonstração | Percebido pela IA ao gerar o arquivo; o comentário é retirado na geração |
| A spec dizia que as variáveis do psql podiam ser omitidas, mas sem `\if` o psql deixa `:'senha_admin'` literal e o comando dá erro de sintaxe. Também dizia que a senha não ficava no histórico, mas a passada com `-v` fica | Apontado pelo grupo; `\if :{?...}` em volta de cada senha, no `preparar-banco.sql` e no seed, e o aviso do histórico registrado, com `\password` e `\prompt` recomendados fora da CI |

## Entrega de Banco de Dados

O documento da entrega (`docs/bd/TrilhaABC.pdf`) foi montado pela IA a partir deste registro e do `docs/bd/trilhaabc.sql`, com a organização e os prompts escolhidos pelo grupo:

> n sei se precisa de capa contra capa etc, so um pdf organizado cm disciplina, nomes, nome do sistema e td q ele pediu ta bom.

Na seção de IA, o grupo pediu os prompts do banco, incluindo o plan mode e todos os ajustes de banco, e o script completo como anexo. Depois, o grupo pediu para incluir as specs e os ADRs, por serem decisões suas:

> pensei em adicionar nesse arquivo as adrs e specs.. n sao taao longas e complementam bem oq vc acha? as specs e adrs foram feitas por mim e escritas por vc praticamente n tem nd la q n seja de minha autoria

A IA recomendou incluir só os documentos de banco, e o grupo aceitou: a Spec 0002 e os ADRs 0003, 0004 e 0017 entraram como anexos, com uma frase explícita sobre a autoria das decisões.

Ao conferir as regras de entrega do professor ("colocar apenas o trecho do código referente aos conteúdos e não o código inteiro"), a IA apontou que o anexo com o script completo contrariava a instrução ao pé da letra, e o grupo decidiu retirá-lo. O PDF mantém só os trechos de cada item avaliado, e o script completo fica no repositório.

O grupo também pediu que ficasse claro que a maioria das decisões foi tomada pelas perguntas de múltipla escolha da IA, e não por prompts digitados. O PDF ganhou um parágrafo sobre isso e um exemplo real (a substituição do cuidador).

Sobre as datas, o grupo pensou em usar datas do levantamento de requisitos para o trabalho não parecer feito às pressas. A IA recomendou não alterar as datas dos registros, que batem com o histórico do Git, e mostrar a linha do tempo real. O grupo aceitou e informou as datas:

> a primeira opcao mas o levantamento de requisitos tem sido feito a um boom tempo se for contar desde a entrevista, dos primeiros requisitos do sistema rapaz foi de inicio de novembro marromeno.. vc colocaria tipo fim de outubro/inicio de novembro inicio dos primeiros requisitos cm entrevista e validacao de alguns ja realizada e finalizaca dos requisitos foi nessa semana terça-feira

## MCPs do desenvolvimento

Em 2026-11-30, ao configurar um segundo computador, a IA conferiu o ambiente e apontou que os MCPs previstos no [ADR 0009](../adr/0009-uso-de-mcps.md) para "desde o início" (Context7) e "quando o projeto React existir" (shadcn/ui) ainda não estavam ligados. O grupo pediu uma explicação antes de ligá-los:

> faz o 1, depois de concluir ele me fala como vc vai fazer o dois como essa conexao cm mcp funciona eoq vai nesse arquivo json

> pode fazer o 2 e dar push

Os dois foram adicionados ao `.mcp.json` versionado, sem chaves de API. Ao testar os servidores pelo protocolo antes do commit, a IA viu que o do shadcn, iniciado na raiz do monorepo, não encontrava o `components.json` de `frontend/`, e que a opção `--cwd` do comando é ignorada pelo servidor. O comando passou a entrar em `frontend/` antes de iniciar o servidor (`sh -c`), o que funciona em macOS e Linux.

Na mesma sessão, o grupo pediu que o documento de requisitos fosse sempre consultado nas specs, e não só o PRD:

> baixei o doc de requisitos ta na pasta downloads consegue puxar ele pra ca? colocar na pasta materiais/ e colocar no claude.md sempre checar la qnd uma spec tiver sendo criada e implementada

O `CLAUDE.md` ganhou essa regra: consultar o documento ao escrever e ao implementar cada spec, e apontar ao grupo qualquer divergência com o PRD.

Antes das specs de POO, o grupo pediu duas regras no `CLAUDE.md`:

> outra coisa, no claude.md coloque q vc n vai colocar nd sem me pedir nada mesmo, tive mts problemas cm isso na implementacao do banco de dados... do nd tinha umas coisas q entraram q eu tive q perder tempo revisando enfim td vai passar por mim e/ou doc de requisitos.. provavelmente n devemos ter probmema nisso. outra coisa sao os criterios de POO q devem estar salvos no seu claude.md mt importante seguir como mvt com camada de service, organizacao do prpjeto etc

O `CLAUDE.md` ganhou a seção "Nada entra sem o usuário" e a seção "Arquitetura obrigatória", que traz as regras essenciais do `AGENTS.md` do professor (MVT com camada de service) adaptadas ao NestJS.

## Spec 0003 (autenticação)

Em 2026-11-30, a IA leu o RF15 do documento de requisitos, os protótipos do login e da senha, o PRD, os ADRs 0007, 0008 e 0011 e a Spec 0002, e levou ao grupo apenas o que ainda não estava decidido, em perguntas de múltipla escolha. O grupo decidiu: a mensagem de usuário ou escola desativados só aparece com a senha certa; o hash fica atrás da classe abstrata `HashDeSenha`; a desativação é coberta pelo Guard e pela revogação das sessões; cada spec acrescenta o seu item ao menu; a contagem de erros zera ao fim do bloqueio; o primeiro login só libera a troca de senha e encerra as outras sessões; entram a hierarquia `ErroDeDominio` e a classe `UsuarioAutenticado`; os pacotes `@nestjs/jwt`, `bcrypt` e `cookie-parser`. O documento de requisitos não tinha a mensagem para senhas que não conferem, e o grupo escolheu a mensagem padrão da RG01.

Os detalhes técnicos propostos pela IA (rotas, códigos HTTP, token sem validade própria e limites aceitos) foram listados para revisão, e o grupo aprovou:

> ta certo, commita e bora pras specs do RF-02 e RF-03

## Specs 0004 (profissionais) e 0005 (turmas)

Em 2026-11-30, a IA leu o RF16 e o RF17 do documento de requisitos e os protótipos, e apontou uma divergência: o PRD não tinha a pesquisa de profissionais por CPF, presente no documento e no protótipo. O grupo decidiu, em perguntas de múltipla escolha: incluir a pesquisa por CPF (o PRD foi corrigido); permitir ao gestor definir nova senha provisória na alteração, no lugar do "Reenviar convite" (RF-02.9); mostrar "Primeiro acesso pendente" na coluna Acesso; escrever as regras de retirada de perfil como a classe abstrata `RegraDePerfil`, com uma subclasse por perfil (polimorfismo); escrever os validadores de CPF, telefone e nome como classes que implementam a interface do class-validator; escolher os substitutos de professor e de cuidador numa janela ao salvar; incluir a coluna Crianças e o ano atual no filtro de turmas; e impedir que o gestor desative a si mesmo ou retire de si o perfil Gestor (RF-02.10). Os detalhes propostos pela IA (mensagem da regra nova, ano letivo conferido só quando muda, rotas e códigos HTTP) foram listados para revisão e aprovados:

> ta certo, commita e uma duvida esta fazendo tbm as adrs? se ncessario claro acho q n tomamos nenhuma decisao absurda pra uma adr mas eh bom checar. e prefiro fechar todas as specs, dps ir implementando... ainda vou colocar no projeto um design.md e o prazo eh ate as 23:59 de hj

Ao conferir os ADRs, a IA concluiu que nenhuma decisão das Specs 0003 a 0005 exige ADR novo: a hierarquia por perfil está prevista no ADR 0014, os validadores seguem o ADR 0016, os pacotes seguem o ADR 0007, e o Playwright entra como previsto no ADR 0008.

## Specs 0006 (responsáveis) e 0007 (crianças)

Em 2026-11-30, a IA leu o RF03 e o RF05 do documento de requisitos e os protótipos, e o grupo decidiu em perguntas de múltipla escolha: a lista de crianças por perfil como a classe abstrata `VisibilidadeDeCriancas`, com uma subclasse por perfil; a desativação do responsável como a classe abstrata `RegraDeDesativacao`, com uma subclasse por comportamento do motivo; na alteração da criança, responsáveis só podem ser acrescentados (o banco não permite apagar o vínculo) e cuidadores podem ser acrescentados e retirados; a reativação da criança é manual e exige um responsável e um cuidador ativos, com mensagem adaptada do documento; o responsável tem nova senha provisória e coluna Acesso, como o profissional; e a classe base abstrata `CadastroDeUsuarioService`, herdada pelos services de profissional e de responsável, para não repetir o código comum. O PRD ganhou o RF-04.7 e o RF-05.10. Os detalhes propostos pela IA (filtros e colunas da lista de crianças, idade conferida só quando a data muda) foram listados e aprovados:

> ta certo, commita e bora pras próximas specs

## Specs 0008 a 0012 (atividades, conteúdo da turma, vinculação, realização e acompanhamento)

Em 2026-11-30, a IA leu o RF07, o RF10, o RF18, o RF09, o RF11 e o RF14 do documento de requisitos, os protótipos e a view de acompanhamento. O grupo decidiu em perguntas de múltipla escolha: os formatos como a classe abstrata `FormatoDeAtividade`, com uma subclasse por formato, usada no cadastro e na realização; só o autor altera a atividade; a exclusiva aparece só para os cuidadores da criança; depois da primeira realização, o formato e as questões ficam travados, com a mensagem da RG01; a realização é gravada inteira no fim, com o feedback; questões podem ficar sem resposta; o acompanhamento ganha filtros de período e conteúdo, as observações e a situação dos conteúdos, com a regra de pendência do RF14 do documento.

A IA apontou que as permissões da Spec 0002 não deixam a API apagar questões e alternativas, e o grupo preferiu não mexer no banco já entregue: antes da primeira realização, questões e alternativas podem ser corrigidas e acrescentadas, mas não retiradas. Ao escrever a Spec 0008, a IA percebeu que o `UsuarioAutenticado` da Spec 0003 não guardava o id de profissional e de responsável, necessário a várias regras, e corrigiu a Spec 0003. Os detalhes propostos pela IA (mensagem de vínculo realizado, acertos conferidos pela API sem revelar a resposta correta, abertura do vídeo em nova aba, ordem das listas) foram listados e aprovados:

> ta certo, commita

## Guia visual (`frontend/design.md`)

Em 2026-11-30, o grupo trouxe o `design.md`, guia visual das telas, e pediu:

> design.md feito! deixa ele de fora do gitignore, ele pode ir pro git. siga estritamente oq ta la, qualquer duvida fale cmg

A IA leu o guia contra o PRD, o documento de requisitos e as specs, e apontou seis conflitos, decididos pelo grupo em perguntas de múltipla escolha: o layout do painel segue o guia (menu lateral e formulários em uma coluna), e não os protótipos; a atividade de Questões segue a Spec 0011, sem feedback de certo ou errado por questão; o tempo não aparece durante a atividade, só no feedback e no acompanhamento (a Spec 0011 foi ajustada); valem as mensagens do documento de requisitos; listas vazias seguem a RG09 e as mensagens do documento; e a tela de Profissionais (Spec 0004) vira a referência do painel, no lugar da lista de crianças. As decisões ficaram na seção 12 do guia, e a Spec 0003 passou a listar as mudanças da base visual (cores, fontes Lexend e Andika, `eslint-plugin-jsx-a11y` e `@axe-core/playwright`).

## Implementação da Spec 0003 (autenticação)

Em 2026-11-30, o grupo ativou o plan mode e pediu:

> implemente a spec 0003

A IA apresentou o plano, com quatro pontos que não estavam literalmente na spec (a função `configurarApp` compartilhada pela API e pelos testes, os usuários dos testes Playwright criados pelo `psql`, a entrada do Playwright MCP prevista no ADR 0009 e a página Início só com o título), e o grupo aprovou.

Durante a implementação:

- O `@nestjs/jwt` mais recente (v12) só é distribuído como ESM e quebrava o Jest do backend. A IA fixou a versão 11, a que acompanha o NestJS 11 do projeto.
- O `eslint-plugin-jsx-a11y` pedido pelo `design.md` declara compatibilidade só até o ESLint 9. A IA testou que ele funciona no ESLint 10, mas o npm recusa a instalação, e um `overrides` não resolve dependências peer. O grupo escolheu o fork `eslint-plugin-jsx-a11y-x`, com as mesmas regras e suporte ao ESLint 10, e o `design.md` e a Spec 0003 foram ajustados.
- O teste Playwright do primeiro login pegou um erro da IA: depois de trocar a senha, a tela lia do cache o usuário antigo, ainda com a senha provisória, e voltava para a troca. A correção remove o usuário do cache antes de navegar.
- As telas foram conferidas por print contra o checklist da seção 10 do `design.md`.

## Implementação das Specs 0004 (profissionais) e 0005 (turmas)

Em 2026-11-30, o grupo ativou o plan mode e pediu:

> implemente as specs 0004 e 0005

O plano aprovado trouxe dois ajustes de estrutura que não estavam na spec: módulos próprios para sessões e para o hash de senha, para evitar uma dependência circular entre o login e o cadastro de usuários, e a assinatura de `aplicarRetirada`, que passou a devolver as substituições para o service gravá-las numa única transação, como a própria spec exigia. A Spec 0004 foi atualizada.

Durante a implementação:

- A IA percebeu que o teste "desativar o último gestor ativo responde 409" não é alcançável pela API: quem chama a rota é sempre um gestor ativo, e a RF-02.10 barra a alteração de si mesmo. A regra continua coberta pelo teste de unidade da `RegraGestor`, e o item da spec foi reescrito com a explicação.
- O teste Playwright da janela de substituição pegou um erro da IA no cliente da API do frontend: uma resposta 200 sem corpo era lida como JSON, e a tela mostrava "erro inesperado" depois de uma alteração bem-sucedida. A correção ganhou um teste de unidade.
- O axe acusou contraste baixo dentro da janela, medido no meio da animação de entrada; o ajudante dos testes passou a esperar as animações terminarem.
- Os componentes do shadcn (tabela, janela, caixa de seleção, seleção e badge) foram ajustados ao `design.md`: sem zoom, deslize, desfoque e classes `dark:`, com os badges de status da seção 7.

## Implementação das Specs 0006 (responsáveis) e 0007 (crianças)

Em 2026-11-30, o grupo ativou o plan mode e pediu:

> implemente as specs 0006 e 0007

Durante a implementação, a IA percebeu uma ambiguidade na Spec 0007: se todos os cuidadores enviados na alteração precisassem estar ativos, a regra "a criança precisa ter ao menos um cuidador/pedagogo ativo" nunca dispararia. A IA tentou registrar a sua interpretação direto na spec, e o controle de permissões barrou a alteração, por ser uma decisão que cabe ao grupo. A IA então perguntou, e o grupo decidiu validar só os cuidadores acrescentados, contando apenas os ativos para manter a criança ativa, como já acontecia com os responsáveis. A spec foi atualizada com essa decisão.

Os testes Playwright pegaram dois erros nos próprios testes: um CPF da massa de dados repetido entre o cuidador e um cadastro feito por outro teste, e uma busca de texto ambígua entre o formulário e a tabela.

## Implementação das Specs 0008 (atividades) e 0009 (conteúdo da turma)

Em 2026-11-30, o grupo ativou o plan mode e pediu:

> implemente as specs 0008 e 0009

Com elas, o sistema chega às 7 funcionalidades mínimas da avaliação de POO. Durante a implementação, a IA percebeu e desfez, antes de mostrar ao grupo, três acréscimos próprios que a spec não previa: uma classe intermediária entre `FormatoDeAtividade` e os formatos Texto e Dinâmica, o nome do autor na coluna de ações e botões para retirar questões e alternativas ainda não gravadas. O teste de situação do conteúdo, listado na spec entre os testes do service, ficou no teste de rota, porque a situação é calculada no SQL do repositório.

## Implementação das Specs 0010 a 0012 (vinculação, realização e acompanhamento)

Em 2026-11-30, o grupo ativou o plan mode e pediu:

> implemente as specs 0010, 0011 e 0012

Com elas, as 10 funcionalidades do PRD ficaram prontas. O plano aprovado trouxe dois acréscimos necessários às specs: um método de listagem de crianças sem paginação no repositório de crianças, usado pelas três specs, e a lista de conteúdos na resposta do acompanhamento, para as opções do filtro de Conteúdo (a Spec 0012 foi atualizada). Na hierarquia `FormatoDeAtividade`, a IA colocou na classe base o comportamento comum de Texto, Dinâmica e Vídeo na realização (recusar respostas e não contar acertos), e `FormatoQuestoes` o sobrescreve, como a spec descreve. Durante a implementação, a IA retirou uma frase de tela que havia criado sem aprovação, como manda a seção 12 do `design.md`, e ajustou o layout da vinculação, em que a tabela de vínculos ficava cortada.

## Spec 0013 (tela inicial por perfil)

Ao conferir as telas, o grupo perguntou:

> uma coisa, no incio do sistema tem uma tela inicio sem nd nele..oq colocamos la? tem requisito pra isso? pode ser uma spec rapida

A IA explicou que a tela inicial por perfil é o RF23 do documento de requisitos, deixado fora do escopo do PRD, e ofereceu três caminhos. O grupo escolheu a versão enxuta, com uma condição:

> pode ser a primeira opcao porem tem q aproveitar o banco de dados ja existente pq ja foi feito a entrega de bd..vai dar?

A IA mostrou de quais tabelas sai cada item, sem nenhuma alteração no banco, e escreveu o RF-11 no PRD (com o RF-11.7: "sem alteração no banco de dados") e a Spec 0013, com a hierarquia `QuadroDoPerfil` (uma subclasse por perfil). Os detalhes propostos (primeiro acesso pendente no lugar de convites, uma linha por criança do responsável, textos dos avisos e atalhos) foram aprovados:

> ta certo, commita

## Implementação da Spec 0013 (tela inicial por perfil)

Em 2026-11-30, o grupo ativou o plan mode e pediu:

> implemente a spec 0013

A implementação só lê as tabelas existentes, sem alterar o banco (RF-11.7). A IA havia colocado a data de hoje como segundo parâmetro de `montar`, e voltou atrás antes de mostrar ao grupo, para seguir a assinatura da spec, `montar(usuario)`: cada quadro obtém a data de Brasília. Os atalhos da tela inicial repetem nomes do menu lateral, e os testes Playwright antigos, que procuravam os links na página inteira, ficaram ambíguos; os localizadores passaram a procurar no menu (`navigation`), sem mudança no produto.

## README

O grupo pediu um README para a entrega, reaproveitando ao máximo os textos do documento de requisitos na apresentação do sistema:

> bora começar pelo readme, tenta reaproveitar ao maximo textos do doc de requisitos na mini apresentaca do sistema, de resto vamo decidir aq

A IA propôs a estrutura, e o grupo escolheu as seções (pilares de POO, stack e arquitetura, prints das telas e equipe). Sobre a IA, que ficou fora do escopo, o grupo pediu para mostrar onde ela entraria:

> seria bom a gente citar onde teria ia no nosso mvp n? n mexe em quase nd e mostra onde um llm poderia ajudar no sistema no q ela foi proposta no doc.. melhor do q simplesmente deixar sem

A seção "Onde entraria a IA" usa os objetivos do RF12 e do RF13 do documento e liga cada um à tela e aos dados que o MVP já tem. Os prints foram gerados pelo Playwright no banco de teste. Falha corrigida: a IA escreveu o período e o curso sem ter essa informação; o grupo informou os dados corretos.

## Repositório público e falha da CI por fuso horário

O grupo pediu para conferir e deixar o repositório público. A IA conferiu o histórico (sem `.env`, `materiais/`, senhas ou tokens) e apontou o e-mail pessoal nos commits; o grupo decidiu manter. Logo depois, a CI falhou num teste de Conteúdos da turma: após as 21h em Brasília, a máquina da CI (em UTC) já está no dia seguinte, e o teste calculava "hoje" no fuso da máquina, enquanto o sistema usa o horário de Brasília (RNF-06). O teste passou a usar o horário de Brasília, sem mudança no sistema.

## ADR 0020 (LLM fora do escopo) e revisão do C4

O grupo pediu para registrar a decisão sobre a IA:

> vamo registrar pelo menos a decisao de llm ficar fora do escopo n tem como testar, mt caro e decidindo ficar so na doc

A IA escreveu o ADR 0020 com esses motivos, e o grupo o aceitou. A pedido do grupo, a IA revisou o C4 da `docs/arquitetura.md` e apontou: a criança faltando no Contexto, "HTTPS" num sistema que roda em HTTP local e, nos Componentes, o módulo Início ausente, as ligações incompletas, os guards ausentes e descrições só com o número do RF. O grupo pediu a correção e o nível 4 (código), com diagramas de classes das hierarquias de POO e um guia de leitura. Os diagramas foram montados a partir do código (nomes, métodos, visibilidade e relações conferidos nos arquivos).

## Revisão para a apresentação de POO

Em 2026-12-02, véspera da apresentação, o grupo pediu uma revisão:

> preciso revisar as orientacoes a objeto do sistema, arquitetura c4 feita, e um pouco do fluxo implementado

A IA conferiu o código contra a `docs/arquitetura.md` e o C4 (as setas dos componentes contra os `imports` dos módulos) e apontou uma falha da própria documentação: os exemplos de código da seção "Exemplos" eram de antes da implementação e não batiam com o código (`@UsuarioAtual()`, `id: string` e `buscarVisivelPara` no lugar de `@Usuario()`, `ParseIntPipe` com `number` e `buscarVisivel`). O grupo pediu a correção:

> pode corrigir os exemplos e monta o roteiro de fala

Os exemplos passaram a ser trechos reais do módulo de crianças (controller, service, contrato e implementação do repositório e registro no módulo). No README, a descrição do C4 passou a citar o nível de classes. O roteiro de fala ficou só na conversa, por decisão do grupo.
