# Spec 0002: Modelo de dados

- **Status:** Proposto
- **Requisitos:** RF-01 a RF-10 e RNF-02, RNF-03, RNF-06 e RNF-09 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0003](../adr/0003-typeorm.md), [ADR 0004](../adr/0004-postgresql.md), [ADR 0007](../adr/0007-autenticacao-jwt.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0017](../adr/0017-chaves-inteiras-com-identity.md)
- **Depende de:** [Spec 0001](0001-fundacao.md)

Esta spec define todas as tabelas do MVP, a trigger, a view, os índices, as contas e permissões e o seed. As specs de cada funcionalidade usam estas tabelas e não as redefinem. O SQL entregue à disciplina de Banco de Dados é o das migrations geradas a partir desta spec.

## Princípios

- Apenas as tabelas dos 10 requisitos do MVP. Row Level Security fica fora desta versão.
- Chaves primárias `INTEGER GENERATED ALWAYS AS IDENTITY`, com uma única exceção: as tabelas de ligação `profissional_perfil`, `crianca_responsavel` e `crianca_cuidador` usam a dupla de colunas como chave primária ([ADR 0017](../adr/0017-chaves-inteiras-com-identity.md)).
- Toda tabela com dados de uma escola tem `escola_id`, o que isola uma escola da outra.
- Cadastros são desativados pelo status, não apagados. As chaves estrangeiras usam `ON DELETE RESTRICT`, exceto onde indicado.
- Apenas o CPF é gravado sem máscara, em `CHAR(11)` (RG04). Os demais campos com máscara, como telefone e CEP, são gravados como digitados, com o formato verificado por `CHECK`. Datas com hora são `TIMESTAMPTZ`, em UTC. Senhas existem apenas como hash bcrypt.
- Nada que possa ser calculado é gravado: a situação do conteúdo, a série da criança, o tempo de realização e os acertos saem de consultas e da view.
- As regras do PRD que o banco consegue garantir são garantidas no banco e também nos services. As que o banco não consegue garantir estão na seção [Regras garantidas pela aplicação](#regras-garantidas-pela-aplicação) e ficam registradas em comentário no SQL.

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
    realizacao ||--o{ realizacao_resposta : tem
    alternativa ||--o{ realizacao_resposta : "é escolhida"
```

## Entidade `Escola` (tabela `escola`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `codigo_inep` | `CHAR(8)` | Obrigatório, único, `CHECK` apenas 8 dígitos |
| `nome` | `VARCHAR(120)` | Obrigatório |
| `email` | `VARCHAR(120)` | Obrigatório |
| `telefone` | `VARCHAR(15)` | Obrigatório, `CHECK` no formato `(XX) XXXX-XXXX` ou `(XX) 9XXXX-XXXX` (RG05) |
| `cep` | `CHAR(9)` | Obrigatório, `CHECK` no formato `XXXXX-XXX` |
| `logradouro` | `VARCHAR(120)` | Obrigatório |
| `numero` | `VARCHAR(10)` | Opcional |
| `sem_numero` | `BOOLEAN` | Obrigatório, padrão `false` |
| `complemento` | `VARCHAR(120)` | Opcional |
| `bairro` | `VARCHAR(120)` | Obrigatório |
| `uf` | `CHAR(2)` | Obrigatório |
| `municipio` | `VARCHAR(120)` | Obrigatório |
| `status` | `VARCHAR(30)` | Obrigatório, `CHECK` em `AGUARDANDO_CONFIRMACAO`, `ATIVA` e `DESATIVADA` |
| `criado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- `CHECK`: `numero` preenchido e `sem_numero = false`, ou `numero` nulo e `sem_numero = true`.

## Entidade `Usuario` (tabela `usuario`)

Dados comuns a profissionais e responsáveis, incluindo o login.

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(120)` | Obrigatório |
| `email` | `VARCHAR(120)` | Obrigatório, único sem diferenciar maiúsculas (índice único em `lower(email)`) |
| `telefone` | `VARCHAR(15)` | Obrigatório, `CHECK` no formato `(XX) XXXX-XXXX` ou `(XX) 9XXXX-XXXX` (RG05) |
| `senha_hash` | `VARCHAR(60)` | Obrigatório, hash bcrypt |
| `deve_trocar_senha` | `BOOLEAN` | Obrigatório, padrão `true` (RF-01.9) |
| `tentativas_falhas` | `SMALLINT` | Obrigatório, padrão `0`, `CHECK >= 0` (RF-01.3) |
| `bloqueado_ate` | `TIMESTAMPTZ` | Opcional (RF-01.3) |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVO` e `DESATIVADO` |
| `criado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- `UNIQUE (id, escola_id)`, para que as tabelas filhas referenciem o usuário junto com a escola.

## Entidade `Profissional` (tabela `profissional`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `usuario_id` | `INTEGER` | Obrigatório, único |
| `escola_id` | `INTEGER` | Obrigatório |
| `cpf` | `CHAR(11)` | Obrigatório, `CHECK` apenas 11 dígitos |

- FK composta `(usuario_id, escola_id)` para `usuario (id, escola_id)`: o profissional pertence à mesma escola do usuário.
- `UNIQUE (usuario_id)`: um usuário é no máximo um profissional.
- `UNIQUE (escola_id, cpf)` (RF-02.2).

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
| `cpf` | `CHAR(11)` | Obrigatório, `CHECK` apenas 11 dígitos |
| `parentesco` | `VARCHAR(10)` | Obrigatório, `CHECK` em `PAI`, `MAE` e `TUTOR` |
| `motivo_desativacao` | `VARCHAR(30)` | Opcional, `CHECK` em `SOLICITACAO_DO_RESPONSAVEL`, `ALTERACAO_DE_GUARDA`, `SAIDA_DA_ESCOLA` e `OUTRO` |

- FK composta `(usuario_id, escola_id)` para `usuario (id, escola_id)`.
- `UNIQUE (usuario_id)`: um usuário é no máximo um responsável.
- `UNIQUE (escola_id, cpf)` (RF-04.2).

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
| `professor_id` | `INTEGER` | Obrigatório, FK `profissional` |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |

- `UNIQUE (escola_id, nome, ano_letivo)` (RF-03.2).

## Entidade `Crianca` (tabela `crianca`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(120)` | Obrigatório |
| `data_nascimento` | `DATE` | Obrigatório |
| `turma_id` | `INTEGER` | Obrigatório, FK `turma` |
| `nivel_alfabetizacao` | `VARCHAR(25)` | Obrigatório, `CHECK` em `PRE_SILABICO`, `SILABICO`, `SILABICO_ALFABETICO` e `ALFABETICO` |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVO` e `DESATIVADO` |
| `motivo_desativacao` | `VARCHAR(30)` | Opcional, `CHECK` em `SAIDA_DA_ESCOLA`, `TRANSFERENCIA`, `SEM_RESPONSAVEL_ATIVO` e `OUTRO` |
| `atualizado_por` | `INTEGER` | Opcional, FK `usuario`. Gravado pela aplicação a cada alteração, lido pela trigger |
| `atualizado_em` | `TIMESTAMPTZ` | Opcional |

- `CHECK`: `status = 'ATIVO'` com `motivo_desativacao` nulo, ou `status = 'DESATIVADO'` com `motivo_desativacao` preenchido.

## Tabelas de ligação `crianca_responsavel` e `crianca_cuidador`

| Tabela | Campos | Chave primária |
|---|---|---|
| `crianca_responsavel` | `crianca_id` (FK `crianca`), `responsavel_id` (FK `responsavel`) | `(crianca_id, responsavel_id)` |
| `crianca_cuidador` | `crianca_id` (FK `crianca`), `profissional_id` (FK `profissional`) | `(crianca_id, profissional_id)` |

## Entidade `HistoricoNivelCrianca` (tabela `historico_nivel_crianca`)

Preenchida apenas pela trigger (RF-05.7).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `crianca_id` | `INTEGER` | Obrigatório, FK `crianca` |
| `nivel_anterior` | `VARCHAR(25)` | Obrigatório, mesmo `CHECK` de `crianca.nivel_alfabetizacao` |
| `nivel_novo` | `VARCHAR(25)` | Obrigatório, mesmo `CHECK` |
| `alterado_por` | `INTEGER` | Obrigatório, FK `usuario` |
| `alterado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

## Listas `conteudo` e `estado_crianca`

As duas tabelas têm a mesma estrutura e são preenchidas pelo seed com as listas padrão do documento de requisitos.

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `nome` | `VARCHAR(60)` | Obrigatório |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |

- `UNIQUE (escola_id, nome)`.

## Entidade `Atividade` (tabela `atividade`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `titulo` | `VARCHAR(100)` | Obrigatório, `CHECK` pelo menos 3 caracteres |
| `conteudo_id` | `INTEGER` | Obrigatório, FK `conteudo` |
| `formato` | `VARCHAR(10)` | Obrigatório, `CHECK` em `TEXTO`, `QUESTOES`, `DINAMICA` e `VIDEO` |
| `enunciado` | `VARCHAR(300)` | Obrigatório |
| `texto` | `VARCHAR(2000)` | Opcional |
| `link_video` | `VARCHAR(255)` | Opcional, `CHECK` começa com `https://` |
| `duracao_minutos` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 20 (RF-06.6) |
| `orientacoes` | `VARCHAR(1000)` | Opcional |
| `visibilidade` | `VARCHAR(10)` | Obrigatório, `CHECK` em `GERAL` e `EXCLUSIVA` |
| `crianca_id` | `INTEGER` | Opcional, FK `crianca` |
| `status` | `VARCHAR(20)` | Obrigatório, `CHECK` em `ATIVA` e `DESATIVADA` |
| `criado_por` | `INTEGER` | Obrigatório, FK `profissional` |

- `CHECK`: formato `TEXTO` ou `DINAMICA` exige `texto` (RF-06.3).
- `CHECK`: formato `VIDEO` exige `link_video` (RF-06.4).
- `CHECK`: `visibilidade = 'EXCLUSIVA'` com `crianca_id` preenchido, ou `visibilidade = 'GERAL'` com `crianca_id` nulo (RF-06.7).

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
- `UNIQUE (questao_id, ordem)` em `alternativa`: com o `CHECK` da ordem, garante no máximo 4 alternativas.
- Índice único em `alternativa (questao_id, lower(unaccent(texto)))`: alternativas da mesma questão não se repetem, sem diferenciar maiúsculas, minúsculas e acentos (RF-06.5). Usa a extensão `unaccent`, por meio de uma função `IMMUTABLE` que a envolve, exigida pelo PostgreSQL em índices.
- Índice único parcial em `alternativa (questao_id) WHERE correta`: no máximo uma alternativa correta por questão (RF-06.5).
- `UNIQUE (questao_id, id)` em `alternativa`, usado pela FK composta de `realizacao_resposta`.

## Entidade `ConteudoTurma` (tabela `conteudo_turma`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `turma_id` | `INTEGER` | Obrigatório, FK `turma` |
| `conteudo_id` | `INTEGER` | Obrigatório, FK `conteudo` |
| `descricao` | `VARCHAR(500)` | Opcional |
| `data_inicio` | `DATE` | Obrigatório |
| `data_termino` | `DATE` | Obrigatório. Quando não informada, o service grava `data_inicio` + 6 dias (RF-07.3) |

- `CHECK (data_termino >= data_inicio)` (RF-07.3).

## Entidade `VinculoAtividade` (tabela `vinculo_atividade`)

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `crianca_id` | `INTEGER` | Obrigatório, FK `crianca` |
| `atividade_id` | `INTEGER` | Obrigatório, FK `atividade` |
| `conteudo_turma_id` | `INTEGER` | Opcional, FK `conteudo_turma` com `ON DELETE SET NULL` (RF-07.7) |
| `vinculado_por` | `INTEGER` | Obrigatório, FK `profissional` |
| `vinculado_em` | `TIMESTAMPTZ` | Obrigatório, padrão `now()` |

- `UNIQUE (crianca_id, atividade_id)` (RF-08.3).

## Entidade `Realizacao` (tabela `realizacao`)

Uma realização por vínculo, pois refazer uma atividade concluída está fora do escopo. A existência da realização indica que a atividade está concluída (RF-09.6).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `escola_id` | `INTEGER` | Obrigatório, FK `escola` |
| `crianca_id` | `INTEGER` | Obrigatório |
| `atividade_id` | `INTEGER` | Obrigatório |
| `registrado_por` | `INTEGER` | Obrigatório, FK `responsavel` |
| `iniciada_em` | `TIMESTAMPTZ` | Obrigatório |
| `concluida_em` | `TIMESTAMPTZ` | Obrigatório |
| `atencao` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| `engajamento` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| `interesse` | `SMALLINT` | Obrigatório, `CHECK` entre 1 e 5 |
| `estado_antes_id` | `INTEGER` | Obrigatório, FK `estado_crianca` |
| `estado_depois_id` | `INTEGER` | Obrigatório, FK `estado_crianca` |
| `observacoes` | `VARCHAR(500)` | Opcional |

- FK composta `(crianca_id, atividade_id)` para `vinculo_atividade (crianca_id, atividade_id)`: só se realiza uma atividade vinculada à criança, e um vínculo com realização não pode ser removido (RF-08.4).
- `UNIQUE (crianca_id, atividade_id)`: uma realização por vínculo.
- `CHECK (concluida_em >= iniciada_em)`.
- O tempo de realização é `concluida_em - iniciada_em`, calculado na view.

## Tabela `realizacao_resposta`

Respostas marcadas pelo responsável em atividades de formato Questões (RF-09.3).

| Campo | Tipo | Regras |
|---|---|---|
| `id` | `INTEGER` | Chave primária, `IDENTITY` |
| `realizacao_id` | `INTEGER` | Obrigatório, FK `realizacao` |
| `questao_id` | `INTEGER` | Obrigatório |
| `alternativa_id` | `INTEGER` | Obrigatório |

- `UNIQUE (realizacao_id, questao_id)`: uma resposta por questão.
- FK composta `(questao_id, alternativa_id)` para `alternativa (questao_id, id)`: a alternativa marcada pertence à questão.
- Os acertos são a contagem das respostas com alternativa correta, calculada na view.

## Índices

| Índice | Motivo |
|---|---|
| `realizacao (crianca_id, concluida_em DESC)` | O acompanhamento (RF-10) e a view buscam as realizações de uma criança da mais recente para a mais antiga |
| Índice único em `usuario (lower(email))` | O login busca o usuário pelo e-mail sem diferenciar maiúsculas, e o índice também garante o e-mail único no sistema inteiro (RF-02.3 e RF-04.2) |

## Trigger `trg_historico_nivel_crianca`

- Dispara `AFTER UPDATE OF nivel_alfabetizacao ON crianca`, para cada linha, quando o nível anterior é diferente do novo.
- Insere em `historico_nivel_crianca` a escola, a criança, o nível anterior, o nível novo, `NEW.atualizado_por` e o momento da alteração.
- Como `alterado_por` é obrigatório, uma alteração de nível sem `atualizado_por` falha, o que obriga a aplicação a informar quem alterou.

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

## Preparação do banco

Passo único, feito uma vez em cada máquina e na CI, antes da primeira migration, com o superusuário `postgres` da instalação. Fica em um script versionado (`backend/preparar-banco.sql`) e descrito no README:

- criar a conta `trilha_admin`, com permissão para criar contas (`CREATEROLE`);
- criar o banco de desenvolvimento e o banco de teste, com `trilha_admin` como dono.

## Contas e permissões

| Conta | Papel | Permissões |
|---|---|---|
| `trilha_admin` | Dona das tabelas. Usada pela equipe da plataforma para rodar as migrations e o seed | Todas, nas tabelas que possui |
| `trilha_app` | Usada pela API | `SELECT`, `INSERT`, `UPDATE` e `DELETE` nas tabelas, sem criar, alterar ou apagar estruturas. Em `historico_nivel_crianca`, apenas `SELECT` e `INSERT`: o histórico não pode ser alterado nem excluído (RF24 do documento de requisitos) |
| `trilha_relatorio` | Consultas de acompanhamento | Apenas `SELECT` na view `vw_acompanhamento` |

- A API conecta com a conta `trilha_app`, pela `DATABASE_URL`. As migrations e o seed rodam com a conta `trilha_admin`, pela `DATABASE_URL_ADMIN` ([Spec 0001](0001-fundacao.md)).
- As migrations criam as contas sem senha no código. As senhas são definidas pelo `trilha_admin` com `ALTER ROLE ... PASSWORD` fora das migrations.

## Seed (`backend/seed.sql`)

Script separado das migrations, rodado pela equipe da plataforma com a conta `trilha_admin`. Cria:

- uma escola, com status `ATIVA`;
- o primeiro gestor: usuário com `deve_trocar_senha = true`, profissional e perfil `GESTOR`. A senha provisória não fica no arquivo: é informada por uma variável na hora de rodar o seed;
- a lista padrão de Conteúdo: Consciência fonológica, Nome próprio, Letras, Sílabas, Palavras, Leitura de frases, Números até 10 e Soma e subtração;
- a lista padrão de Estado da criança: Calma, Agitada, Cansada, Ansiosa e Animada.

## Regras garantidas pela aplicação

Regras que um `CHECK` não consegue garantir, porque dependem da data atual, da contagem de linhas ou de outras tabelas. Ficam nos services e registradas em comentário no SQL:

- Idade da criança entre 4 e 8 anos na data do cadastro (RF-05.2).
- Ano letivo da turma entre o ano anterior e o seguinte ao atual (RF-03.3).
- Data de início do conteúdo dentro do ano letivo da turma (RF-07.2).
- Pelo menos 1 questão por atividade de formato Questões e pelo menos 2 alternativas por questão, com exatamente uma correta (RF-06.5). O banco garante os máximos e no máximo uma correta.
- Pelo menos um gestor ativo por escola (RF-02.6).
- Pelo menos um responsável e um cuidador/pedagogo por criança (RF-05.1).
- O professor da turma tem o perfil Professor, e o cuidador da criança tem o perfil Cuidador/pedagogo (RF-03.4 e RF-05.1).
- O motivo da desativação do responsável é obrigatório quando o usuário é desativado (RF-04.4), pois o status fica em `usuario`.
- A atividade exclusiva é de uma criança vinculada ao cuidador/pedagogo (RF-06.7).
- Registros relacionados pertencem à mesma escola: a turma e os vínculos da criança, o professor da turma, a atividade e o conteúdo do vínculo, entre outros. Apenas profissional e responsável têm essa garantia no banco, pela chave estrangeira composta com `usuario`.

## Testes

- [ ] As migrations rodam em um banco vazio com a conta `trilha_admin` e criam todas as tabelas, a trigger, a view, os índices e as contas.
- [ ] O seed roda depois das migrations e cria a escola, o gestor e as listas padrão.
- [ ] Cada `CHECK`, `UNIQUE` e chave estrangeira desta spec rejeita um dado inválido.
- [ ] O índice único de e-mail rejeita o mesmo e-mail com maiúsculas diferentes.
- [ ] O índice de alternativas rejeita textos iguais que diferem só em acentos ou maiúsculas.
- [ ] O índice parcial rejeita uma segunda alternativa correta na mesma questão.
- [ ] A trigger grava o histórico quando o nível muda e não grava quando o nível continua o mesmo.
- [ ] A alteração de nível sem `atualizado_por` falha.
- [ ] Excluir um conteúdo da turma mantém os vínculos, com `conteudo_turma_id` nulo.
- [ ] Um vínculo com realização não pode ser removido.
- [ ] A view mostra uma atividade não concluída e uma concluída, com tempo e acertos calculados.
- [ ] A conta `trilha_app` não consegue criar nem alterar tabelas.
- [ ] A conta `trilha_relatorio` consegue ler a view e não consegue ler as tabelas.
- [ ] A conta `trilha_app` não consegue alterar nem excluir registros de `historico_nivel_crianca`.
