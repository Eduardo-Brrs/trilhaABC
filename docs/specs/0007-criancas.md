# Spec 0007: Cadastro de criança

- **Status:** Implementado
- **Requisitos:** RF-05, RNF-02, RNF-04 e RNF-05 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0005](0005-turmas.md) e [Spec 0006](0006-responsaveis.md)

Esta spec implementa o cadastro, a consulta, a alteração, a desativação e a reativação de crianças pelo gestor, a alteração do nível de alfabetização pelo cuidador/pedagogo e a lista de crianças de cada perfil. Ela usa as tabelas `crianca`, `crianca_responsavel`, `crianca_cuidador`, `turma` e `historico_nivel_crianca` (preenchida pela trigger) da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF05 do documento de requisitos, dentro do escopo do PRD: sem exclusão definitiva, sem troca de turma (RF26 do documento), sem retirar um responsável da criança, sem a consulta separada (RF06 do documento), que fica na própria tela, e sem a consulta do histórico de alterações (RF24 do documento).

## Visibilidade por perfil (`criancas/visibilidade/`)

Cada perfil enxerga um conjunto de crianças (RF-05.8). É uma classe abstrata com uma subclasse por perfil, e o service junta o que cada perfil do usuário enxerga, sem `if` ou `switch` no perfil ([ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)).

`VisibilidadeDeCriancas` (classe abstrata):

| Membro | Descrição |
|---|---|
| `perfil: Perfil` | Perfil a que a regra se aplica |
| `filtro(usuario): FiltroDeVisibilidade` | Descreve as crianças que o perfil enxerga, para o repositório montar a consulta |

`FiltroDeVisibilidade` é um tipo simples, sem TypeORM: `{ tipo: 'ESCOLA' }`, `{ tipo: 'TURMAS_DO_PROFESSOR', profissionalId }`, `{ tipo: 'VINCULADAS_AO_CUIDADOR', profissionalId }` ou `{ tipo: 'DO_RESPONSAVEL', responsavelId }`.

| Subclasse | Crianças visíveis |
|---|---|
| `VisibilidadeGestor` | Todas as da escola |
| `VisibilidadeProfessor` | As das turmas em que ele é o professor responsável |
| `VisibilidadeCuidador` | As vinculadas a ele em `crianca_cuidador` |
| `VisibilidadeResponsavel` | As vinculadas a ele em `crianca_responsavel` |

As quatro subclasses são registradas como provedoras e entregues ao service como uma lista. O service usa as regras dos perfis que o usuário tem, e o repositório junta os filtros com `OR`, sempre dentro da escola do usuário. As próximas specs podem reaproveitar estas classes.

## Exceções de domínio (`criancas/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem | Resposta HTTP |
|---|---|---|
| `CriancaNaoEncontrada` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `IdadeForaDaFaixa` | "Informe uma data de nascimento válida (idade entre 4 e 8 anos)" (documento de requisitos) | 400 |
| `TurmaInvalida` | "Campo preenchido incorretamente" (RG01), no campo Turma | 400 |
| `ResponsavelInvalido` | "Campo preenchido incorretamente" (RG01), no campo Responsável(is) | 400 |
| `CuidadorInvalido` | "Campo preenchido incorretamente" (RG01), no campo Cuidador(es)/pedagogo(s) | 400 |
| `CriancaSemResponsavelAtivo` | "A criança precisa ter ao menos um responsável ativo" (adaptada da mensagem do RF03 do documento) | 409 |
| `CriancaSemCuidadorAtivo` | "A criança precisa ter ao menos um cuidador/pedagogo ativo" (adaptada da mensagem do RF03 do documento) | 409 |

## `CriancaRepositorio` (`criancas/`)

Contrato em classe abstrata, com a implementação `TypeOrmCriancaRepositorio`. Os métodos que gravam em mais de uma tabela usam uma transação.

