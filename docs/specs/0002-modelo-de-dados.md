# Spec 0002: Modelo de dados

- **Status:** Aceito
- **Requisitos:** RF-01 a RF-10 e RNF-02, RNF-03, RNF-06 e RNF-09 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0003](../adr/0003-typeorm.md), [ADR 0004](../adr/0004-postgresql.md), [ADR 0007](../adr/0007-autenticacao-jwt.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0017](../adr/0017-chaves-inteiras-com-identity.md)
- **Depende de:** [Spec 0001](0001-fundacao.md)

Esta spec define todas as tabelas do MVP, a trigger, a view, os índices, as permissões das contas e o seed. As contas e os bancos são criados na [Spec 0001](0001-fundacao.md). As specs de cada funcionalidade usam estas tabelas e não as redefinem.

Os requisitos são citados pela numeração do PRD (ex.: RF-05.7). Quando a referência é ao documento de requisitos do grupo, a spec diz explicitamente "do documento de requisitos" (ex.: RF24 do documento de requisitos). A correspondência entre as duas numerações está no PRD.

## Princípios

- Apenas as tabelas dos 10 requisitos do MVP.
- Chaves primárias `INTEGER GENERATED ALWAYS AS IDENTITY`, com uma única exceção: as tabelas de ligação `profissional_perfil`, `crianca_responsavel` e `crianca_cuidador` usam a dupla de colunas como chave primária ([ADR 0017](../adr/0017-chaves-inteiras-com-identity.md)).
- Toda tabela raiz tem `escola_id`. As tabelas que dependem de outra (sessão, questões, alternativas, respostas e as tabelas de ligação) herdam a escola da tabela de que dependem.
- Registros relacionados pertencem à mesma escola, garantido no banco: cada tabela raiz referenciada tem `UNIQUE (id, escola_id)`, e as chaves estrangeiras entre tabelas raiz são compostas com `escola_id`.
- Cadastros são desativados pelo status, não apagados. Toda chave estrangeira tem `ON DELETE RESTRICT` escrito explicitamente no SQL, exceto onde esta spec indica outra regra. Sem a cláusula, o PostgreSQL usaria `NO ACTION`, que quase sempre se comporta igual, mas deixaria a regra implícita. A exclusão definitiva de responsáveis e crianças está fora do MVP.
- Apenas o CPF é gravado sem máscara, em `CHAR(11)` (RG04 do documento de requisitos). Os demais campos com máscara, como telefone e CEP, são gravados como digitados, com o formato verificado por `CHECK`.
- Datas com hora são `TIMESTAMPTZ`, em UTC. Senhas existem apenas como hash bcrypt.
- Nada que possa ser calculado é gravado: a situação do conteúdo, a série da criança, o tempo de realização e os acertos saem de consultas e da view.
- As regras do PRD que o banco consegue garantir são garantidas no banco e também nos services. As que o banco não consegue garantir estão na seção [Regras garantidas pela aplicação](#regras-garantidas-pela-aplicação) e ficam registradas em comentário no SQL.

## Migrations e script de entrega

- Todas as migrations são escritas à mão, com SQL puro em `queryRunner.query`. O comando `migration:generate` do TypeORM não é usado, porque não gera trigger, view, extensões nem índices de expressão, e poderia tentar apagá-los em gerações futuras.
- As entidades do TypeORM declaram as chaves com `@PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })`, para coincidir com o SQL das migrations ([ADR 0017](../adr/0017-chaves-inteiras-com-identity.md)).
- Para a entrega de Banco de Dados e o script de banco exigido pela disciplina de POO, um arquivo `.sql` legível e comentado é montado a partir das mesmas migrations, na ordem em que rodam.

## Diagrama

```mermaid
erDiagram
    escola ||--o{ usuario : tem
    usuario ||--o| profissional : "é"
    usuario ||--o| responsavel : "é"
    usuario ||--o{ sessao : abre
    profissional ||--|{ profissional_perfil : tem
    escola ||--o{ turma : tem
    profissional ||--o{ turma : "é professor de"
    turma ||--o{ crianca : tem
    crianca ||--|{ crianca_responsavel : tem
    responsavel ||--o{ crianca_responsavel : "é de"
    crianca ||--|{ crianca_cuidador : tem
    profissional ||--o{ crianca_cuidador : cuida
    crianca ||--o{ historico_nivel_crianca : registra
    escola ||--o{ conteudo : tem
    escola ||--o{ estado_crianca : tem
    conteudo ||--o{ atividade : classifica
    atividade ||--o{ questao : tem
    questao ||--|{ alternativa : tem
    turma ||--o{ conteudo_turma : trabalha
    conteudo ||--o{ conteudo_turma : classifica
    crianca ||--o{ vinculo_atividade : recebe
    atividade ||--o{ vinculo_atividade : "é vinculada"
    conteudo_turma |o--o{ vinculo_atividade : agrupa
    vinculo_atividade ||--o| realizacao : "é realizado"
    crianca_responsavel ||--o{ realizacao : registra
    realizacao ||--o{ realizacao_resposta : tem
    alternativa ||--o{ realizacao_resposta : "é escolhida"
```

## Extensões e funções

| Item | Uso |
|---|---|
| Extensão `unaccent` | Comparar textos sem diferenciar acentos |
| Extensão `pgcrypto` | Gerar o hash bcrypt da senha provisória no seed |
| Função `f_unaccent(text)` | `IMMUTABLE`, chama `public.unaccent('public.unaccent', $1)` com o schema qualificado. O PostgreSQL só aceita funções `IMMUTABLE` em índices, e a qualificação evita que o índice dependa do `search_path` |

## Entidade `Escola` (tabela `escola`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `codigo_inep` | `CHAR(8)` | Obrigatório, único, `CHECK` apenas 8 dígitos |
| `nome` | `VARCHAR(120)` | Obrigatório |
| `email` | `VARCHAR(120)` | Obrigatório, `CHECK (email = lower(email))` (RG02 do documento de requisitos) |
| `telefone` | `VARCHAR(15)` | Obrigatório, `CHECK` no formato `(XX) XXXX-XXXX` ou `(XX) 9XXXX-XXXX` (RG05 do documento de requisitos) |
| `cep` | `CHAR(9)` | Obrigatório, `CHECK` no formato `XXXXX-XXX` |
| `logradouro` | `VARCHAR(120)` | Obrigatório |
| `numero` | `VARCHAR(10)` | Opcional |
| `sem_numero` | `BOOLEAN` | Obrigatório, padrão `false` |
| `complemento` | `VARCHAR(120)` | Opcional |
| `bairro` | `VARCHAR(120)` | Obrigatório |
| `uf` | `CHAR(2)` | Obrigatório, `CHECK` entre as 26 UFs e o DF |
| `municipio` | `VARCHAR(120)` | Obrigatório |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |
| `criado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- `CHECK`: `numero` preenchido e `sem_numero = false`, ou `numero` nulo e `sem_numero = true`.
- O status "Aguardando confirmação" do documento de requisitos só existe com o autocadastro (RF01 do documento), fora do MVP. Uma migration futura o acrescenta.

## Entidade `Usuario` (tabela `usuario`)

Dados comuns a profissionais e responsáveis, incluindo o login.

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(120)` | Obrigatório, `CHECK` pelo menos 3 caracteres (RG03 do documento de requisitos) |
| `email` | `VARCHAR(120)` | Obrigatório, `CHECK (email = lower(email))` (RG02 do documento de requisitos), único no sistema inteiro sem diferenciar maiúsculas (índice único em `lower(email)`) |
| `telefone` | `VARCHAR(15)` | Obrigatório, mesmo `CHECK` de `escola.telefone` |
| `senha_hash` | `VARCHAR(60)` | Obrigatório, hash bcrypt |
| `deve_trocar_senha` | `BOOLEAN` | Obrigatório, padrão `true` (RF-01.9) |
| `tentativas_falhas` | `SMALLINT` | Obrigatório, padrão `0`, `CHECK >= 0` (RF-01.3) |
| `bloqueado_ate` | `TIMESTAMPTZ` | Opcional (RF-01.3) |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVO` e `DESATIVADO` |
| `criado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- `UNIQUE (id, escola_id)`.
- O e-mail é único no sistema inteiro, enquanto o CPF é único por escola. Isso segue o documento de requisitos (RF03 do documento): uma pessoa ligada a duas escolas tem um cadastro em cada uma, com um e-mail de acesso diferente.

## Entidade `Profissional` (tabela `profissional`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `usuario_id` | `INTEGER` | Obrigatório, único |
| `escola_id` | `INTEGER` | Obrigatório |
| `cpf` | `CHAR(11)` | Obrigatório, `CHECK` apenas 11 dígitos e não todos iguais (`cpf !~ '^(\d)\1{10}$'`, RG04 do documento de requisitos) |

- FK composta `(usuario_id, escola_id)` para `usuario (id, escola_id)`.
- `UNIQUE (usuario_id)`: um usuário é no máximo um profissional.
- `UNIQUE (escola_id, cpf)` (RF-02.2).
- `UNIQUE (id, escola_id)`.

## Tabela de ligação `profissional_perfil`

| Campo | Tipo | Regras |
|---|---|---|
| `profissional_id` | `INTEGER` | FK `profissional` |
| `perfil` | `VARCHAR(20)` | `CHECK` em `GESTOR`, `PROFESSOR` e `CUIDADOR` |

- Chave primária `(profissional_id, perfil)`.

## Entidade `Responsavel` (tabela `responsavel`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `usuario_id` | `INTEGER` | Obrigatório, único |
| `escola_id` | `INTEGER` | Obrigatório |
| `cpf` | `CHAR(11)` | Obrigatório, `CHECK` apenas 11 dígitos e não todos iguais (`cpf !~ '^(\d)\1{10}$'`, RG04 do documento de requisitos) |
| `parentesco` | `VARCHAR(10)` | Obrigatório, `CHECK` em `PAI`, `MAE` e `TUTOR` |
| `motivo_desativacao` | `VARCHAR(30)` | Opcional, `CHECK` em `SOLICITACAO_DO_RESPONSAVEL`, `ALTERACAO_DE_GUARDA`, `SAIDA_DA_ESCOLA` e `OUTRO` |

- FK composta `(usuario_id, escola_id)` para `usuario (id, escola_id)`.
- `UNIQUE (usuario_id)`: um usuário é no máximo um responsável.
- `UNIQUE (escola_id, cpf)` (RF-04.2).
- `UNIQUE (id, escola_id)`.

## Entidade `Sessao` (tabela `sessao`)

Sessões do login ([ADR 0007](../adr/0007-autenticacao-jwt.md)).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY`, enviado dentro do JWT |
| `usuario_id` | `INTEGER` | Obrigatório, FK `usuario` |
| `criada_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |
| `ultimo_uso_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |
| `revogada_em` | `TIMESTAMPTZ` | Opcional |

## Entidade `Turma` (tabela `turma`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(60)` | Obrigatório |
| `serie` | `VARCHAR(20)` | Obrigatório, `CHECK` em `PRE_ESCOLA_I`, `PRE_ESCOLA_II`, `ANO_1`, `ANO_2` e `ANO_3` |
| `ano_letivo` | `SMALLINT` | Obrigatório |
| `professor_id` | `INTEGER` | Obrigatório |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |

- FK composta `(professor_id, escola_id)` para `profissional (id, escola_id)`.
- `UNIQUE (escola_id, nome, ano_letivo)` (RF-03.2).
- `UNIQUE (id, escola_id)`.

## Entidade `Crianca` (tabela `crianca`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(120)` | Obrigatório, `CHECK` pelo menos 3 caracteres (RG03 do documento de requisitos) |
| `data_nascimento` | `DATE` | Obrigatório |
| `turma_id` | `INTEGER` | Obrigatório |
| `nivel_alfabetizacao` | `VARCHAR(25)` | Obrigatório, `CHECK` em `PRE_SILABICO`, `SILABICO`, `SILABICO_ALFABETICO` e `ALFABETICO` |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVO` e `DESATIVADO` |
| `motivo_desativacao` | `VARCHAR(30)` | Opcional, `CHECK` em `SAIDA_DA_ESCOLA`, `TRANSFERENCIA`, `SEM_RESPONSAVEL_ATIVO` e `OUTRO` |

- FK composta `(turma_id, escola_id)` para `turma (id, escola_id)`.
- `CHECK`: `status = 'ATIVO'` com `motivo_desativacao` nulo, ou `status = 'DESATIVADO'` com `motivo_desativacao` preenchido.
- `UNIQUE (id, escola_id)`.

## Tabelas de ligação `crianca_responsavel` e `crianca_cuidador`

| Tabela | Campos | Chave primária |
|---|---|---|
| `crianca_responsavel` | `crianca_id` (FK `crianca`), `responsavel_id` (FK `responsavel`) | `(crianca_id, responsavel_id)` |
| `crianca_cuidador` | `crianca_id` (FK `crianca`), `profissional_id` (FK `profissional`) | `(crianca_id, profissional_id)` |

## Entidade `HistoricoNivelCrianca` (tabela `historico_nivel_crianca`)

Preenchida apenas pela trigger, cuja função tem permissão de inserir aqui. A API só consegue ler (RF-05.7).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório |
| `crianca_id` | `INTEGER` | Obrigatório |
| `nivel_anterior` | `VARCHAR(25)` | Obrigatório, mesmo `CHECK` de `crianca.nivel_alfabetizacao` |
| `nivel_novo` | `VARCHAR(25)` | Obrigatório, mesmo `CHECK` |
| `alterado_por` | `INTEGER` | Obrigatório |
| `alterado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- FK composta `(crianca_id, escola_id)` para `crianca (id, escola_id)`.
- FK composta `(alterado_por, escola_id)` para `usuario (id, escola_id)`: quem alterou é da mesma escola da criança.
- A auditoria só do nível de alfabetização é um recorte do MVP. O documento de requisitos prevê o histórico de todos os cadastros (RG14 e RF24 do documento).

## Listas `conteudo` e `estado_crianca`

As duas tabelas têm a mesma estrutura e são preenchidas pelo seed com as listas padrão do documento de requisitos.

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(60)` | Obrigatório |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |

- Índice único em `(escola_id, lower(f_unaccent(nome)))`: uma opção não se repete na mesma lista, sem diferenciar maiúsculas, minúsculas e acentos (RF27 do documento de requisitos).
- `UNIQUE (id, escola_id)`.

## Entidade `Atividade` (tabela `atividade`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `titulo` | `VARCHAR(100)` | Obrigatório, `CHECK` pelo menos 3 caracteres |
| `conteudo_id` | `INTEGER` | Obrigatório |
| `formato` | `VARCHAR(10)` | Obrigatório, `CHECK` em `TEXTO`, `QUESTOES`, `DINAMICA` e `VIDEO` |
| `enunciado` | `VARCHAR(300)` | Obrigatório |
| `texto` | `VARCHAR(2000)` | Opcional |
| `link_video` | `VARCHAR(255)` | Opcional, `CHECK` começa com `https://` |
| `duracao_minutos` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 20 (RF-06.6) |
| `orientacoes` | `VARCHAR(1000)` | Opcional |
| `visibilidade` | `VARCHAR(10)` | Obrigatório, `CHECK` em `GERAL` e `EXCLUSIVA` |
| `crianca_id` | `INTEGER` | Opcional |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |
| `criado_por` | `INTEGER` | Obrigatório |

- FKs compostas com `escola_id`: `(conteudo_id, escola_id)` para `conteudo`, `(crianca_id, escola_id)` para `crianca` e `(criado_por, escola_id)` para `profissional`.
- `CHECK`: formato `TEXTO` ou `DINAMICA` exige `texto` (RF-06.3).
- `CHECK`: formato `VIDEO` exige `link_video` (RF-06.4).
- `CHECK`: `visibilidade = 'EXCLUSIVA'` com `crianca_id` preenchido, ou `visibilidade = 'GERAL'` com `crianca_id` nulo (RF-06.7).
- `UNIQUE (id, escola_id)`.

## Entidades `Questao` e `Alternativa` (tabelas `questao` e `alternativa`)

| Tabela | Campo | Tipo | Regras |
|---|---|---|---|
| `questao` | `id` | `INTEGER` | Chave primária, `IDENTITY` |
| | `atividade_id` | `INTEGER` | Obrigatório, FK `atividade` |
| | `ordem` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| | `pergunta` | `VARCHAR(300)` | Obrigatório |
| `alternativa` | `id` | `INTEGER` | Chave primária, `IDENTITY` |
| | `questao_id` | `INTEGER` | Obrigatório, FK `questao` |
| | `ordem` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 4 |
| | `texto` | `VARCHAR(100)` | Obrigatório |
| | `correta` | `BOOLEAN` | Obrigatório |

- `UNIQUE (atividade_id, ordem)` em `questao`: com o `CHECK` da ordem, garante no máximo 5 questões.
- `UNIQUE (id, atividade_id)` em `questao`, usado pela FK composta de `realizacao_resposta`.
- `UNIQUE (questao_id, ordem)` em `alternativa`: com o `CHECK` da ordem, garante no máximo 4 alternativas.
- Índice único em `alternativa (questao_id, lower(f_unaccent(texto)))`: alternativas da mesma questão não se repetem, sem diferenciar maiúsculas, minúsculas e acentos (RF-06.5).
- Índice único parcial em `alternativa (questao_id) WHERE correta`: no máximo uma alternativa correta por questão (RF-06.5).
- `UNIQUE (questao_id, id)` em `alternativa`, usado pela FK composta de `realizacao_resposta`.

## Entidade `ConteudoTurma` (tabela `conteudo_turma`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `turma_id` | `INTEGER` | Obrigatório |
| `conteudo_id` | `INTEGER` | Obrigatório |
| `descricao` | `VARCHAR(500)` | Opcional |
| `data_inicio` | `DATE` | Obrigatório |
| `data_termino` | `DATE` | Obrigatório. Quando não informada, o service grava `data_inicio` + 6 dias (RF-07.3) |

- FKs compostas com `escola_id`: `(turma_id, escola_id)` para `turma` e `(conteudo_id, escola_id)` para `conteudo`.
- `CHECK (data_termino >= data_inicio)` (RF-07.3).
- `UNIQUE (id, escola_id)`.

## Entidade `VinculoAtividade` (tabela `vinculo_atividade`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `crianca_id` | `INTEGER` | Obrigatório |
| `atividade_id` | `INTEGER` | Obrigatório |
| `conteudo_turma_id` | `INTEGER` | Opcional |
| `vinculado_por` | `INTEGER` | Obrigatório |
| `vinculado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- FKs compostas com `escola_id`: `(crianca_id, escola_id)` para `crianca`, `(atividade_id, escola_id)` para `atividade` e `(vinculado_por, escola_id)` para `profissional`.
- FK composta `(conteudo_turma_id, escola_id)` para `conteudo_turma` com `ON DELETE SET NULL (conteudo_turma_id)`: ao excluir o conteúdo, só a coluna do conteúdo fica nula, e o vínculo continua disponível (RF-07.7). A lista de colunas no `SET NULL` existe a partir do PostgreSQL 15.
- `UNIQUE (crianca_id, atividade_id)` (RF-08.3).

## Entidade `Realizacao` (tabela `realizacao`)

Uma realização por vínculo, pois refazer uma atividade concluída está fora do escopo. A existência da realização indica que a atividade está concluída (RF-09.6).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `crianca_id` | `INTEGER` | Obrigatório |
| `atividade_id` | `INTEGER` | Obrigatório |
| `registrado_por` | `INTEGER` | Obrigatório, id do responsável |
| `iniciada_em` | `TIMESTAMPTZ` | Obrigatório |
| `concluida_em` | `TIMESTAMPTZ` | Obrigatório |
| `atencao` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| `engajamento` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| `interesse` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| `estado_antes_id` | `INTEGER` | Obrigatório |
| `estado_depois_id` | `INTEGER` | Obrigatório |
| `observacoes` | `VARCHAR(500)` | Opcional |

- FK composta `(crianca_id, atividade_id)` para `vinculo_atividade (crianca_id, atividade_id)`: só se realiza uma atividade vinculada à criança, e um vínculo com realização não pode ser removido (RF-08.4).
- FK composta `(crianca_id, registrado_por)` para `crianca_responsavel (crianca_id, responsavel_id)`: quem registra é responsável daquela criança. Em troca, o vínculo entre a criança e um responsável que já registrou uma realização não pode ser desfeito.
- FKs compostas com `escola_id`: `(crianca_id, escola_id)` para `crianca` e `(estado_antes_id, escola_id)` e `(estado_depois_id, escola_id)` para `estado_crianca`.
- `UNIQUE (crianca_id, atividade_id)`: uma realização por vínculo.
- `UNIQUE (id, atividade_id)`, usado pela FK composta de `realizacao_resposta`.
- `CHECK (concluida_em >= iniciada_em)`.
- O tempo de realização é `concluida_em - iniciada_em`, calculado na view.

## Tabela `realizacao_resposta`

Respostas marcadas pelo responsável em atividades de formato Questões (RF-09.3).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `realizacao_id` | `INTEGER` | Obrigatório |
| `atividade_id` | `INTEGER` | Obrigatório |
| `questao_id` | `INTEGER` | Obrigatório |
| `alternativa_id` | `INTEGER` | Obrigatório |

- FK composta `(realizacao_id, atividade_id)` para `realizacao (id, atividade_id)`.
- FK composta `(questao_id, atividade_id)` para `questao (id, atividade_id)`: a questão respondida é da atividade da realização.
- FK composta `(questao_id, alternativa_id)` para `alternativa (questao_id, id)`: a alternativa marcada é da questão.
- `UNIQUE (realizacao_id, questao_id)`: uma resposta por questão.
- Os acertos são a contagem das respostas com alternativa correta, calculada na view.

## Índices

Índices pedidos pela disciplina de Banco de Dados:

| Índice | Motivo |
|---|---|
| `realizacao (crianca_id, concluida_em DESC)` | O acompanhamento (RF-10) e a view buscam as realizações de uma criança da mais recente para a mais antiga |
| Índice único em `usuario (lower(email))` | O login busca o usuário pelo e-mail sem diferenciar maiúsculas, e o índice também garante o e-mail único no sistema inteiro (RF-02.3 e RF-04.2) |

Índices em chaves estrangeiras usadas em consultas, que o PostgreSQL não cria sozinho: `crianca (turma_id)`, `crianca_responsavel (responsavel_id)`, `crianca_cuidador (profissional_id)`, `conteudo_turma (turma_id)`, `vinculo_atividade (atividade_id)` e `vinculo_atividade (conteudo_turma_id)`. Este último também evita que o `ON DELETE SET NULL` percorra a tabela inteira a cada exclusão de conteúdo.

## Trigger `trg_historico_nivel_crianca`

- Dispara `AFTER UPDATE OF nivel_alfabetizacao ON crianca`, para cada linha, quando o nível anterior é diferente do novo.
- O service faz a alteração do nível dentro de `manager.transaction()` do TypeORM e, nessa transação, antes do `UPDATE`, executa `SELECT set_config('app.usuario_id', $1, true)`, com o id do usuário como parâmetro. O terceiro argumento `true` faz a variável valer só até o fim da transação, como um `SET LOCAL`. O comando `SET` não aceita parâmetros, e montar o comando concatenando o id em texto abriria espaço para injeção de SQL.
- A trigger lê o usuário com `current_setting('app.usuario_id', true)`, que devolve nulo em vez de erro quando a variável não existe. Depois que uma conexão do pool já usou a variável, ela volta como texto vazio nas transações seguintes. Por isso, quando o valor vem nulo ou vazio, a trigger lança um erro com mensagem clara ("app.usuario_id não definido na transação"), e a alteração é desfeita.
- Insere em `historico_nivel_crianca` a escola, a criança, o nível anterior, o nível novo, o usuário e o momento da alteração.
- A função da trigger é `SECURITY DEFINER`, com dono `trilha_admin` e `search_path` fixo. Por isso ela consegue inserir no histórico mesmo com a conta `trilha_app` tendo apenas `SELECT` nessa tabela.

## View `vw_acompanhamento`

Uma linha por atividade vinculada a uma criança (RF-10).

| Coluna | Origem |
|---|---|
| `escola_id`, `crianca_id`, `crianca_nome` | `vinculo_atividade` e `crianca` |
| `atividade_id`, `atividade_titulo`, `formato` | `atividade` |
| `conteudo_nome` | `conteudo` da atividade |
| `situacao` | `CONCLUIDA` quando existe realização, senão `NAO_CONCLUIDA` |
| `concluida_em` | `realizacao` |
| `tempo` | `concluida_em - iniciada_em` |
| `acertos` | Contagem das respostas com alternativa correta, apenas no formato Questões |
| `total_questoes` | Contagem das questões da atividade, apenas no formato Questões |
| `registrado_por_nome` | Nome do usuário do responsável que registrou |
| `atencao`, `engajamento`, `interesse` | `realizacao` |
| `estado_antes`, `estado_depois` | Nomes em `estado_crianca` |
| `observacoes` | `realizacao` |

## Contas e permissões

As contas e os bancos são criados pelo `preparar-banco.sql`, definido na [Spec 0001](0001-fundacao.md). Esta spec define o que cada conta pode fazer.

| Conta | Papel | Permissões |
|---|---|---|
| `trilha_admin` | Dona dos bancos e das tabelas. Usada pela equipe da plataforma para rodar as migrations e o seed | Todas, nos objetos que possui |
| `trilha_app` | Usada pela API | `SELECT`, `INSERT` e `UPDATE` nas tabelas e uso das sequences das colunas `IDENTITY`, sem criar, alterar ou apagar estruturas. `DELETE` apenas nas quatro tabelas em que o PRD prevê exclusão de verdade: `conteudo_turma` (RF-07.6), `vinculo_atividade` (RF-08.4), `profissional_perfil` (retirada de perfil, RF-02.5 a RF-02.8) e `crianca_cuidador` (substituição do cuidador/pedagogo, RF-02.8). Em `historico_nivel_crianca`, apenas `SELECT`: o histórico não pode ser inserido, alterado nem excluído pela API (RF24 do documento de requisitos) |
| `trilha_relatorio` | Consultas de acompanhamento pela equipe da plataforma, fora da API | Apenas `SELECT` na view `vw_acompanhamento`. A view traz as linhas de todas as escolas: decisão do MVP, pois a conta é interna e não é usada pela API. Restringir por escola exigiria RLS, que está fora do MVP |

- As migrations, rodando como `trilha_admin`, concedem as permissões acima e configuram `ALTER DEFAULT PRIVILEGES FOR ROLE trilha_admin`, para que as tabelas e sequences criadas por migrations futuras já nasçam com `SELECT`, `INSERT` e `UPDATE` e o uso das sequences para a `trilha_app`, sem `DELETE`. Uma tabela nova que precise de exclusão recebe o `DELETE` por um `GRANT` explícito na própria migration.
- Ao substituir um cuidador/pedagogo (RF-02.8), o service apaga a ligação antiga em `crianca_cuidador` e insere a nova, na mesma transação. Assim, o cuidador substituído perde o acesso à criança. Nenhuma tabela aponta para `crianca_cuidador`, e o documento de requisitos não pede histórico desse vínculo.
- As demais tabelas não têm `DELETE` para a `trilha_app`. Sessões são revogadas pela coluna `revogada_em`. Em `crianca_responsavel`, a perda de guarda é tratada pela desativação do responsável (RF-04.6), que já corta o acesso; trocar o responsável de uma criança específica está fora do MVP.
- A API conecta com a conta `trilha_app`, pela `DATABASE_URL`. As migrations e o seed rodam com a conta `trilha_admin`, pela `DATABASE_URL_ADMIN` ([Spec 0001](0001-fundacao.md)).

## Seed (`backend/seed.sql`)

Script separado das migrations, rodado pela equipe da plataforma com a conta `trilha_admin`, depois das migrations. Cria:

- uma escola, com status `ATIVA`;
- o primeiro gestor: usuário com `deve_trocar_senha = true`, profissional e perfil `GESTOR`. A senha provisória vem da variável do psql `senha_gestor` (`psql -v senha_gestor=...`), usada na CI, que não tem ninguém para digitar. Um `\if :{?senha_gestor}` decide: com a variável, o script a usa; sem ela, pede a senha com `\prompt`. Sem o `\if`, a falta da variável deixaria o texto `:'senha_gestor'` literal no comando. A senha passada com `-v` fica no histórico do terminal, então, fora da CI, o recomendado é omiti-la e digitar no `\prompt`. A senha é convertida em hash bcrypt com `crypt(senha, gen_salt('bf', 10))` da extensão `pgcrypto`, que gera um hash `$2a$` aceito pelo bcrypt do Node. O custo 10 é o mesmo usado pela API ao gravar senhas; sem ele, o `pgcrypto` usaria o custo 6, mais fraco. A senha nunca fica escrita no arquivo;
- a lista padrão de Conteúdo: Consciência fonológica, Nome próprio, Letras, Sílabas, Palavras, Leitura de frases, Números até 10 e Soma e subtração;
- a lista padrão de Estado da criança: Calma, Agitada, Cansada, Ansiosa e Animada.

## Regras garantidas pela aplicação

Regras que o banco não consegue garantir, porque dependem da data atual, da contagem de linhas ou de dados de outras tabelas. Ficam nos services e registradas em comentário no SQL:

- Idade da criança entre 4 e 8 anos na data do cadastro (RF-05.2).
- Ano letivo da turma entre o ano anterior e o seguinte ao atual (RF-03.3).
- Data de início do conteúdo dentro do ano letivo da turma (RF-07.2).
- Pelo menos 1 questão por atividade de formato Questões e pelo menos 2 alternativas por questão, com exatamente uma correta (RF-06.5). O banco garante os máximos e no máximo uma correta.
- Pelo menos um gestor ativo por escola (RF-02.6).
- Pelo menos um responsável e um cuidador/pedagogo por criança (RF-05.1).
- O professor da turma tem o perfil Professor, e o cuidador da criança tem o perfil Cuidador/pedagogo (RF-03.4 e RF-05.1).
- O motivo da desativação do responsável é obrigatório quando o usuário é desativado (RF-04.4), pois o status fica em `usuario`.
- A atividade exclusiva é de uma criança vinculada ao cuidador/pedagogo (RF-06.7).
- Nas tabelas de ligação (`crianca_responsavel` e `crianca_cuidador`), a criança e o responsável ou cuidador são da mesma escola, pois essas tabelas não têm `escola_id`.
- O conteúdo da turma associado a um vínculo é da turma da criança e está Previsto ou Em andamento (RF-08.2). A chave estrangeira composta só garante que é da mesma escola.
- Uma atividade exclusiva só é vinculada à criança dela, e uma atividade desativada não é vinculada a novas crianças (RF-08.1 e RF-06.9).
- Uma turma com crianças ativas não pode ser desativada (RF-03.6).
- Questões só existem em atividades de formato Questões (RF-06.5).
- CPF com dígitos verificadores válidos, telefone com DDD brasileiro válido e nome com nome e sobrenome (RG03 a RG05 do documento de requisitos). O banco garante apenas o formato, o CPF sem todos os dígitos iguais e o mínimo de 3 caracteres.
- Espaços no início e no fim descartados e e-mail convertido para minúsculas antes de gravar (RG02 do documento de requisitos). O banco recusa e-mail com maiúsculas.

- Um conteúdo da turma só pode ser excluído se nenhuma atividade associada a ele tiver sido realizada (RF-07.6). O banco não bloqueia essa exclusão: a chave estrangeira de `vinculo_atividade` para `conteudo_turma` é `SET NULL` (RF-07.7), e a realização não aponta para o conteúdo. O service verifica antes de excluir e lança uma exceção de domínio com mensagem clara.

A exclusão de um vínculo de atividade que já tem realização (RF-08.4) é bloqueada pelo banco, pela chave estrangeira com `RESTRICT` da realização para o vínculo. Mesmo assim, o service verifica antes e lança uma exceção de domínio com mensagem clara, em vez de deixar o erro da chave estrangeira chegar ao usuário ([ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md)).

## Testes

- [x] As migrations rodam no banco de desenvolvimento e depois no de teste, na mesma instalação, sem erro.
- [x] As migrations criam as extensões, a função `f_unaccent`, todas as tabelas, a trigger, a view, os índices e as permissões.
- [x] O seed roda depois das migrations e cria a escola, o gestor com senha em hash bcrypt e as listas padrão, recebendo a senha por `-v senha_gestor`, e, sem a variável, pede a senha com `\prompt` em vez de dar erro de sintaxe.
- [x] Cada `CHECK`, `UNIQUE` e chave estrangeira desta spec rejeita um dado inválido.
- [x] Uma chave estrangeira composta com `escola_id` rejeita um registro que aponta para outra escola.
- [x] O índice único de e-mail rejeita o mesmo e-mail com maiúsculas diferentes.
- [x] Os índices com `f_unaccent` rejeitam textos iguais que diferem só em acentos ou maiúsculas, nas alternativas e nas listas.
- [x] O índice parcial rejeita uma segunda alternativa correta na mesma questão.
- [x] A trigger grava o histórico, com o usuário de `app.usuario_id`, quando o nível muda, e não grava quando o nível continua o mesmo.
- [x] A alteração de nível sem `app.usuario_id` na transação falha com a mensagem clara, tanto numa conexão nova (variável inexistente) quanto numa conexão que já usou a variável antes (texto vazio).
- [x] Excluir um conteúdo da turma mantém os vínculos, com `conteudo_turma_id` nulo.
- [x] Um vínculo com realização não pode ser removido.
- [x] Uma realização registrada por um responsável que não é da criança é rejeitada.
- [x] Uma resposta com questão de outra atividade é rejeitada.
- [x] A view mostra uma atividade não concluída e uma concluída, com tempo e acertos calculados.
- [x] A conta `trilha_app` não consegue criar nem alterar tabelas.
- [x] A conta `trilha_app` não consegue inserir, alterar nem excluir registros de `historico_nivel_crianca`.
- [x] A conta `trilha_app` consegue excluir em `conteudo_turma`, `vinculo_atividade`, `profissional_perfil` e `crianca_cuidador`, e não consegue excluir em nenhuma outra tabela.
- [x] As chaves estrangeiras do esquema têm `ON DELETE RESTRICT`, exceto a de `vinculo_atividade` para `conteudo_turma` (consulta em `pg_constraint`).
- [x] A conta `trilha_relatorio` consegue ler a view e não consegue ler as tabelas.
- [x] Uma tabela criada por uma migration nova já tem `SELECT`, `INSERT` e `UPDATE` para a `trilha_app`, e não tem `DELETE`.
- [x] O hash do gestor criado pelo seed tem custo 10 (`$2a$10$`).
