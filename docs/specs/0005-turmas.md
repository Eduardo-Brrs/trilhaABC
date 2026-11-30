# Spec 0005: Cadastro de turma

- **Status:** Implementado
- **Requisitos:** RF-03, RNF-02, RNF-04 e RNF-05 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0004](0004-profissionais.md)

Esta spec implementa o cadastro, a consulta, a alteração, a desativação e a reativação de turmas pelo gestor. Ela usa as tabelas `turma`, `profissional`, `profissional_perfil`, `usuario` e `crianca` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF17 do documento de requisitos, dentro do escopo do PRD: sem a movimentação de crianças entre turmas e a virada do ano letivo (RF26 do documento) e sem o registro de auditoria (RG14 do documento).

## Exceções de domínio (`turmas/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem (documento de requisitos) | Resposta HTTP |
|---|---|---|
| `TurmaNaoEncontrada` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `TurmaJaCadastrada` | "Já existe uma turma com esse nome neste ano letivo" | 409 |
| `AnoLetivoInvalido` | "Campo preenchido incorretamente" (RG01), no campo Ano letivo | 400 |
| `ProfessorInvalido` | "Campo preenchido incorretamente" (RG01), no campo Professor responsável | 400 |
| `TurmaComCriancasAtivas` | "Esta turma possui crianças ativas. Mova as crianças para outra turma antes de desativá-la" | 409 |

## `TurmaRepositorio` (`turmas/`)

Contrato em classe abstrata, com a implementação `TypeOrmTurmaRepositorio`.

| Método | O que consulta ou grava |
|---|---|
| `listar(escolaId, filtros, pagina)` | Turmas da escola, com nome, série, ano letivo, nome do professor, número de crianças ativas e status, 20 por página, em ordem alfabética do nome. Nome e professor pesquisados por trecho sem diferenciar maiúsculas e acentos (`f_unaccent`), filtros de série, ano letivo e status |
| `buscarPorId(escolaId, id)` | Turma da escola, ou `null` se não existe ou é de outra escola |
| `nomeEmUso(escolaId, nome, anoLetivo, excetoId?)` | Diz se outra turma da escola tem o mesmo nome no mesmo ano letivo |
| `contarCriancasAtivas(turmaId)` | Quantas crianças ativas estão na turma |
| `listarOpcoes(escolaId, anoLetivo)` | `{ id, nome, serie }` das turmas ativas do ano letivo, para o cadastro de criança ([Spec 0007](0007-criancas.md)) |
| `cadastrar(dados)` | Grava a turma |
| `alterar(id, dados)` | Grava os dados e o status |

Para conferir o professor, o service usa o `ProfissionalRepositorio` da [Spec 0004](0004-profissionais.md) (`buscarPorId`), sem duplicar a consulta.

## `TurmaService` (`turmas/`)

Recebe `TurmaRepositorio` e `ProfissionalRepositorio` por injeção de dependência. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas na escola dele.

| Método | Regra |
|---|---|
| `listar(usuario, filtros, pagina)` | Lista da escola |
| `buscar(usuario, id)` | Dados para a alteração. Lança `TurmaNaoEncontrada` se não existe ou é de outra escola |
| `cadastrar(usuario, dados)` | Confere o ano letivo, o professor e o nome em uso, e grava a turma como Ativa (RF-03.1 a RF-03.4) |
| `alterar(usuario, id, dados)` | Fluxo descrito em Comportamento (RF-03.2 a RF-03.4 e RF-03.6) |

- **Ano letivo (RF-03.3):** entre o ano anterior e o seguinte ao ano atual no horário de Brasília. Fora disso, lança `AnoLetivoInvalido`. Na alteração, a regra só é conferida se o ano letivo mudar, para que uma turma de um ano já encerrado continue podendo ser desativada ou corrigida.
- **Professor (RF-03.4):** profissional da mesma escola, ativo e com o perfil Professor. Caso contrário, lança `ProfessorInvalido`.
- **Nome (RF-03.2):** se outra turma da escola tem o mesmo nome no mesmo ano letivo, lança `TurmaJaCadastrada`. Os espaços nas pontas são descartados antes (RG02).
- **Desativação (RF-03.6):** se a turma tem crianças ativas, lança `TurmaComCriancasAtivas`.

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `CadastrarTurmaDto` | `nome` | Obrigatório, até 60 caracteres |
| | `serie` | Obrigatória, `PRE_ESCOLA_I`, `PRE_ESCOLA_II`, `ANO_1`, `ANO_2` ou `ANO_3` |
| | `anoLetivo` | Obrigatório, inteiro de 4 dígitos |
| | `professorId` | Obrigatório, inteiro |
| `AlterarTurmaDto` | `nome`, `serie`, `anoLetivo`, `professorId` | Mesmas regras do cadastro |
| | `status` | Obrigatório, `ATIVA` ou `DESATIVADA` |
| `FiltroTurmasDto` | `nome`, `professor` | Opcionais (texto) |
| | `serie` | Opcional, uma das cinco séries |
| | `anoLetivo` | Opcional, inteiro |
| | `status` | Opcional, `ATIVA` (padrão), `DESATIVADA` ou `TODAS` |
| | `pagina` | Opcional, inteiro a partir de 1 (padrão 1) |

