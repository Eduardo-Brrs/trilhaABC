# Spec 0006: Cadastro de responsável

- **Status:** Implementado
- **Requisitos:** RF-04, RNF-02, RNF-04 e RNF-05 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0007](../adr/0007-autenticacao-jwt.md), [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0004](0004-profissionais.md)

Esta spec implementa o cadastro, a consulta, a alteração, a desativação e a reativação de responsáveis pelo gestor. Ela usa as tabelas `usuario`, `responsavel`, `crianca` e `crianca_responsavel` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF03 do documento de requisitos, dentro do escopo do PRD: sem convite por e-mail (o gestor define a senha provisória), sem exclusão definitiva, sem o consentimento (RF20 do documento), sem a consulta separada (RF04 do documento), que fica na própria tela de cadastro, e sem o histórico de alterações (RG14 e RF24 do documento). O vínculo com as crianças é feito no cadastro da criança ([Spec 0007](0007-criancas.md)).

## Regras de desativação (`usuarios/regras-de-desativacao/`)

A regra para desativar um responsável varia pelo motivo. É uma classe abstrata com uma subclasse por comportamento, e o service escolhe a classe pelo motivo e chama o mesmo método, sem `if` ou `switch` no motivo ([ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)).

`RegraDeDesativacao` (classe abstrata):

| Membro | Descrição |
|---|---|
| `motivos: MotivoDesativacaoResponsavel[]` | Motivos a que a regra se aplica |
| `verificar(contexto): Promise<Crianca[]>` | Lança uma exceção de domínio se o responsável não pode ser desativado. Devolve as crianças que serão desativadas junto (lista vazia quando nenhuma) |

O `contexto` traz o responsável, as crianças ativas vinculadas a ele que não têm outro responsável ativo e a confirmação enviada pela tela.

| Subclasse | Motivos | Regra |
|---|---|---|
| `DesativacaoPadrao` | Solicitação do responsável, Saída da escola e Outro | Se alguma criança ficaria sem responsável ativo, lança `UltimoResponsavelDaCrianca` (RF-04.5). Devolve lista vazia |
| `DesativacaoPorAlteracaoDeGuarda` | Alteração de guarda | Se alguma criança ficaria sem responsável ativo e a tela ainda não confirmou, lança `ConfirmacaoDeAlteracaoDeGuarda` com a lista. Com a confirmação, devolve essas crianças, que são desativadas com o motivo "Sem responsável ativo" (RF-04.6) |

As duas subclasses são registradas como provedoras e entregues ao service como uma lista de `RegraDeDesativacao`. O service escolhe a regra cujo `motivos` contém o motivo informado.

## Exceções de domínio (`usuarios/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)). `EmailJaCadastrado` é a mesma da [Spec 0004](0004-profissionais.md).

| Exceção | Mensagem (documento de requisitos) | Resposta HTTP |
|---|---|---|
| `ResponsavelNaoEncontrado` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `CpfDeResponsavelJaCadastrado` | "CPF já cadastrado nesta escola" | 409 |
| `UltimoResponsavelDaCrianca` | "A criança precisa ter ao menos um responsável ativo. Cadastre outro responsável antes de desativar ou informe o motivo Alteração de guarda" | 409 |
| `ConfirmacaoDeAlteracaoDeGuarda` | "A(s) criança(s) [nomes] ficará(ão) sem responsável ativo e será(ão) desativada(s) até que um novo responsável seja vinculado. Deseja continuar?", com a lista `{ id, nome }` das crianças | 409 |

## `ResponsavelRepositorio` (`usuarios/`)

Contrato em classe abstrata, com a implementação `TypeOrmResponsavelRepositorio`. Os métodos que gravam em mais de uma tabela usam uma transação.

| Método | O que consulta ou grava |
|---|---|
| `listar(escolaId, filtros, pagina)` | Responsáveis da escola, com nome, CPF, parentesco, e-mail, nomes das crianças vinculadas, status e `deve_trocar_senha`, 20 por página, em ordem alfabética. Nome e e-mail pesquisados por trecho sem diferenciar maiúsculas e acentos (`f_unaccent`), CPF com ou sem máscara, filtro de status |
| `buscarPorId(escolaId, id)` | Responsável da escola, com os dados do usuário, ou `null` se não existe ou é de outra escola |
| `cpfEmUso(escolaId, cpf, excetoId?)` | Diz se outro responsável da escola tem o CPF |
| `criancasSoComEsteResponsavel(responsavelId)` | `{ id, nome }` das crianças ativas vinculadas a ele que não têm outro responsável ativo |
| `listarOpcoes(escolaId)` | `{ id, nome }` dos responsáveis ativos, para o cadastro de criança ([Spec 0007](0007-criancas.md)) |
| `cadastrar(dados)` | Grava `usuario` e `responsavel` numa transação |
| `alterar(dados, criancasADesativar)` | Grava os dados, o status, o motivo, a nova senha (se houver) e a desativação das crianças com o motivo "Sem responsável ativo", numa única transação |

