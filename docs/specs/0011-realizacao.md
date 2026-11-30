# Spec 0011: Realização de atividade

- **Status:** Implementado
- **Requisitos:** RF-09, RNF-02, RNF-04 e RNF-07 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0010](0010-vinculacao.md)

Esta spec implementa a realização das atividades vinculadas à criança, operada pelo responsável: preparação, atividade, conclusão e feedback. Ela usa as tabelas `realizacao`, `realizacao_resposta`, `vinculo_atividade`, `atividade`, `questao`, `alternativa`, `crianca`, `crianca_responsavel` e `estado_crianca` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF09 do documento de requisitos, dentro do escopo do PRD: sem a narração em áudio, sem o consentimento (RF20 do documento), sem a visualização por conteúdo com assuntos pendentes (RF14 do documento) e sem refazer uma atividade concluída.

## Formatos na realização (`atividades/formatos/`)

A hierarquia `FormatoDeAtividade` da [Spec 0008](0008-atividades.md) ganha dois métodos. O service da realização chama os mesmos métodos em qualquer formato, e cada subclasse responde do seu jeito.

| Método | `FormatoQuestoes` | `FormatoTexto`, `FormatoDinamica` e `FormatoVideo` |
|---|---|---|
| `validarRespostas(questoes, respostas): void` | Cada resposta é de uma questão da atividade e de uma alternativa daquela questão, com no máximo uma resposta por questão. Questões sem resposta são aceitas e contam como não acertadas. Caso contrário, lança `RespostasInvalidas` | Lança `RespostasInvalidas` se vier qualquer resposta |
| `contarAcertos(questoes, respostas): { acertos, total } \| null` | Conta as respostas com a alternativa correta, sobre o total de questões (RF-09.3) | `null`: os acertos não se aplicam |

## Exceções de domínio (`realizacoes/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem | Resposta HTTP |
|---|---|---|
| `CriancaNaoEncontrada` | A mesma da [Spec 0007](0007-criancas.md) | 404 |
| `AtividadeNaoDisponivel` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13). Atividade não vinculada à criança ou já concluída | 404 |
| `PreparacaoNaoConfirmada` | "Confirme que a criança está preparada para iniciar a atividade" (documento de requisitos) | 400 |
| `RespostasInvalidas` | "Campo preenchido incorretamente" (RG01) | 400 |
| `InicioInvalido` | "Campo preenchido incorretamente" (RG01): início no futuro | 400 |
| `EstadoInvalido` | "Campo preenchido incorretamente" (RG01): estado da criança fora da lista ativa da escola | 400 |

## `RealizacaoRepositorio` (`realizacoes/`)

Contrato em classe abstrata, com a implementação `TypeOrmRealizacaoRepositorio`.

| Método | O que consulta ou grava |
|---|---|
| `atividadesPendentes(criancaId)` | Atividades vinculadas à criança ainda não concluídas, com título, formato, duração e o conteúdo da turma associado (ou nenhum) |
| `atividadeParaRealizar(criancaId, atividadeId)` | Atividade vinculada e não concluída, com enunciado, texto, link, orientações e as questões e alternativas em ordem, ou `null` |
| `estadosAtivos(escolaId)` | `{ id, nome }` da lista de estados da criança ativos da escola |
| `registrar(dados)` | Grava a realização e as respostas numa transação |

O service usa o `CriancaRepositorio` da [Spec 0007](0007-criancas.md), com a `VisibilidadeResponsavel`, para conferir que a criança é do responsável.

## `RealizacaoService` (`realizacoes/`)

Recebe `RealizacaoRepositorio`, `CriancaRepositorio`, a `VisibilidadeResponsavel` e a lista de `FormatoDeAtividade` por injeção de dependência. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas com as crianças ativas vinculadas a ele (`responsavelId`).