| Método | O que consulta ou grava |
|---|---|
| `listar(escolaId, filtrosDeVisibilidade, filtros, pagina)` | Crianças visíveis, com nome, turma, série, nível de alfabetização e status, 20 por página, em ordem alfabética. Nome pesquisado por trecho sem diferenciar maiúsculas e acentos (`f_unaccent`), filtro de status |
| `buscarVisivel(escolaId, filtrosDeVisibilidade, id)` | Criança visível, com turma, série, responsáveis e cuidadores, ou `null` |
| `cadastrar(dados, usuarioId)` | Grava a criança e os vínculos com responsáveis e cuidadores numa transação |
| `alterar(id, dados, usuarioId)` | Grava os dados, o nível, o status, o motivo, os novos responsáveis e a lista de cuidadores numa transação |
| `alterarNivel(id, nivel, usuarioId)` | Grava o nível de alfabetização |
| `contarResponsaveisAtivos(id)`, `contarCuidadoresAtivos(id)` | Quantos responsáveis ativos e quantos cuidadores ativos com o perfil Cuidador/pedagogo a criança tem |

Toda gravação que pode mudar o nível executa `SELECT set_config('app.usuario_id', $1, true)` na mesma transação, com o id de quem alterou, para a trigger registrar o histórico (RF-05.7).

Para conferir turma, responsáveis e cuidadores, o service usa os repositórios das specs anteriores (`TurmaRepositorio`, `ResponsavelRepositorio` e `ProfissionalRepositorio`), sem duplicar consultas.

## `CriancaService` (`criancas/`)

Recebe `CriancaRepositorio`, `TurmaRepositorio`, `ResponsavelRepositorio`, `ProfissionalRepositorio` e a lista de `VisibilidadeDeCriancas` por injeção de dependência. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas na escola dele.

| Método | Regra |
|---|---|
| `listar(usuario, filtros, pagina)` | Crianças visíveis para os perfis do usuário (RF-05.8) |
| `buscar(usuario, id)` | Dados completos. Lança `CriancaNaoEncontrada` se a criança não é visível para o usuário |
| `listarOpcoes(usuario)` | Turmas ativas do ano letivo atual (com a série), responsáveis ativos e cuidadores/pedagogos ativos da escola (RF-05.3) |
| `cadastrar(usuario, dados)` | Confere idade, turma, responsáveis e cuidadores e grava a criança como Ativa (RF-05.1 a RF-05.5) |
| `alterar(usuario, id, dados)` | Fluxo descrito em Comportamento (RF-05.9) |
| `alterarNivel(usuario, id, nivel)` | Só para crianças vinculadas ao cuidador/pedagogo, pela `VisibilidadeCuidador`. Caso contrário, lança `CriancaNaoEncontrada` (RF-05.6) |

- **Idade (RF-05.2):** a data de nascimento não pode ser futura, e a idade na data de hoje (horário de Brasília) deve estar entre 4 e 8 anos. Caso contrário, lança `IdadeForaDaFaixa`. Na alteração, a regra só é conferida se a data de nascimento mudar.
- **Turma (RF-05.3):** turma ativa da escola, do ano letivo atual. Caso contrário, lança `TurmaInvalida`. A turma não muda depois do cadastro.
- **Responsáveis (RF-05.1 e RF-05.3):** responsáveis ativos da escola. Caso contrário, lança `ResponsavelInvalido`.
- **Cuidadores (RF-05.1 e RF-05.3):** profissionais ativos da escola com o perfil Cuidador/pedagogo. Caso contrário, lança `CuidadorInvalido`.

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `CadastrarCriancaDto` | `nome` | Obrigatório, `@NomePessoa()` |
| | `dataNascimento` | Obrigatória, data válida no formato AAAA-MM-DD (a tela usa DD/MM/AAAA, RG07) |
| | `turmaId` | Obrigatório, inteiro |
| | `nivelAlfabetizacao` | Obrigatório, `PRE_SILABICO`, `SILABICO`, `SILABICO_ALFABETICO` ou `ALFABETICO` |
| | `responsaveis` | Lista de ids com pelo menos um, sem repetição |
| | `cuidadores` | Lista de ids com pelo menos um, sem repetição |
| `AlterarCriancaDto` | `nome`, `dataNascimento`, `nivelAlfabetizacao` | Mesmas regras do cadastro |
| | `novosResponsaveis` | Opcional, lista de ids a acrescentar, sem repetição |
| | `cuidadores` | Lista completa, com pelo menos um, sem repetição |
| | `status` | Obrigatório, `ATIVO` ou `DESATIVADO` |
| | `motivoDesativacao` | Obrigatório quando o status é `DESATIVADO`, entre `SAIDA_DA_ESCOLA`, `TRANSFERENCIA`, `SEM_RESPONSAVEL_ATIVO` e `OUTRO`. Ignorado quando o status é `ATIVO` |
| `AlterarNivelDto` | `nivelAlfabetizacao` | Obrigatório, um dos quatro níveis |
| `FiltroCriancasDto` | `nome` | Opcional |
| | `status` | Opcional, `ATIVO` (padrão), `DESATIVADO` ou `TODOS` |
| | `pagina` | Opcional, inteiro a partir de 1 (padrão 1) |

