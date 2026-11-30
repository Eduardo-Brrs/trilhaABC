# Spec 0012: Acompanhamento pela escola

- **Status:** Implementado
- **Requisitos:** RF-10, RNF-02 e RNF-06 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md)
- **Depende de:** [Spec 0011](0011-realizacao.md)

Esta spec implementa o acompanhamento, pela escola, das atividades feitas em casa: por criança, a lista das atividades vinculadas, com a situação, os dados da realização e o feedback, e a situação dos conteúdos da turma. Ela lê a view `vw_acompanhamento` e as tabelas `conteudo_turma`, `vinculo_atividade` e `realizacao` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF11 do documento de requisitos, sem o comentário da escola (RF29 do documento). A situação dos conteúdos segue a regra de assuntos pendentes do RF14 do documento.

## Visibilidade

Reaproveita a hierarquia `VisibilidadeDeCriancas` da [Spec 0007](0007-criancas.md), com as regras de Gestor, Professor e Cuidador/pedagogo (RF-10.3). O perfil Responsável não acessa o acompanhamento.

## Situação dos conteúdos

Regra de assuntos pendentes do RF14 do documento de requisitos, aplicada à criança:

- Um assunto pendente é um conteúdo da turma da criança, do ano letivo da turma, já encerrado (`data_termino` antes de hoje, no horário de Brasília), que tem pelo menos uma atividade vinculada à criança, associada a ele, ainda não concluída.
- Um conteúdo deixa de ser pendente quando todas as atividades associadas a ele são concluídas.
- Sem assuntos pendentes, a tela mostra "Nenhum assunto pendente. Tudo em dia!" (documento de requisitos). Com pendentes, mostra "N assunto(s) pendente(s)" e os nomes dos conteúdos, como no protótipo.

## Exceções de domínio (`acompanhamento/excecoes/`)

| Exceção | Mensagem | Resposta HTTP |
|---|---|---|
| `CriancaNaoEncontrada` | A mesma da [Spec 0007](0007-criancas.md) | 404 |

## `AcompanhamentoRepositorio` (`acompanhamento/`)

Contrato em classe abstrata, com a implementação `TypeOrmAcompanhamentoRepositorio`, que lê a view pela entidade `Acompanhamento` já existente.

| Método | O que consulta |
|---|---|
| `atividadesDaCrianca(criancaId, filtros)` | Linhas da view da criança. O filtro de período (início e fim) se aplica à data de conclusão das concluídas, e as não concluídas aparecem sempre. O filtro de conteúdo se aplica ao conteúdo da atividade. Ordem: concluídas da mais recente para a mais antiga, depois as não concluídas |
| `assuntosPendentes(criancaId, hoje)` | Nomes dos conteúdos da turma pendentes para a criança, do mais antigo para o mais recente |

## `AcompanhamentoService` (`acompanhamento/`)

Recebe `AcompanhamentoRepositorio`, `CriancaRepositorio` e a lista de `VisibilidadeDeCriancas` por injeção de dependência.

| Método | Regra |
|---|---|
| `listarCriancas(usuario)` | Crianças visíveis para os perfis do usuário, com o nome da turma (RF-10.3) |
| `daCrianca(usuario, criancaId, filtros)` | Atividades e assuntos pendentes da criança. Lança `CriancaNaoEncontrada` se a criança não é visível para o usuário (RF-10.1 e RF-10.2) |

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `FiltroAcompanhamentoDto` | `inicio`, `fim` | Opcionais, datas válidas no formato AAAA-MM-DD, com `fim` não anterior a `inicio` |
| | `conteudoId` | Opcional, inteiro |

## Rotas da API (`/api/acompanhamento`)

Todas com `@Perfis('GESTOR', 'PROFESSOR', 'CUIDADOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/criancas` | `AcompanhamentoController.listarCriancas` | 200, lista `{ id, nome, turma }` |
| `GET` | `/criancas/:criancaId` | `AcompanhamentoController.daCrianca` | 200, `{ atividades, assuntosPendentes, conteudos }` |

`conteudos` lista `{ id, nome }` dos conteúdos das atividades vinculadas à criança, usados como opções do filtro de Conteúdo. Cada atividade traz título, conteúdo, situação, data de conclusão, tempo, acertos e total de questões (só em Questões), atenção, engajamento, interesse, estados antes e depois, observações e o nome de quem registrou.

## Comportamento

1. O profissional escolhe uma criança que acompanha. A lista mostra "Nome – Turma".
2. A tela mostra a situação dos conteúdos e a tabela das atividades vinculadas.
3. Ao abrir uma atividade concluída, a tela mostra as observações do responsável.
4. Os filtros de período e de conteúdo atualizam a tabela.
5. Sem atividades concluídas, a tela mostra "Nenhuma atividade realizada" (RF-10.4), além das não concluídas, se houver.

### Tela (`/acompanhamento`)

Protótipo "Tela 1 – Acompanhamento das atividades feitas em casa" do RF11.

- Campos Criança, Período (data inicial e final, DD/MM/AAAA) e Conteúdo (Todos por padrão).
- Faixa "Situação dos conteúdos", com "N assunto(s) pendente(s)" e os nomes, ou "Nenhum assunto pendente. Tudo em dia!".
- Tabela: Atividade, Situação (Concluída ou Não concluída), Data (DD/MM), Tempo (MM:SS), Acertos (X/N ou "—"), Atenção, Engaj., Interesse, Antes / depois e Registrado por. Nas não concluídas, os campos da realização aparecem como "—".
- Datas e horas no horário de Brasília (RNF-06).
- O item "Acompanhamento" entra no menu dos perfis Gestor, Professor e Cuidador/pedagogo.

## Testes

### `AcompanhamentoService` (Jest, com repositórios falsos)

- [x] `daCrianca` lança `CriancaNaoEncontrada` para criança não visível ao usuário.
- [x] Um usuário com dois perfis vê as crianças dos dois.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e o responsável recebe 403 nas duas rotas.
- [x] `GET /criancas` traz ao gestor todas as crianças da escola, ao professor as das suas turmas e ao cuidador as vinculadas.
- [x] `GET /criancas/:id` de criança não visível responde 404, inclusive de outra escola.
- [x] `GET /criancas/:id` traz uma atividade concluída com tempo, acertos, feedback e quem registrou, e uma não concluída sem esses dados.
- [x] O filtro de período esconde as concluídas fora dele e mantém as não concluídas, e o filtro de conteúdo traz só as daquele conteúdo.
- [x] Um conteúdo encerrado com atividade associada não concluída aparece em `assuntosPendentes`, e some quando ela é concluída.
- [x] Um conteúdo em andamento com atividade não concluída não aparece em `assuntosPendentes`.

### Tela (Playwright)

- [x] O gestor escolhe uma criança e vê a atividade concluída com o feedback e as observações.
- [x] Criança sem atividade concluída mostra "Nenhuma atividade realizada".
- [x] O item "Acompanhamento" aparece no menu do gestor, do professor e do cuidador, e não aparece para o responsável.