## `ResponsavelService` (`usuarios/`)

Herda de `CadastroDeUsuarioService` ([Spec 0004](0004-profissionais.md)) e recebe também `ResponsavelRepositorio` e a lista de `RegraDeDesativacao` por injeção de dependência. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas na escola dele.

| Método | Regra |
|---|---|
| `listar(usuario, filtros, pagina)` | Lista da escola, com o CPF parcialmente oculto e o acesso calculado (Ativo, Primeiro acesso pendente ou Desativado) |
| `buscar(usuario, id)` | Dados completos para a alteração. Lança `ResponsavelNaoEncontrado` se não existe ou é de outra escola |
| `listarOpcoes(usuario)` | Opções para o campo Responsável(is) do cadastro de criança |
| `cadastrar(usuario, dados)` | Lança `CpfDeResponsavelJaCadastrado` ou `EmailJaCadastrado` se em uso. Grava o hash da senha provisória, com `deve_trocar_senha = true` e status Ativo (RF-04.1 e RF-04.2) |
| `alterar(usuario, id, dados)` | Fluxo descrito em Comportamento (RF-04.4 a RF-04.6) |

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `CadastrarResponsavelDto` | `nome` | Obrigatório, `@NomePessoa()` |
| | `cpf` | Obrigatório, `@Cpf()` |
| | `parentesco` | Obrigatório, `PAI`, `MAE` ou `TUTOR` |
| | `email` | Obrigatório, formato de e-mail, até 120 caracteres (RG06) |
| | `telefone` | Obrigatório, `@Telefone()` |
| | `senhaProvisoria` | Obrigatória, `@Senha()` |
| `AlterarResponsavelDto` | `nome`, `cpf`, `parentesco`, `email`, `telefone` | Mesmas regras do cadastro |
| | `status` | Obrigatório, `ATIVO` ou `DESATIVADO` |
| | `motivoDesativacao` | Obrigatório quando o status é `DESATIVADO`, entre `SOLICITACAO_DO_RESPONSAVEL`, `ALTERACAO_DE_GUARDA`, `SAIDA_DA_ESCOLA` e `OUTRO`. Ignorado quando o status é `ATIVO` |
| | `confirmarAlteracaoDeGuarda` | Opcional, booleano |
| | `novaSenhaProvisoria` | Opcional, `@Senha()` |
| `FiltroResponsaveisDto` | `nome`, `cpf`, `email` | Opcionais |
| | `status` | Opcional, `ATIVO` (padrão), `DESATIVADO` ou `TODOS` |
| | `pagina` | Opcional, inteiro a partir de 1 (padrão 1) |

## Rotas da API (`/api/responsaveis`)

Todas com `@Perfis('GESTOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/` | `ResponsavelController.listar` | 200, `{ itens, total, pagina }` |
| `GET` | `/opcoes` | `ResponsavelController.listarOpcoes` | 200, lista `{ id, nome }` |
| `GET` | `/:id` | `ResponsavelController.buscar` | 200 |
| `POST` | `/` | `ResponsavelController.cadastrar` | 201 |
| `PUT` | `/:id` | `ResponsavelController.alterar` | 200 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem e, quando houver, a lista de crianças no corpo.

## Comportamento

### Cadastro

1. O gestor preenche Nome, Parentesco, CPF, E-mail, Telefone de contato e a senha provisória, e salva.
2. A API valida o formato e confere CPF e e-mail em uso.
3. O responsável é gravado como Ativo, com a senha provisória e a obrigação de trocá-la no primeiro login ([Spec 0003](0003-autenticacao.md)).
4. A tela mostra "Cadastro realizado com sucesso" (RG10).

### Alteração (`alterar`)

1. Busca o responsável na escola do gestor, ou lança `ResponsavelNaoEncontrado`.
2. Confere CPF e e-mail em uso por outro responsável ou usuário.
3. Se a alteração desativa o responsável, escolhe a `RegraDeDesativacao` pelo motivo e chama `verificar`, que lança a exceção ou devolve as crianças a desativar.
4. Grava tudo numa transação: dados, status, motivo, nova senha provisória (se houver) e a desativação das crianças.
5. Na desativação, revoga as sessões do responsável (RF-01.7).
6. Com nova senha provisória, grava o hash, liga `deve_trocar_senha` e revoga as sessões do responsável.
7. Na reativação, o motivo é apagado. As crianças desativadas por alteração de guarda continuam desativadas: o gestor as reativa no cadastro da criança ([Spec 0007](0007-criancas.md)).
8. A tela mostra "Alteração realizada com sucesso", "Cadastro desativado com sucesso" ou "Cadastro reativado com sucesso" (RG10).

