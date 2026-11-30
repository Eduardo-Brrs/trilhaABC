# Spec 0009: Conteúdo da turma

- **Status:** Implementado
- **Requisitos:** RF-07, RNF-02, RNF-04, RNF-05 e RNF-06 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0005](0005-turmas.md)

Esta spec implementa o cadastro, a consulta, a alteração e a exclusão dos conteúdos das turmas pelo professor. Ela usa as tabelas `conteudo_turma`, `turma`, `conteudo`, `vinculo_atividade` e `realizacao` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF10 do documento de requisitos, dentro do escopo do PRD: sem a visualização pelo responsável (RF14 do documento) e sem o histórico de alterações (RG14 do documento).

## Situação do conteúdo

Calculada a partir das datas, com a data de hoje no horário de Brasília (RF-07.4):

| Situação | Condição |
|---|---|
| `PREVISTO` | `data_inicio` depois de hoje |
| `EM_ANDAMENTO` | Hoje entre `data_inicio` e `data_termino`, inclusive |
| `ENCERRADO` | `data_termino` antes de hoje |

## Exceções de domínio (`conteudos/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem | Resposta HTTP |
|---|---|---|
| `ConteudoDaTurmaNaoEncontrado` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `TurmaDoConteudoInvalida` | "Campo preenchido incorretamente" (RG01), no campo Turma | 400 |
| `ConteudoInvalido` | "Campo preenchido incorretamente" (RG01), no campo Conteúdo | 400 |
| `DataInicioForaDoAnoLetivo` | "A data de início deve estar dentro do ano letivo da turma" (documento de requisitos) | 400 |
| `DataTerminoAnteriorAoInicio` | "Campo preenchido incorretamente" (RG01), no campo Término previsto | 400 |
| `ConteudoComAtividadesRealizadas` | "Este conteúdo já possui atividades realizadas e não pode ser excluído. Você pode alterar a data de término" (documento de requisitos) | 409 |

## `ConteudoTurmaRepositorio` (`conteudos/`)

Contrato em classe abstrata, com a implementação `TypeOrmConteudoTurmaRepositorio`.

| Método | O que consulta ou grava |
|---|---|
| `listar(escolaId, professorId, filtros, hoje, pagina)` | Conteúdos das turmas em que o profissional é o professor responsável, com turma, conteúdo, descrição, datas e situação calculada, 20 por página, da data de início mais recente para a mais antiga. Filtros de turma, conteúdo e situação |
| `buscarDoProfessor(escolaId, professorId, id)` | Conteúdo de uma turma do professor, ou `null` |
| `temAtividadeRealizada(id)` | Diz se alguma atividade vinculada e associada ao conteúdo já foi realizada |
| `cadastrar(dados)` | Grava o conteúdo |
| `alterar(id, dados)` | Grava os dados |
| `excluir(id)` | Apaga o conteúdo. Os vínculos associados ficam com `conteudo_turma_id` nulo, pela chave estrangeira (RF-07.7) |
| `turmasAtivasDoProfessor(escolaId, professorId)` | `{ id, nome, anoLetivo }` das turmas ativas do professor |
| `conteudosAtivos(escolaId)` | `{ id, nome }` da lista de conteúdos ativos da escola |

## `ConteudoTurmaService` (`conteudos/`)

Recebe `ConteudoTurmaRepositorio` por injeção de dependência. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas nas turmas em que ele é o professor responsável (`profissionalId`).

| Método | Regra |
|---|---|
| `listar(usuario, filtros, pagina)` | Conteúdos das turmas do professor (RF-07.5) |
| `buscar(usuario, id)` | Conteúdo de uma turma do professor. Lança `ConteudoDaTurmaNaoEncontrado` caso contrário |
| `listarOpcoes(usuario)` | Turmas ativas do professor e conteúdos ativos da escola |
| `cadastrar(usuario, dados)` | Regras abaixo (RF-07.1 a RF-07.3) |
| `alterar(usuario, id, dados)` | Mesmas regras do cadastro, em todos os campos |
| `excluir(usuario, id)` | Lança `ConteudoComAtividadesRealizadas` se alguma atividade associada já foi realizada. Senão, exclui (RF-07.6 e RF-07.7) |

- **Turma:** turma ativa da escola em que o usuário é o professor responsável. Caso contrário, lança `TurmaDoConteudoInvalida`.
- **Conteúdo:** conteúdo ativo da lista da escola. Caso contrário, lança `ConteudoInvalido`.
- **Data de início (RF-07.2):** o ano da data de início deve ser o ano letivo da turma. Caso contrário, lança `DataInicioForaDoAnoLetivo`.
- **Data de término (RF-07.3):** se informada, não pode ser anterior à de início, ou lança `DataTerminoAnteriorAoInicio`. Se não informada, grava a data de início mais 6 dias.

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `SalvarConteudoTurmaDto` (cadastro e alteração) | `turmaId` | Obrigatório, inteiro |
| | `conteudoId` | Obrigatório, inteiro |
| | `descricao` | Opcional, até 500 caracteres |
| | `dataInicio` | Obrigatória, data válida no formato AAAA-MM-DD (a tela usa DD/MM/AAAA, RG07) |
| | `dataTermino` | Opcional, data válida no mesmo formato |
| `FiltroConteudosTurmaDto` | `turmaId`, `conteudoId` | Opcionais, inteiros |
| | `situacao` | Opcional, `PREVISTO`, `EM_ANDAMENTO` ou `ENCERRADO` |
| | `pagina` | Opcional, inteiro a partir de 1 (padrão 1) |