## Rotas da API (`/api/criancas`)

| Método | Rota | Controller | Perfis |
|---|---|---|---|
| `GET` | `/` | `CriancaController.listar` | Gestor, Professor, Cuidador/pedagogo e Responsável |
| `GET` | `/opcoes` | `CriancaController.listarOpcoes` | Gestor |
| `GET` | `/:id` | `CriancaController.buscar` | Gestor, Professor, Cuidador/pedagogo e Responsável |
| `POST` | `/` | `CriancaController.cadastrar` | Gestor |
| `PUT` | `/:id` | `CriancaController.alterar` | Gestor |
| `PATCH` | `/:id/nivel` | `CriancaController.alterarNivel` | Cuidador/pedagogo |

`GET /` responde `{ itens, total, pagina }`, `POST` responde 201, e as demais, 200. O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem no corpo.

## Comportamento

### Cadastro

1. O gestor preenche Nome, Data de nascimento, Turma, Nível de alfabetização, Responsável(is) e Cuidador(es)/pedagogo(s), e salva. A Série aparece a partir da turma escolhida, sem edição (RF-05.4).
2. A API valida o formato, a idade, a turma, os responsáveis e os cuidadores.
3. A criança é gravada como Ativa, com os vínculos, e a tela mostra "Cadastro realizado com sucesso" (RG10).

### Alteração pelo gestor (`alterar`)

1. Busca a criança na escola, ou lança `CriancaNaoEncontrada`.
2. Se a data de nascimento mudou, confere a idade.
3. Confere os novos responsáveis e os cuidadores acrescentados à lista (os que ainda não estavam vinculados). Os responsáveis já vinculados continuam: não há como retirá-los. Um cuidador já vinculado que foi desativado pode continuar na lista, mas não conta como cuidador ativo no passo seguinte.
4. Se a criança está ativa e continua ativa, ou se está sendo reativada, exige pelo menos um responsável ativo e um cuidador ativo, contando os novos responsáveis e a nova lista de cuidadores. Caso contrário, lança `CriancaSemResponsavelAtivo` ou `CriancaSemCuidadorAtivo`.
5. Grava tudo numa transação. Se o nível mudou, a trigger registra o histórico com o gestor como autor.
6. Na reativação, o motivo é apagado.
7. A tela mostra "Alteração realizada com sucesso", "Cadastro desativado com sucesso" ou "Cadastro reativado com sucesso" (RG10).

Acrescentar um responsável a uma criança desativada não a reativa: o gestor muda o Status para Ativo.

### Alteração do nível pelo cuidador/pedagogo (`alterarNivel`)

1. O cuidador/pedagogo abre uma criança vinculada a ele e escolhe o novo nível.
2. A API grava o nível, e a trigger registra o histórico com o cuidador como autor (RF-05.6 e RF-05.7).
3. A tela mostra "Alteração realizada com sucesso" (RG10).

### Tela (`/criancas`)

Protótipo "Tela 1 – Cadastro de criança" do RF05, com a pesquisa e a lista na mesma tela.