## Rotas da API (`/api/turmas`)

Todas com `@Perfis('GESTOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/` | `TurmaController.listar` | 200, `{ itens, total, pagina }` |
| `GET` | `/:id` | `TurmaController.buscar` | 200 |
| `POST` | `/` | `TurmaController.cadastrar` | 201 |
| `PUT` | `/:id` | `TurmaController.alterar` | 200 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem no corpo.

## Comportamento

### Cadastro

1. O gestor preenche Nome da turma, Série, Ano letivo e Professor responsável, e salva.
2. A API valida o formato, o ano letivo, o professor e o nome em uso.
3. A turma é gravada como Ativa, e a tela mostra "Cadastro realizado com sucesso" (RG10).

### Alteração (`alterar`)

1. Busca a turma na escola do gestor, ou lança `TurmaNaoEncontrada`.
2. Se o ano letivo mudou, confere a regra do ano letivo.
3. Confere o professor e o nome em uso.
4. Se a alteração desativa a turma, confere as crianças ativas.
5. Grava, e a tela mostra "Alteração realizada com sucesso", "Cadastro desativado com sucesso" ou "Cadastro reativado com sucesso" (RG10).

### Tela (`/turmas`)

Protótipo "Tela 1 – Cadastro e consulta de turmas" do RF17.

- Bloco Cadastro: Nome da turma, Série, Ano letivo, Status e Professor responsável. As opções de professor vêm de `/api/profissionais/opcoes?perfil=PROFESSOR` ([Spec 0004](0004-profissionais.md)). Na inclusão, o Status fica fixo em Ativa.
- Botões Cancelar e Salvar. Cancelar com dados alterados pede confirmação (RG12).
- Mudar o Status para Desativada pede a confirmação "Deseja realmente desativar este cadastro? O histórico será mantido." (RG11).
- Bloco Pesquisa: Nome, Série (Todas por padrão), Ano letivo (o ano atual por padrão), Professor e Status (Ativas por padrão).
- Tabela: Turma, Série, Ano letivo, Professor, Crianças (número de crianças ativas), Status e Ações (Editar).
- 20 registros por página e "Nenhum registro encontrado" na lista vazia (RG09).
- Validação de formato na tela com as mensagens da RG01, repetida na API.
- O item "Turmas" entra no menu do perfil Gestor.

## Limites aceitos

- Uma criança cadastrada na turma enquanto ela é desativada pode deixar uma turma desativada com criança ativa, pois a contagem e a gravação não são bloqueadas entre si.
- Duas turmas com o mesmo nome e ano gravadas ao mesmo tempo passam pela verificação do service, e a segunda é barrada pela constraint do banco, que a tela mostra como erro inesperado (RG13).

## Testes

### `TurmaService` (Jest, com repositórios falsos)

- [x] O cadastro grava a turma como Ativa.
- [x] O cadastro lança `AnoLetivoInvalido` para dois anos antes e dois anos depois do atual e aceita o anterior, o atual e o seguinte.
- [x] O cadastro lança `ProfessorInvalido` para professor desativado, sem o perfil Professor ou de outra escola.
- [x] O cadastro lança `TurmaJaCadastrada` para o mesmo nome no mesmo ano letivo e aceita o mesmo nome em outro ano.
- [x] A alteração de uma turma de ano encerrado, sem mudar o ano letivo, não confere a regra do ano.
- [x] A desativação de turma com crianças ativas lança `TurmaComCriancasAtivas`, e a de turma sem crianças ativas é gravada.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Gestor recebe 403 em todas as rotas.
- [x] O gestor não vê nem altera turma de outra escola (404).
- [x] `POST` cria a turma, e `GET` a lista com o nome do professor e 0 crianças.
- [x] `POST` com nome repetido no mesmo ano responde 409 com a mensagem.
- [x] `POST` com ano letivo fora do intervalo, série inválida ou campo vazio responde 400.
- [x] `GET` lista 20 por página, só ativas por padrão, pesquisa nome e professor sem diferenciar acentos e filtra por série e ano letivo.
- [x] `PUT` desativando turma com criança ativa responde 409 com a mensagem.
- [x] `PUT` reativa uma turma desativada.

### Tela (Playwright)

- [x] O gestor cadastra uma turma escolhendo o professor e a vê na lista.
- [x] O filtro de ano letivo vem com o ano atual.
- [x] O item "Turmas" aparece no menu do gestor e não aparece para outros perfis.