| Método | Regra |
|---|---|
| `listarCriancas(usuario)` | Crianças ativas vinculadas ao responsável (RF-09.1) |
| `listarAtividades(usuario, criancaId)` | Atividades vinculadas ainda não concluídas (RF-09.1) |
| `abrir(usuario, criancaId, atividadeId)` | Dados da atividade para a tela, **sem** a marcação de qual alternativa é a correta. Lança `AtividadeNaoDisponivel` se não está vinculada ou já foi concluída |
| `conferirAcertos(usuario, criancaId, atividadeId, respostas)` | Chama `validarRespostas` e `contarAcertos` da classe do formato, para a tela de feedback mostrar "X de N" antes de registrar |
| `registrar(usuario, criancaId, atividadeId, dados)` | Fluxo descrito em Comportamento (RF-09.2 a RF-09.6) |

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `ConferirAcertosDto` | `respostas` | Lista de `{ questaoId, alternativaId }`, podendo ser vazia |
| `RegistrarRealizacaoDto` | `preparacaoConfirmada` | Obrigatório, precisa ser `true` |
| | `iniciadaEm` | Obrigatório, data e hora ISO 8601 |
| | `respostas` | Lista de `{ questaoId, alternativaId }`, podendo ser vazia |
| | `atencao`, `engajamento`, `interesse` | Obrigatórios, inteiros de 1 a 5 |
| | `estadoAntesId`, `estadoDepoisId` | Obrigatórios, inteiros |
| | `observacoes` | Opcional, até 500 caracteres |

## Rotas da API (`/api/realizacoes`)

Todas com `@Perfis('RESPONSAVEL')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/criancas` | `RealizacaoController.listarCriancas` | 200, lista `{ id, nome }` |
| `GET` | `/criancas/:criancaId/atividades` | `RealizacaoController.listarAtividades` | 200 |
| `GET` | `/estados` | `RealizacaoController.listarEstados` | 200, lista `{ id, nome }` |
| `GET` | `/criancas/:criancaId/atividades/:atividadeId` | `RealizacaoController.abrir` | 200 |
| `POST` | `/criancas/:criancaId/atividades/:atividadeId/acertos` | `RealizacaoController.conferirAcertos` | 200, `{ acertos, total }` ou `null` |
| `POST` | `/criancas/:criancaId/atividades/:atividadeId` | `RealizacaoController.registrar` | 201 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem no corpo.

## Comportamento

### Fluxo na tela

1. **Selecionar:** o responsável escolhe a criança (direto, se tiver só uma) e uma das atividades pendentes.
2. **Preparação:** a tela mostra a atividade e as orientações ao responsável e pede a confirmação de que a criança está sentada, sem distrações e pronta. Sem marcar, o botão de iniciar mostra "Confirme que a criança está preparada para iniciar a atividade". Ao iniciar, a tela guarda a hora de início.
3. **Atividade:** a tela mostra o título, o enunciado e, em Questões, "Questão X de Y", sem nenhum tempo ou cronômetro ([frontend/design.md](../../frontend/design.md)). O topo tem um botão discreto "Sair", que volta à lista sem gravar.
   - Questões: uma questão por tela, com as alternativas em letras grandes, "Questão anterior", "Próxima questão" e "Concluir atividade". O responsável marca a resposta que a criança apontou ou falou, e pode deixar uma questão sem resposta.
   - Texto e Dinâmica: o texto da atividade e "Concluir atividade".
   - Vídeo: o botão "Abrir vídeo", que abre o link numa nova aba, sem reprodução automática (RNF-07), e "Concluir atividade".
4. **Concluir:** a tela chama `/acertos` e abre o feedback.
5. **Feedback:** mostra Tempo (HH:MM:SS, o único lugar da realização em que o tempo aparece), Acertos ("X de N", só em Questões) e Registrado por (o responsável), com Nível de atenção, Engajamento e Interesse em continuar (botões de 1 a 5), Estado antes e Estado depois da atividade, e Observações. Ao clicar em Registrar, a tela envia tudo.
6. A tela mostra "Atividade registrada com sucesso" e volta à lista, onde a atividade não aparece mais.

Se a tela for fechada antes do Registrar, nada é gravado, e a atividade continua pendente.

### Registro (`registrar`)

