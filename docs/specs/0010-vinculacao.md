# Spec 0010: Vinculação de atividades à criança

- **Status:** Implementado
- **Requisitos:** RF-08, RNF-02 e RNF-04 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0008](0008-atividades.md) e [Spec 0009](0009-conteudo-da-turma.md)

Esta spec implementa a escolha, pelo cuidador/pedagogo, das atividades do catálogo para cada criança vinculada a ele, com a associação opcional a um conteúdo da turma, e a remoção de vínculos ainda não realizados. Ela usa as tabelas `vinculo_atividade`, `atividade`, `conteudo_turma`, `crianca`, `crianca_cuidador` e `realizacao` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF18 do documento de requisitos, dentro do escopo do PRD: o conteúdo da turma associado está Previsto ou Em andamento (RF-08.2), sem os encerrados com pendência, que o documento também lista.

## Exceções de domínio (`vinculos/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem | Resposta HTTP |
|---|---|---|
| `CriancaNaoEncontrada` | A mesma da [Spec 0007](0007-criancas.md) | 404 |
| `VinculoNaoEncontrado` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `AtividadeIndisponivel` | "Campo preenchido incorretamente" (RG01): atividade desativada, exclusiva de outra criança ou de outra escola (RF-08.1 e RF-06.9) | 400 |
| `AtividadeJaVinculada` | "Campo preenchido incorretamente" (RG01): atividade já vinculada à criança (RF-08.3) | 400 |
| `ConteudoDaTurmaIndisponivel` | "Campo preenchido incorretamente" (RG01): conteúdo de outra turma ou encerrado (RF-08.2) | 400 |
| `VinculoJaRealizado` | "Esta atividade já foi realizada e não pode ser removida" | 409 |

## `VinculoRepositorio` (`vinculos/`)

Contrato em classe abstrata, com a implementação `TypeOrmVinculoRepositorio`.

| Método | O que consulta ou grava |
|---|---|
| `listarDaCrianca(criancaId)` | Vínculos da criança, com o título da atividade, o conteúdo da turma associado (ou nenhum) e a situação (Concluída ou Não realizada) |
| `catalogoParaCrianca(escolaId, criancaId, filtros)` | Atividades ativas da escola, gerais ou exclusivas da criança, ainda não vinculadas a ela, com título, conteúdo, formato e duração. Filtros de conteúdo e formato |
| `conteudosDisponiveis(turmaId, hoje)` | Conteúdos da turma com situação Prevista ou Em andamento, com conteúdo e período |
| `buscar(escolaId, id)` | Vínculo com a criança, ou `null` |
| `foiRealizado(id)` | Diz se o vínculo tem realização |
| `vincular(criancaId, atividadeIds, conteudoTurmaId, profissionalId)` | Grava os vínculos numa transação |
| `remover(id)` | Apaga o vínculo |

## `VinculoService` (`vinculos/`)

Recebe `VinculoRepositorio`, `CriancaRepositorio` e `AtividadeRepositorio` por injeção de dependência, e a `VisibilidadeCuidador` da [Spec 0007](0007-criancas.md) para conferir que a criança é vinculada ao cuidador.

| Método | Regra |
|---|---|
| `listarCriancas(usuario)` | Crianças ativas vinculadas ao cuidador |
| `painel(usuario, criancaId, filtros)` | Conteúdos disponíveis da turma da criança, catálogo e vínculos já feitos. Lança `CriancaNaoEncontrada` se a criança não é ativa e vinculada ao cuidador |
| `vincular(usuario, criancaId, dados)` | Regras abaixo (RF-08.1 a RF-08.3) |
| `remover(usuario, vinculoId)` | Lança `VinculoNaoEncontrado` se o vínculo não é de uma criança do cuidador e `VinculoJaRealizado` se já tem realização. Senão, apaga (RF-08.4) |