- **Gestor:** blocos Dados da criança (Nome, Data de nascimento, Turma, Série e Nível de alfabetização), Vínculos (Responsável(is) e Cuidador(es)/pedagogo(s), com seleção múltipla) e Situação (Status e Motivo da desativação, obrigatório quando Desativado). Na inclusão, o Status fica fixo em Ativo. Na alteração, a Turma aparece sem edição, e os responsáveis já vinculados não podem ser retirados.
- Botões Cancelar e Salvar, sem "Ver histórico de alterações" e sem "Excluir", que estão fora do escopo. Cancelar com dados alterados pede confirmação (RG12), e desativar pede a confirmação da RG11.
- **Cuidador/pedagogo:** vê a lista das crianças vinculadas a ele e, ao abrir uma, altera apenas o Nível de alfabetização.
- **Professor e responsável:** veem apenas a lista das suas crianças, sem edição.
- Pesquisa: Nome e Status (Ativas por padrão).
- Tabela: Nome, Turma, Série, Nível de alfabetização, Status e Ações (Editar para o gestor, Alterar nível para o cuidador/pedagogo).
- 20 registros por página e "Nenhum registro encontrado" na lista vazia (RG09).
- Validação de formato na tela com as mensagens da RG01, repetida na API.
- O item "Crianças" entra no menu dos quatro perfis.

## Limites aceitos

- Um responsável desativado ao mesmo tempo em que a criança é alterada pode deixar a criança ativa sem responsável ativo, pois a verificação e a gravação não são bloqueadas entre si.
- A idade é conferida apenas no cadastro e quando a data de nascimento muda: uma criança cadastrada com 8 anos continua no sistema depois de fazer 9.

## Testes

### Visibilidade (Jest)

- [x] Cada subclasse de `VisibilidadeDeCriancas` devolve o filtro do seu perfil.
- [x] As quatro herdam de `VisibilidadeDeCriancas`.

### `CriancaService` (Jest, com repositórios falsos)

- [x] O cadastro lança `IdadeForaDaFaixa` para 3 anos, 9 anos e data futura e aceita 4 e 8 anos.
- [x] O cadastro lança `TurmaInvalida` para turma desativada, de outro ano letivo ou de outra escola.
- [x] O cadastro lança `ResponsavelInvalido` e `CuidadorInvalido` para inativos, de outra escola ou, no caso do cuidador, sem o perfil.
- [x] A reativação sem responsável ativo lança `CriancaSemResponsavelAtivo`, e sem cuidador ativo, `CriancaSemCuidadorAtivo`.
- [x] A reativação com um novo responsável ativo no mesmo pedido é aceita.
- [x] Um usuário com dois perfis (ex.: professor e cuidador) vê a soma das crianças dos dois.
- [x] `alterarNivel` lança `CriancaNaoEncontrada` para criança não vinculada ao cuidador.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401 em todas as rotas, e só o gestor cadastra e altera (403 para os demais).
- [x] `GET /` devolve ao gestor todas as crianças da escola, ao professor só as das suas turmas, ao cuidador só as vinculadas e ao responsável só as suas.
- [x] `GET /:id` de uma criança não visível responde 404, inclusive de outra escola.
- [x] `POST` cria a criança com os vínculos, e `GET /:id` mostra a série da turma.
- [x] `POST` com idade fora da faixa responde 400 com a mensagem do documento.
- [x] `POST` sem responsável ou sem cuidador responde 400.
- [x] `PUT` mudando o nível grava uma linha no histórico com o gestor como autor.
- [x] `PATCH /:id/nivel` pelo cuidador vinculado grava o nível e o histórico com ele como autor; por outro cuidador responde 404.
- [x] `PUT` desativando sem motivo responde 400, e com motivo desativa.
- [x] `PUT` reativando uma criança sem responsável ativo responde 409; com um novo responsável no mesmo pedido, reativa.
- [x] `GET /opcoes` traz só turmas ativas do ano atual, responsáveis ativos e cuidadores ativos da escola.

### Tela (Playwright)

- [x] O gestor cadastra uma criança escolhendo turma, responsável e cuidador, e a série aparece a partir da turma.
- [x] O cuidador altera o nível de uma criança vinculada a ele.
- [x] O responsável vê só as suas crianças, sem edição.
