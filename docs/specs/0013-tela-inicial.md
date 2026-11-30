# Spec 0013: Tela inicial por perfil

- **Status:** Implementado
- **Requisitos:** RF-11, RNF-02 e RNF-06 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)
- **Depende de:** [Spec 0012](0012-acompanhamento.md)

Esta spec preenche a tela Início, que hoje só tem o título, com um quadro de avisos e atalhos para cada perfil do usuário. Ela só lê as tabelas `usuario`, `profissional`, `responsavel`, `turma`, `crianca`, `crianca_cuidador`, `crianca_responsavel`, `conteudo_turma`, `conteudo`, `vinculo_atividade` e `realizacao` da [Spec 0002](0002-modelo-de-dados.md), **sem nenhuma alteração no banco de dados** (RF-11.7), já entregue na disciplina de Banco de Dados.

A base é o RF23 do documento de requisitos, sem os itens que dependem de funcionalidades fora do escopo: solicitações LGPD (RF22), recomendações (RF13), progresso (RF19) e assistente de IA (RF12). No lugar de "convites pendentes", que dependem de e-mail, o gestor vê o primeiro acesso pendente, como nas listas de profissionais e de responsáveis.

## Quadros por perfil (`inicio/quadros/`)

O conteúdo da tela varia por perfil. É uma classe abstrata com uma subclasse por perfil, e o service monta os quadros dos perfis que o usuário tem, sem `if` ou `switch` no perfil ([ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)).

`QuadroDoPerfil` (classe abstrata):

| Membro | Descrição |
|---|---|
| `perfil: Perfil` | Perfil a que o quadro se aplica |
| `montar(usuario): Promise<Quadro>` | Avisos e atalhos do perfil para o usuário |

`Quadro` é `{ perfil, titulo, avisos: { texto, caminho }[], atalhos: { rotulo, caminho }[] }`. Cada aviso leva à tela correspondente (RF23 do documento: "cada item da tela leva à funcionalidade correspondente").

| Subclasse | Título | Avisos (só os que têm algo a mostrar) | Atalhos |
|---|---|---|---|
| `QuadroGestor` | Gestor | "N usuário(s) com primeiro acesso pendente" (`/profissionais`); "N criança(s) sem atividades vinculadas" (`/criancas`); "N turma(s) sem conteúdo em andamento" (`/turmas`) | Responsáveis, Crianças, Profissionais e Turmas |
| `QuadroProfessor` | Professor | "Suas turmas: [nomes]" e "Conteúdos em andamento: [nomes]" (`/conteudos-turma`) | Conteúdos da turma |
| `QuadroCuidador` | Cuidador/pedagogo | "Crianças vinculadas: N" (`/criancas`); "Sem atividades a realizar: [nomes]" e "Com assuntos pendentes: [nome (N)]" (`/vincular`) | Atividades e Vincular atividades |
| `QuadroResponsavel` | Responsável | Para cada criança: "[nome]: N atividade(s) a realizar" (`/realizar`) e, se houver, "[nome]: você tem N assunto(s) pendente(s) de semanas anteriores" (`/realizar`, mensagem do RF14 do documento) | Realizar atividades |

- Um quadro sem nenhum aviso mostra "Nenhuma pendência no momento" (RF-11.6, mensagem do documento).
- "Primeiro acesso pendente" conta profissionais e responsáveis ativos da escola com `deve_trocar_senha`.
- "Sem atividades vinculadas" conta crianças ativas da escola sem nenhuma linha em `vinculo_atividade`.
- "Sem conteúdo em andamento" conta turmas ativas da escola sem conteúdo da turma cujo período inclua a data de hoje (horário de Brasília).
- "Sem atividades a realizar" lista as crianças ativas vinculadas ao cuidador sem nenhum vínculo ainda não realizado.
- "Assuntos pendentes" segue a regra do RF14 do documento, a mesma da [Spec 0012](0012-acompanhamento.md): conteúdo encerrado, do ano letivo da turma, com atividade associada não concluída. O número entre parênteses é a quantidade de assuntos.

As quatro subclasses são registradas como provedoras e entregues ao service como uma lista (token `QUADROS_DO_PERFIL`).

## `InicioRepositorio` (`inicio/`)

Contrato em classe abstrata, com a implementação `TypeOrmInicioRepositorio`. Só consultas.

| Método | O que consulta |
|---|---|
| `primeiroAcessoPendente(escolaId)` | Quantidade de usuários ativos da escola com `deve_trocar_senha` |
| `criancasSemVinculo(escolaId)` | Quantidade de crianças ativas sem atividade vinculada |
| `turmasSemConteudoEmAndamento(escolaId, hoje)` | Quantidade de turmas ativas sem conteúdo em andamento |
| `turmasDoProfessor(profissionalId)` | Nomes das turmas ativas do professor |
| `conteudosEmAndamento(profissionalId, hoje)` | Nomes dos conteúdos em andamento nas turmas do professor |
| `criancasDoCuidador(profissionalId, hoje)` | Crianças ativas vinculadas ao cuidador, com a quantidade de atividades a realizar e de assuntos pendentes |
| `criancasDoResponsavel(responsavelId, hoje)` | Crianças ativas do responsável, com as mesmas quantidades |

## `InicioService` (`inicio/`)

Recebe a lista de `QuadroDoPerfil` por injeção de dependência.

| Método | Regra |
|---|---|
| `quadros(usuario)` | Monta os quadros dos perfis do usuário, na ordem Gestor, Professor, Cuidador/pedagogo e Responsável (RF-11.1) |

## Rotas da API (`/api/inicio`)

| Método | Rota | Controller | Acesso | Resposta |
|---|---|---|---|---|
| `GET` | `/` | `InicioController.quadros` | Qualquer usuário autenticado | 200, lista de `Quadro` |

## Comportamento

### Tela (`/`)

Protótipo "Tela 1 – Tela inicial de cada perfil" do RF23.

- Título "Início" e um quadro (`rounded-xl border bg-card p-4`) por perfil, lado a lado em duas colunas, como no protótipo.
- Cada quadro: o título do perfil, os avisos como links para a tela correspondente e os atalhos ao final.
- Quadro sem avisos: "Nenhuma pendência no momento".

## Limites aceitos

- As quantidades são calculadas a cada abertura da tela, sem atualização automática.

## Testes

### Quadros (Jest, com repositório falso)

- [x] Cada subclasse monta os avisos e os atalhos do seu perfil e omite os avisos sem nada a mostrar.
- [x] Um quadro sem avisos fica vazio, para a tela mostrar "Nenhuma pendência no momento".
- [x] As quatro herdam de `QuadroDoPerfil`.

### `InicioService` (Jest)

- [x] Um usuário com dois perfis recebe os dois quadros, na ordem dos perfis.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401.
- [x] O gestor vê o primeiro acesso pendente, as crianças sem vínculo e as turmas sem conteúdo em andamento da sua escola, sem contar as de outra escola.
- [x] O professor vê as suas turmas e os conteúdos em andamento.
- [x] O cuidador vê as crianças vinculadas, as sem atividades a realizar e as com assuntos pendentes.
- [x] O responsável vê as atividades a realizar e o aviso de assuntos pendentes de cada criança.

### Tela (Playwright)

- [x] O gestor vê o quadro Gestor com os avisos e os atalhos, e um aviso leva à tela correspondente.
- [x] Um usuário com um só perfil vê só o seu quadro.