- **Criança:** ativa e vinculada ao cuidador.
- **Atividades:** cada uma ativa, da escola, geral ou exclusiva desta criança. Caso contrário, lança `AtividadeIndisponivel`. Nenhuma pode estar já vinculada à criança, ou lança `AtividadeJaVinculada`.
- **Conteúdo da turma:** se informado, da turma da criança e com situação Prevista ou Em andamento. Caso contrário, lança `ConteudoDaTurmaIndisponivel`.

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `VincularAtividadesDto` | `atividades` | Lista de ids com pelo menos um, sem repetição. Vazia: "Selecione ao menos uma atividade" (documento de requisitos) |
| | `conteudoTurmaId` | Opcional, inteiro |
| `FiltroCatalogoDto` | `conteudoId` | Opcional, inteiro |
| | `formato` | Opcional, um dos quatro formatos |

## Rotas da API (`/api/vinculos`)

Todas com `@Perfis('CUIDADOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/criancas` | `VinculoController.listarCriancas` | 200, lista `{ id, nome, turma }` |
| `GET` | `/criancas/:criancaId` | `VinculoController.painel` | 200, `{ crianca, conteudos, catalogo, vinculos }` |
| `POST` | `/criancas/:criancaId` | `VinculoController.vincular` | 201 |
| `DELETE` | `/:id` | `VinculoController.remover` | 204 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem no corpo.

## Comportamento

1. O cuidador escolhe a criança. A tela mostra os conteúdos disponíveis da turma, o catálogo e as atividades já vinculadas.
2. Ao escolher um conteúdo da turma, o catálogo é filtrado pelo mesmo Conteúdo, e o filtro pode ser retirado.
3. O cuidador marca uma ou mais atividades e clica em "Vincular selecionadas". A API grava os vínculos, associados ao conteúdo escolhido ou a nenhum, e a tela mostra "Atividades vinculadas com sucesso".
4. Na lista das já vinculadas, as não realizadas têm a ação Remover. A remoção não pede confirmação extra no documento de requisitos, e a tela remove direto.

### Tela (`/vincular`)

Protótipo "Tela 1 – Vinculação de atividades à criança" do RF18.

- Campos Criança (crianças ativas vinculadas ao cuidador), Conteúdo da turma (com o período) e Formato.
- Bloco Catálogo (atividades ativas), com título, formato, duração e "(exclusiva de [nome])" nas exclusivas, e o botão "Vincular selecionadas".
- Bloco "Já vinculadas a [nome]": Atividade, Conteúdo da turma (ou "—"), Situação (Concluída ou Não realizada) e Ação (Remover nas não realizadas).
- O item "Vincular atividades" entra no menu do perfil Cuidador/pedagogo.

## Limites aceitos

- Uma realização gravada ao mesmo tempo em que o vínculo é removido é barrada pelo banco: a chave estrangeira da realização para o vínculo impede a remoção, e a tela mostra o erro inesperado (RG13).

## Testes

### `VinculoService` (Jest, com repositórios falsos)

- [x] Vincular a criança de outro cuidador lança `CriancaNaoEncontrada`.
- [x] Vincular atividade desativada ou exclusiva de outra criança lança `AtividadeIndisponivel`.
- [x] Vincular atividade já vinculada lança `AtividadeJaVinculada`.
- [x] Associar conteúdo encerrado ou de outra turma lança `ConteudoDaTurmaIndisponivel`.
- [x] Remover vínculo realizado lança `VinculoJaRealizado`.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Cuidador/pedagogo recebe 403 em todas as rotas.
- [x] `GET /criancas` traz só as crianças ativas vinculadas ao cuidador.
- [x] `GET /criancas/:id` traz no catálogo as gerais e as exclusivas da criança, sem as já vinculadas, e nos conteúdos só os Previstos e Em andamento.
- [x] `POST` vincula várias atividades, associadas ao conteúdo escolhido.
- [x] `POST` sem atividades responde 400 com "Selecione ao menos uma atividade".
- [x] `DELETE` de vínculo não realizado responde 204; de vínculo realizado, 409 com a mensagem.
- [x] O cuidador não remove vínculo de criança que não é vinculada a ele (404).

### Tela (Playwright)

- [x] O cuidador escolhe a criança, vincula duas atividades e as vê em "Já vinculadas".
- [x] Remover uma atividade não realizada a tira da lista.
