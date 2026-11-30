# Spec 0004: Cadastro de profissional da escola

- **Status:** Implementado
- **Requisitos:** RF-02, RNF-02, RNF-04 e RNF-05 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0007](../adr/0007-autenticacao-jwt.md), [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0003](0003-autenticacao.md)

Esta spec implementa o cadastro, a consulta, a alteração, a desativação e a reativação de profissionais pelo gestor, com os perfis Gestor, Professor e Cuidador/pedagogo. Ela usa as tabelas `usuario`, `profissional`, `profissional_perfil`, `turma`, `crianca` e `crianca_cuidador` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF16 do documento de requisitos, dentro do escopo do PRD: sem convite por e-mail (o gestor define a senha provisória) e sem o registro de auditoria (RG14 do documento de requisitos).

## Validadores compartilhados (`backend/src/compartilhado/validacao/`)

Cada regra geral do documento de requisitos é uma classe que implementa a interface `ValidatorConstraintInterface` do class-validator, usada nos DTOs por um decorator. As specs de responsável e de criança reaproveitam estas classes.

| Classe | Decorator | Regra (documento de requisitos) |
|---|---|---|
| `ValidadorNomePessoa` | `@NomePessoa()` | RG03: de 3 a 120 caracteres, apenas letras (inclusive acentuadas), espaços, apóstrofo e hífen, com pelo menos nome e sobrenome |
| `ValidadorCpf` | `@Cpf()` | RG04: 11 dígitos, com ou sem a máscara XXX.XXX.XXX-XX, dígitos verificadores válidos e não todos iguais |
| `ValidadorTelefone` | `@Telefone()` | RG05: (XX) XXXX-XXXX ou (XX) 9XXXX-XXXX, com DDD da lista da Anatel |

- A senha provisória usa o `ValidadorSenha` (`@Senha()`), criado na [Spec 0003](0003-autenticacao.md).
- O CPF é gravado sem máscara. Os espaços nas pontas são descartados e o e-mail é convertido para minúsculas antes da validação (RG02).

## `CadastroDeUsuarioService` (`usuarios/cadastro-de-usuario.service.ts`)

Classe base abstrata com o que o cadastro de profissional e o de responsável ([Spec 0006](0006-responsaveis.md)) têm em comum. Ela recebe `UsuarioRepositorio`, `SessaoRepositorio` e `HashDeSenha` por injeção de dependência, e as subclasses acrescentam apenas o que é de cada cadastro.

| Método protegido | O que faz |
|---|---|
| `garantirEmailLivre(email, excetoUsuarioId?)` | Lança `EmailJaCadastrado` se outro usuário do sistema tem o e-mail (RG06) |
| `gerarHashDaSenha(senha)` | Hash da senha provisória, pelo `HashDeSenha` |
| `encerrarSessoes(usuarioId)` | Revoga todas as sessões do usuário (RF-01.7) |
| `calcularAcesso(status, deveTrocarSenha)` | `DESATIVADO`, `PRIMEIRO_ACESSO_PENDENTE` (ativo com `deve_trocar_senha`) ou `ATIVO` |
| `ocultarCpf(cpf)` | CPF parcialmente oculto, no formato `***.222.333-**` |

`ProfissionalService` herda desta classe. A exceção `EmailJaCadastrado` fica em `usuarios/excecoes/`, compartilhada pelos dois cadastros.

## Regras por perfil (`usuarios/regras-de-perfil/`)

Cada perfil tem a sua regra para ser retirado de um profissional. Desativar o profissional equivale a retirar todos os perfis dele. A regra é uma classe abstrata com uma subclasse por perfil, e o service chama o mesmo método em todas, sem `if` ou `switch` no perfil ([docs/arquitetura.md](../arquitetura.md)).

`RegraDePerfil` (classe abstrata):

| Membro | Descrição |
|---|---|
| `perfil: Perfil` | Perfil a que a regra se aplica |
| `verificarRetirada(contexto): Promise<void>` | Lança uma exceção de domínio se o perfil não pode ser retirado do profissional com as substituições informadas |
| `aplicarRetirada(contexto): Promise<Substituicoes>` | Devolve as substituições que a retirada exige gravar (turmas ou vínculos de crianças). O service as junta e as entrega ao `ProfissionalRepositorio.alterar`, que grava tudo numa única transação |

O `contexto` traz o profissional, a escola e as substituições enviadas pela tela.

