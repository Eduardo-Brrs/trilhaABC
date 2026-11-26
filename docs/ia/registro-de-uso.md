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

## Decisões do grupo sobre o banco

Respostas do grupo às perguntas feitas pela IA, em 2026-11-25.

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
| Como a trigger sabe quem alterou | Coluna `atualizado_por` na criança, gravada pela aplicação |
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

## Falhas da IA e correções

| Falha | Correção do grupo |
|---|---|
| A IA escreveu o PRD inteiro sozinha, preenchendo lacunas do documento de requisitos por conta própria | O grupo determinou que a IA não decide o conteúdo dos documentos: pergunta e escreve apenas o que o grupo decidir |
| A IA simplificou regras do documento de requisitos (substituição do professor e do cuidador ao desativar um profissional) | O grupo pediu fidelidade ao documento, e as regras foram restauradas |
| A IA incluiu no ADR 0001 o modo `strict` do TypeScript sem perguntar | O grupo pediu a explicação das opções e consequências, decidiu, e o ADR foi reescrito com as alternativas documentadas |
| A IA escreveu outras escolhas não discutidas nos ADRs (organização de pastas, sincronização do esquema, gerenciador de pacotes, banco dos testes) | Na revisão conjunta, cada uma virou uma pergunta ao grupo e foi documentada com alternativas |

## Pendente

- Prompt de implementação da Spec 0002 e as falhas encontradas no SQL gerado.