1. Confere que a criança é ativa e vinculada ao responsável, ou lança `CriancaNaoEncontrada`.
2. Confere que a atividade está vinculada e não concluída, ou lança `AtividadeNaoDisponivel`.
3. Lança `PreparacaoNaoConfirmada` se a preparação não foi confirmada (RF-09.2).
4. Lança `InicioInvalido` se o início está no futuro.
5. Chama `validarRespostas` da classe do formato.
6. Confere que os estados são da lista ativa da escola, ou lança `EstadoInvalido`.
7. Grava a realização com `registrado_por` = responsável, `iniciada_em` = início enviado e `concluida_em` = hora do servidor, mais as respostas e o feedback, numa transação (RF-09.4 a RF-09.6).

O tempo e os acertos não são gravados: a view de acompanhamento os calcula ([Spec 0002](0002-modelo-de-dados.md)).

### Tela (`/realizar`)

Protótipos "Tela 1 – Preparação", "Tela 2 – Atividade em andamento" e "Tela 3 – Feedback" do RF09.

- Visual calmo, letras grandes, uma atividade por tela, sem som ou vídeo automático e sem animação piscando (RNF-07). Sem o botão de ouvir, pois a narração está fora do escopo.
- Estilo da tela da criança conforme a seção 6.2 do [frontend/design.md](../../frontend/design.md), com as decisões da seção 12: fonte Andika, alternativas em grid de 2 colunas, sem cronômetro e sem feedback de certo ou errado por questão.
- Durante a atividade, o menu não aparece, como no protótipo.
- Campos obrigatórios do feedback vazios mostram "Campo(s) obrigatório(s) não preenchido(s)" (RG01).
- Sem atividades pendentes, a lista mostra "Nenhum registro encontrado" (RG09).
- O item "Realizar atividades" entra no menu do perfil Responsável.

## Limites aceitos

- O início é informado pela tela, e o servidor só confere que não está no futuro. Um relógio errado no computador do responsável pode distorcer o tempo de realização.
- Dois registros simultâneos da mesma atividade para a mesma criança passam pela verificação do service, e o segundo é barrado pela constraint única do banco, que a tela mostra como erro inesperado (RG13).

## Testes

### Formatos na realização (Jest)

- [x] `FormatoQuestoes.contarAcertos` conta as corretas sobre o total, e uma questão sem resposta conta como não acertada.
- [x] `FormatoQuestoes.validarRespostas` lança `RespostasInvalidas` para questão de outra atividade, alternativa de outra questão e duas respostas na mesma questão.
- [x] Os outros três formatos devolvem `null` em `contarAcertos` e lançam `RespostasInvalidas` se vier resposta.

### `RealizacaoService` (Jest, com repositórios falsos)

- [x] `abrir` não devolve a marcação da alternativa correta.
- [x] `registrar` lança `CriancaNaoEncontrada` para criança de outro responsável ou desativada.
- [x] `registrar` lança `AtividadeNaoDisponivel` para atividade não vinculada ou já concluída.
- [x] `registrar` lança `PreparacaoNaoConfirmada`, `InicioInvalido` e `EstadoInvalido` nos casos de cada uma.
- [x] `registrar` grava o responsável como autor e a conclusão com a hora do servidor.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Responsável recebe 403 em todas as rotas.
- [x] `GET /criancas` traz só as crianças ativas do responsável.
- [x] `GET /criancas/:id/atividades` traz só as vinculadas não concluídas.
- [x] O responsável não abre nem registra atividade de criança que não é dele (404).
- [x] `POST /acertos` de Questões devolve "X de N", e de Texto devolve `null`.
- [x] `POST` registra uma atividade de Questões com uma questão sem resposta, e a view mostra os acertos e o tempo.
- [x] `POST` sem `preparacaoConfirmada` responde 400 com a mensagem do documento.
- [x] `POST` com atenção fora de 1 a 5 ou sem estado responde 400.
- [x] Depois de registrada, a atividade some da lista, e um novo `POST` responde 404.

### Tela (Playwright)

- [x] O responsável confirma a preparação, responde as questões, conclui, vê os acertos e registra o feedback.
- [x] Iniciar sem confirmar a preparação mostra a mensagem do documento.
- [x] Uma atividade de Vídeo mostra o botão "Abrir vídeo", sem reprodução automática.