| Subclasse | Regra |
|---|---|
| `RegraGestor` | Lança `UltimoGestorAtivo` se nenhum outro profissional ativo da escola tiver o perfil Gestor (RF-02.6). Não grava nada |
| `RegraProfessor` | Busca as turmas ativas em que o profissional é o professor responsável. Se faltar a substituição de alguma, lança `ProfessorComTurmasAtivas` com a lista das turmas. Na aplicação, troca o professor de cada turma (RF-02.7) |
| `RegraCuidador` | Busca as crianças ativas vinculadas ao profissional que não têm outro cuidador/pedagogo ativo. Se faltar a substituição de alguma, lança `CriancasSemCuidador` com a lista das crianças. Na aplicação, troca o vínculo em `crianca_cuidador` (RF-02.8) |

Os substitutos precisam ser profissionais ativos da mesma escola, com o perfil correspondente, e diferentes do profissional alterado. Caso contrário, a regra lança `SubstitutoInvalido`.

As três subclasses são registradas como provedoras e entregues ao service como uma lista de `RegraDePerfil`.

## Exceções de domínio (`usuarios/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem (documento de requisitos) | Resposta HTTP |
|---|---|---|
| `ProfissionalNaoEncontrado` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `CpfJaCadastrado` | "CPF já cadastrado nesta escola" | 409 |
| `EmailJaCadastrado` | "E-mail já cadastrado" | 409 |
| `UltimoGestorAtivo` | "A escola precisa ter ao menos um gestor ativo" | 409 |
| `ProfessorComTurmasAtivas` | "Este profissional é professor responsável pelas turmas [nomes]. Selecione o novo professor de cada turma para continuar", com a lista `{ id, nome }` das turmas | 409 |
| `CriancasSemCuidador` | "As crianças [nomes] ficarão sem cuidador/pedagogo. Selecione o novo cuidador/pedagogo de cada uma para continuar", com a lista `{ id, nome }` das crianças | 409 |
| `SubstitutoInvalido` | "Campo preenchido incorretamente" (RG01) | 400 |
| `AlteracaoDoProprioCadastro` | "Você não pode desativar o próprio cadastro nem retirar de si o perfil Gestor" | 403 |

## `ProfissionalRepositorio` (`usuarios/`)

Contrato em classe abstrata, com a implementação `TypeOrmProfissionalRepositorio`. Os métodos que gravam em mais de uma tabela usam uma transação.

| Método | O que consulta ou grava |
|---|---|
| `listar(escolaId, filtros, pagina)` | Profissionais da escola, com nome, CPF, e-mail, perfis, status e `deve_trocar_senha`, 20 por página, em ordem alfabética. Nome pesquisado por trecho sem diferenciar maiúsculas e acentos (`f_unaccent`), CPF com ou sem máscara, filtro de perfil e de status |
| `buscarPorId(escolaId, id)` | Profissional da escola, com os dados do usuário e os perfis, ou `null` se não existe ou é de outra escola |
| `cpfEmUso(escolaId, cpf, excetoId?)` | Diz se outro profissional da escola tem o CPF |
| `listarOpcoes(escolaId, perfil)` | `{ id, nome }` dos profissionais ativos com o perfil, para os campos de escolha |
| `contarGestoresAtivos(escolaId, excetoId)` | Quantos outros profissionais ativos da escola têm o perfil Gestor |
| `turmasAtivasDoProfessor(profissionalId)` | `{ id, nome }` das turmas ativas do professor |
| `criancasSoComEsteCuidador(profissionalId)` | `{ id, nome }` das crianças ativas sem outro cuidador/pedagogo ativo |
| `cadastrar(dados)` | Grava `usuario`, `profissional` e os perfis numa transação |
| `alterar(dados, substituicoes)` | Grava os dados, os perfis, o status, a nova senha (se houver) e as substituições de turmas e de crianças numa única transação |

## `ProfissionalService` (`usuarios/`)

Herda de `CadastroDeUsuarioService` e recebe também `ProfissionalRepositorio` e a lista de `RegraDePerfil` por injeção de dependência. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas na escola dele.