### Confirmação da alteração de guarda

1. Se a API responde 409 com a lista de crianças, a tela mostra a mensagem com os botões Sim e Não.
2. Com Sim, a tela reenvia a alteração com `confirmarAlteracaoDeGuarda: true`. Com Não, nada é gravado.

### Tela (`/responsaveis`)

Protótipo "Tela 1 – Cadastro de responsável" do RF03, com a pesquisa e a lista na mesma tela, como em profissionais.

- Bloco Dados do responsável: Nome, Parentesco, CPF, E-mail e Telefone de contato. Na inclusão, aparece o campo da senha provisória. Na alteração, aparece o campo opcional "Nova senha provisória".
- Bloco Situação: Status e Motivo da desativação, que fica habilitado e obrigatório quando o Status é Desativado. Na inclusão, o Status fica fixo em Ativo.
- Botões Cancelar e Salvar, sem "Ver histórico de alterações" e sem "Excluir", que estão fora do escopo. Cancelar com dados alterados pede confirmação (RG12).
- Mudar o Status para Desativado pede a confirmação "Deseja realmente desativar este cadastro? O histórico será mantido." (RG11).
- Bloco Pesquisa: Nome, CPF, E-mail e Status (Ativos por padrão).
- Tabela: Nome, CPF parcialmente oculto, Parentesco, E-mail, Crianças vinculadas, Acesso (Ativo, Primeiro acesso pendente ou Desativado) e Ações (Editar).
- 20 registros por página e "Nenhum registro encontrado" na lista vazia (RG09).
- Validação de formato na tela com as mensagens da RG01, repetida na API.
- O item "Responsáveis" entra no menu do perfil Gestor.

## Limites aceitos

- Dois responsáveis da mesma criança desativados ao mesmo tempo podem deixar a criança ativa sem responsável ativo, pois a verificação e a gravação não são bloqueadas entre si.
- Duas gravações simultâneas com o mesmo CPF ou e-mail passam pela verificação do service, e a segunda é barrada pela constraint do banco, que a tela mostra como erro inesperado (RG13).

## Testes

### Regras de desativação (Jest)

- [x] `DesativacaoPadrao` lança `UltimoResponsavelDaCrianca` quando alguma criança ficaria sem responsável ativo e devolve lista vazia quando todas têm outro.
- [x] `DesativacaoPorAlteracaoDeGuarda` lança `ConfirmacaoDeAlteracaoDeGuarda` com a lista sem confirmação e devolve as crianças com a confirmação.
- [x] As duas regras herdam de `RegraDeDesativacao`, e cada motivo é atendido por exatamente uma delas.

### `ResponsavelService` (Jest, com repositórios falsos)

- [x] O cadastro grava a senha em hash, Ativo e com `deve_trocar_senha`.
- [x] O cadastro lança `CpfDeResponsavelJaCadastrado` e `EmailJaCadastrado`.
- [x] A desativação escolhe a regra pelo motivo.
- [x] A desativação e a nova senha provisória revogam as sessões do responsável.
- [x] A reativação apaga o motivo e não reativa as crianças.
- [x] `ResponsavelService` herda de `CadastroDeUsuarioService`.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Gestor recebe 403 em todas as rotas.
- [x] O gestor não vê nem altera responsável de outra escola (404).
- [x] `POST` cria o responsável, que consegue entrar com a senha provisória e é obrigado a trocá-la.
- [x] `POST` com CPF repetido na escola ou e-mail repetido no sistema (inclusive de um profissional) responde 409 com a mensagem.
- [x] `POST` com CPF, telefone, nome, parentesco ou senha inválidos responde 400.
- [x] `GET` lista 20 por página, só ativos por padrão, com as crianças vinculadas, e pesquisa nome e e-mail sem diferenciar acentos e o CPF com ou sem máscara.
- [x] `PUT` desativando sem motivo responde 400.
- [x] `PUT` desativando o único responsável ativo de uma criança, com motivo Saída da escola, responde 409 com a mensagem.
- [x] `PUT` com motivo Alteração de guarda responde 409 com a lista de crianças; reenviado com a confirmação, desativa o responsável e as crianças com o motivo "Sem responsável ativo", numa transação.
- [x] Depois de desativado, a sessão aberta do responsável responde 401.
- [x] `GET /opcoes` lista só os responsáveis ativos da escola.

### Tela (Playwright)

- [x] O gestor cadastra um responsável e o vê na lista com "Primeiro acesso pendente".
- [x] Desativar com Alteração de guarda mostra a confirmação com o nome da criança e conclui com Sim.
- [x] O item "Responsáveis" aparece no menu do gestor e não aparece para outros perfis.