## Rotas da API (`/api/conteudos-turma`)

Todas com `@Perfis('PROFESSOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/` | `ConteudoTurmaController.listar` | 200, `{ itens, total, pagina }` |
| `GET` | `/opcoes` | `ConteudoTurmaController.listarOpcoes` | 200, `{ turmas, conteudos }` |
| `GET` | `/:id` | `ConteudoTurmaController.buscar` | 200 |
| `POST` | `/` | `ConteudoTurmaController.cadastrar` | 201 |
| `PUT` | `/:id` | `ConteudoTurmaController.alterar` | 200 |
| `DELETE` | `/:id` | `ConteudoTurmaController.excluir` | 204 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem no corpo.

## Comportamento

### Cadastro e alteração

1. O professor preenche Turma, Conteúdo, Data de início, Término previsto (opcional) e Descrição, e salva.
2. A API valida o formato e as regras de turma, conteúdo e datas.
3. A tela mostra "Cadastro realizado com sucesso" ou "Alteração realizada com sucesso" (RG10).

### Exclusão

1. Ao clicar em Excluir, a tela pede a confirmação "Deseja realmente excluir este conteúdo? As atividades associadas e ainda não realizadas continuarão disponíveis para as crianças, sem associação a conteúdo.", com os botões Sim e Não.
2. Com Sim, a API exclui ou responde 409 com "Este conteúdo já possui atividades realizadas e não pode ser excluído. Você pode alterar a data de término".
3. Excluído, a tela mostra "Conteúdo excluído com sucesso".

### Tela (`/conteudos-turma`)

Protótipo "Tela 1 – Conteúdos da turma: cadastro e consulta" do RF10.

- Bloco Novo conteúdo: Turma (turmas ativas do professor), Conteúdo, Data de início, Término previsto (com a dica "Vazio = 1 semana") e Descrição. Na alteração, o bloco recebe os dados do conteúdo escolhido.
- Botões Cancelar e Salvar. Cancelar com dados alterados pede confirmação (RG12).
- Pesquisa: Turma (Todas por padrão), Conteúdo (Todos) e Situação (Todas).
- Tabela: Conteúdo, Descrição, Período (DD/MM a DD/MM), Situação (Previsto, Em andamento ou Encerrado) e Ações (Editar e Excluir).
- 20 registros por página e "Nenhum registro encontrado" na lista vazia (RG09).
- O item "Conteúdos da turma" entra no menu do perfil Professor.

## Limites aceitos

- Uma atividade realizada ao mesmo tempo em que o conteúdo é excluído pode passar pela verificação: a exclusão ocorre, e a realização fica com o vínculo sem conteúdo, como qualquer vínculo de um conteúdo excluído.

## Testes

### `ConteudoTurmaService` (Jest, com repositório falso)

- [x] O cadastro sem término grava o início mais 6 dias.
- [x] O cadastro lança `DataTerminoAnteriorAoInicio` com término antes do início e aceita término igual ao início.
- [x] O cadastro lança `DataInicioForaDoAnoLetivo` com início fora do ano letivo da turma.
- [x] O cadastro lança `TurmaDoConteudoInvalida` para turma de outro professor ou desativada, e `ConteudoInvalido` para conteúdo desativado.
- [x] A exclusão lança `ConteudoComAtividadesRealizadas` quando há realização e exclui quando não há.
- [x] A situação é Previsto, Em andamento ou Encerrado conforme a data de hoje, inclusive nos dias de início e de término.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Professor recebe 403 em todas as rotas.
- [x] O professor não vê, não altera e não exclui conteúdo de turma de outro professor (404).
- [x] `POST` cria o conteúdo, e `GET` o lista com a situação calculada.
- [x] `POST` com início fora do ano letivo responde 400 com a mensagem do documento.
- [x] `GET` filtra por turma, conteúdo e situação.
- [x] `DELETE` de conteúdo sem realização responde 204 e deixa os vínculos associados com `conteudo_turma_id` nulo.
- [x] `DELETE` de conteúdo com atividade realizada responde 409 com a mensagem do documento.

### Tela (Playwright)

- [x] O professor cadastra um conteúdo sem término e o vê na lista com o período de uma semana.
- [x] Excluir pede a confirmação e mostra "Conteúdo excluído com sucesso".
- [x] O item "Conteúdos da turma" aparece no menu do professor e não aparece para outros perfis.