| Método | Regra |
|---|---|
| `listar(usuario, filtros, pagina)` | Lista da escola, com o CPF parcialmente oculto e o acesso calculado pelos métodos da classe base |
| `buscar(usuario, id)` | Dados completos para a alteração. Lança `ProfissionalNaoEncontrado` se não existe ou é de outra escola |
| `listarOpcoes(usuario, perfil)` | Opções para os campos de professor e de cuidador/pedagogo |
| `cadastrar(usuario, dados)` | Lança `CpfJaCadastrado` ou `EmailJaCadastrado` se em uso. Grava o hash da senha provisória, com `deve_trocar_senha = true` e status Ativo (RF-02.1 a RF-02.3) |
| `alterar(usuario, id, dados)` | Fluxo descrito em Comportamento (RF-02.5 a RF-02.8) |

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `CadastrarProfissionalDto` | `nome` | Obrigatório, `@NomePessoa()` |
| | `cpf` | Obrigatório, `@Cpf()` |
| | `email` | Obrigatório, formato de e-mail, até 120 caracteres (RG06) |
| | `telefone` | Obrigatório, `@Telefone()` |
| | `perfis` | Lista com pelo menos um, sem repetição, entre `GESTOR`, `PROFESSOR` e `CUIDADOR` |
| | `senhaProvisoria` | Obrigatória, `@Senha()` |
| `AlterarProfissionalDto` | `nome`, `cpf`, `email`, `telefone`, `perfis` | Mesmas regras do cadastro |
| | `status` | Obrigatório, `ATIVO` ou `DESATIVADO` |
| | `novaSenhaProvisoria` | Opcional, `@Senha()` |
| | `substituicoes` | Opcional: `turmas` (lista de `{ turmaId, professorId }`) e `criancas` (lista de `{ criancaId, cuidadorId }`) |
| `FiltroProfissionaisDto` | `nome`, `cpf` | Opcionais |
| | `perfil` | Opcional, um dos três perfis |
| | `status` | Opcional, `ATIVO` (padrão), `DESATIVADO` ou `TODOS` |
| | `pagina` | Opcional, inteiro a partir de 1 (padrão 1) |

## Rotas da API (`/api/profissionais`)

Todas com `@Perfis('GESTOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/` | `ProfissionalController.listar` | 200, `{ itens, total, pagina }` |
| `GET` | `/opcoes?perfil=` | `ProfissionalController.listarOpcoes` | 200, lista `{ id, nome }` |
| `GET` | `/:id` | `ProfissionalController.buscar` | 200 |
| `POST` | `/` | `ProfissionalController.cadastrar` | 201 |
| `PUT` | `/:id` | `ProfissionalController.alterar` | 200 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem e, quando houver, a lista de pendências no corpo.

## Comportamento

### Cadastro

1. O gestor preenche Nome, CPF, Telefone, E-mail, Perfil(is) e a senha provisória, e salva.
2. A API valida o formato e confere CPF e e-mail em uso.
3. O profissional é gravado como Ativo, com a senha provisória e a obrigação de trocá-la no primeiro login ([Spec 0003](0003-autenticacao.md)).
4. A tela mostra "Cadastro realizado com sucesso" (RG10) e limpa o formulário.

### Alteração (`alterar`)

1. Busca o profissional na escola do gestor, ou lança `ProfissionalNaoEncontrado`.
2. Se o profissional é o próprio gestor e a alteração o desativa ou retira dele o perfil Gestor, lança `AlteracaoDoProprioCadastro`.
3. Confere CPF e e-mail em uso por outro profissional ou usuário.
4. Calcula os perfis retirados: na desativação, todos os perfis atuais; senão, os que estavam no cadastro e não estão no pedido.
5. Para cada perfil retirado, chama `verificarRetirada` da regra daquele perfil. A primeira exceção interrompe a alteração.
6. Grava tudo numa transação: dados, perfis, status, nova senha provisória (se houver) e as substituições, chamando `aplicarRetirada` de cada regra.
7. Na desativação, revoga as sessões do profissional ([Spec 0003](0003-autenticacao.md), RF-01.7).
8. Com nova senha provisória, grava o hash, liga `deve_trocar_senha` e revoga as sessões do profissional.
9. A tela mostra "Alteração realizada com sucesso", "Cadastro desativado com sucesso" ou "Cadastro reativado com sucesso" (RG10).

Na reativação, nenhuma regra de retirada é chamada.

### Substituição de professor e de cuidador

1. Se a API responde 409 com a lista de turmas ou de crianças, a tela abre uma janela com a mensagem e um campo de escolha para cada item, com as opções de `/opcoes?perfil=PROFESSOR` ou `/opcoes?perfil=CUIDADOR`, sem o profissional alterado.
2. Ao confirmar, a tela reenvia a alteração com as substituições.
3. Se o pedido precisar dos dois tipos de substituição, a API devolve primeiro as turmas e, depois de resolvidas, as crianças.

### Tela (`/profissionais`)

Protótipo "Tela 1 – Cadastro e consulta de profissionais" do RF16.

- Bloco Cadastro: Nome, CPF, Telefone de contato, E-mail, Status e Perfil(is). Na inclusão, o Status fica fixo em Ativo, e aparece o campo da senha provisória. Na alteração, aparece o campo opcional "Nova senha provisória".
- Botões Cancelar e Salvar. Cancelar com dados alterados pede confirmação (RG12).
- Mudar o Status para Desativado pede a confirmação "Deseja realmente desativar este cadastro? O histórico será mantido." (RG11).
- Bloco Pesquisa: Nome, CPF, Perfil (Todos por padrão) e Status (Ativos por padrão).
- Tabela: Nome, CPF parcialmente oculto, E-mail, Perfil(is), Acesso (Ativo, Primeiro acesso pendente ou Desativado) e Ações (Editar). Sem a ação "Reenviar convite", que depende de e-mail.
- 20 registros por página e "Nenhum registro encontrado" na lista vazia (RG09).
- Validação de formato na tela com as mensagens da RG01, repetida na API.
- O item "Profissionais" entra no menu do perfil Gestor.

## Limites aceitos

- Dois gestores alterando ao mesmo tempo os dois últimos gestores ativos podem deixar a escola sem gestor ativo, pois a contagem e a gravação não são bloqueadas entre si.
- Duas gravações simultâneas com o mesmo CPF ou e-mail passam pela verificação do service, e a segunda é barrada pela constraint do banco, que a tela mostra como erro inesperado (RG13).

## Testes

### Validadores (Jest)

- [x] `ValidadorCpf` aceita CPF válido com e sem máscara e recusa dígito verificador errado, todos os dígitos iguais e tamanho errado.
- [x] `ValidadorTelefone` aceita fixo e celular com DDD válido e recusa DDD inexistente (ex.: 20) e formato errado.
- [x] `ValidadorNomePessoa` aceita nome com acento, apóstrofo e hífen e recusa nome sem sobrenome, com números e com menos de 3 caracteres.

### Regras por perfil (Jest, com repositório falso)

- [x] `RegraGestor` lança `UltimoGestorAtivo` quando não há outro gestor ativo e passa quando há.
- [x] `RegraProfessor` lança `ProfessorComTurmasAtivas` com a lista das turmas sem substituição e passa com todas substituídas.
- [x] `RegraCuidador` lança `CriancasSemCuidador` só para as crianças sem outro cuidador ativo.
- [x] As regras lançam `SubstitutoInvalido` para substituto desativado, de outra escola, sem o perfil ou igual ao profissional alterado.
- [x] As três regras herdam de `RegraDePerfil`.

### `ProfissionalService` (Jest, com repositórios falsos)

- [x] O cadastro grava a senha em hash, Ativo e com `deve_trocar_senha`.
- [x] O cadastro lança `CpfJaCadastrado` e `EmailJaCadastrado`.
- [x] A alteração chama a regra apenas dos perfis retirados e, na desativação, de todos.
- [x] A reativação não chama nenhuma regra.
- [x] O gestor que tenta se desativar ou retirar de si o perfil Gestor recebe `AlteracaoDoProprioCadastro`.
- [x] A desativação e a nova senha provisória revogam as sessões do profissional.
- [x] A lista oculta o CPF e calcula o acesso (Ativo, Primeiro acesso pendente e Desativado).
- [x] `ProfissionalService` herda de `CadastroDeUsuarioService`.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Gestor recebe 403 em todas as rotas.
- [x] O gestor não vê nem altera profissional de outra escola (404).
- [x] `POST` cria o profissional, que consegue entrar com a senha provisória e é obrigado a trocá-la.
- [x] `POST` com CPF repetido na escola ou e-mail repetido no sistema responde 409 com a mensagem; o mesmo CPF em outra escola é aceito.
- [x] `POST` com CPF, telefone, nome ou senha inválidos, ou sem perfil, responde 400.
- [x] `GET` lista 20 por página, só ativos por padrão, e pesquisa o nome sem diferenciar acentos e o CPF com ou sem máscara.
- [x] O gestor não desativa o próprio cadastro (403 com a mensagem de `AlteracaoDoProprioCadastro`). A regra do último gestor ativo não é alcançável pela API: quem chama a rota é sempre um gestor ativo, que conta como outro gestor quando o alvo é outra pessoa, e a RF-02.10 barra antes quando o alvo é ele mesmo. A `RegraGestor` continua valendo e é coberta pelo teste de unidade.
- [x] `PUT` desativando um professor com turmas ativas responde 409 com as turmas; reenviado com as substituições, troca o professor das turmas e desativa.
- [x] `PUT` retirando o perfil Cuidador/pedagogo responde 409 com as crianças sem outro cuidador; reenviado com as substituições, troca os vínculos.
- [x] Uma falha no meio da alteração com substituições não grava nada (transação).
- [x] Depois de desativado, a sessão aberta do profissional responde 401.
- [x] `PUT` com nova senha provisória encerra as sessões do profissional, e o próximo login exige a troca.
- [x] `GET /opcoes?perfil=PROFESSOR` lista só profissionais ativos com o perfil Professor da escola.

### Tela (Playwright)

- [x] O gestor cadastra um profissional e o vê na lista com "Primeiro acesso pendente".
- [x] Desativar um professor com turma ativa abre a janela de substituição e conclui depois da escolha.
- [x] O item "Profissionais" aparece no menu do gestor e não aparece para outros perfis.
