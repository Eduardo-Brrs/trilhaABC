# Spec 0008: Cadastro de atividades

- **Status:** Implementado
- **Requisitos:** RF-06, RNF-02, RNF-03, RNF-04 e RNF-05 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0007](0007-criancas.md)

Esta spec implementa o catálogo de atividades da escola: cadastro, consulta, alteração, desativação e reativação pelo cuidador/pedagogo, nos formatos Texto, Questões, Dinâmica e Vídeo. Ela usa as tabelas `atividade`, `questao`, `alternativa`, `conteudo`, `crianca`, `crianca_cuidador` e `realizacao` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF07 do documento de requisitos, dentro do escopo do PRD: sem o campo "Material de apoio para a IA" (o assistente de IA está fora do escopo), sem a narração em áudio, sem a manutenção da lista de conteúdos (RF27 do documento), que é fixa e vem do seed, sem a consulta separada (RF08 do documento), que fica na própria tela, e sem o histórico de alterações (RG14 do documento).

## Formatos de atividade (`atividades/formatos/`)

Cada formato tem as suas regras. É uma classe abstrata com uma subclasse por formato, e o service escolhe a classe pelo formato e chama os mesmos métodos, sem `if` ou `switch` no formato ([ADR 0014](../adr/0014-regras-de-negocio-nos-services.md)). A [Spec 0011](0011-realizacao.md) acrescenta a esta hierarquia os métodos usados na realização.

`FormatoDeAtividade` (classe abstrata):

| Membro | Descrição |
|---|---|
| `formato: Formato` | `TEXTO`, `QUESTOES`, `DINAMICA` ou `VIDEO` |
| `validar(dados): void` | Lança uma exceção de domínio se faltar ou estiver errado um campo do formato |
| `normalizar(dados): DadosDaAtividade` | Devolve os dados apenas com os campos do formato, apagando os que não se aplicam (ex.: o link num Texto) |

| Subclasse | Regra |
|---|---|
| `FormatoTexto` | Exige o texto da atividade (RF-06.3). Apaga link e questões |
| `FormatoDinamica` | Exige o texto da atividade (RF-06.3). Apaga link e questões |
| `FormatoVideo` | Exige o link, começando com `https://` (RF-06.4). Apaga texto e questões |
| `FormatoQuestoes` | Exige de 1 a 5 questões, cada uma com 2 a 4 alternativas diferentes entre si (sem diferenciar maiúsculas, minúsculas e acentos) e exatamente uma correta (RF-06.5). Apaga texto e link |

As quatro subclasses são registradas como provedoras e entregues ao service como uma lista. O service escolhe a subclasse cujo `formato` é o da atividade.

## Exceções de domínio (`atividades/excecoes/`)

Todas herdam de `ErroDeDominio` ([Spec 0003](0003-autenticacao.md)).

| Exceção | Mensagem | Resposta HTTP |
|---|---|---|
| `AtividadeNaoEncontrada` | Sem mensagem própria: a tela mostra a mensagem de erro inesperado (RG13) | 404 |
| `CampoDoFormatoObrigatorio` | "Campo(s) obrigatório(s) não preenchido(s)" (RG01), no campo que falta | 400 |
| `LinkInvalido` | "Informe um link válido, iniciando com https://" (documento de requisitos) | 400 |
| `QuestaoSemRespostaCorreta` | "Selecione a resposta correta de cada questão" (documento de requisitos) | 400 |
| `AlternativasRepetidas` | "As alternativas de uma questão não podem ser iguais" (documento de requisitos) | 400 |
| `QuantidadeDeQuestoesInvalida` | "Campo preenchido incorretamente" (RG01): fora de 1 a 5 questões ou de 2 a 4 alternativas | 400 |
| `ConteudoInvalido` | "Campo preenchido incorretamente" (RG01), no campo Conteúdo | 400 |
| `CriancaDaAtividadeInvalida` | "Campo preenchido incorretamente" (RG01), no campo Criança | 400 |
| `AtividadeJaRealizada` | "Campo preenchido incorretamente" (RG01): tentativa de mudar o formato ou as questões de uma atividade já realizada | 400 |
| `QuestaoNaoPodeSerRetirada` | "Campo preenchido incorretamente" (RG01): tentativa de retirar questão ou alternativa | 400 |
| `AtividadeDeOutroAutor` | Sem mensagem na tela: a ação de alterar só aparece para o autor | 403 |

## `AtividadeRepositorio` (`atividades/`)

Contrato em classe abstrata, com a implementação `TypeOrmAtividadeRepositorio`. Os métodos que gravam em mais de uma tabela usam uma transação.

| Método | O que consulta ou grava |
|---|---|
| `listar(escolaId, profissionalId, filtros, pagina)` | Atividades visíveis ao cuidador (ver Comportamento), com título, conteúdo, formato, duração, visibilidade, nome da criança (se exclusiva), autor e status, 20 por página, em ordem alfabética. Título pesquisado por trecho sem diferenciar maiúsculas e acentos (`f_unaccent`), filtros de conteúdo, formato e status |
| `buscarVisivel(escolaId, profissionalId, id)` | Atividade visível, com questões e alternativas em ordem, ou `null` |
| `foiRealizada(id)` | Diz se existe realização da atividade |
| `cadastrar(dados)` | Grava a atividade e, no formato Questões, as questões e as alternativas, numa transação |
| `alterar(id, dados)` | Grava os dados e, no formato Questões, atualiza as questões e alternativas existentes e insere as novas, numa transação |

Para conferir o conteúdo e a criança, o service usa as consultas desta spec (`conteudoAtivo(escolaId, conteudoId)` e `criancaAtivaDoCuidador(profissionalId, criancaId)`, no mesmo repositório), sem duplicar o cadastro de criança.

## `AtividadeService` (`atividades/`)

Recebe `AtividadeRepositorio` e a lista de `FormatoDeAtividade` por injeção de dependência. O autor é o `profissionalId` do `UsuarioAutenticado`. Todos os métodos recebem o `UsuarioAutenticado` e trabalham apenas na escola dele.

| Método | Regra |
|---|---|
| `listar(usuario, filtros, pagina)` | Catálogo visível ao cuidador (RF-06.8) |
| `buscar(usuario, id)` | Atividade visível. Lança `AtividadeNaoEncontrada` caso contrário |
| `listarOpcoes(usuario)` | Conteúdos ativos da escola e crianças ativas vinculadas ao cuidador, para os campos de escolha |
| `cadastrar(usuario, dados)` | Fluxo descrito em Comportamento (RF-06.1 a RF-06.7) |
| `alterar(usuario, id, dados)` | Fluxo descrito em Comportamento (RF-06.9 e as travas de edição) |

## DTO

| DTO | Campo | Validação |
|---|---|---|
| `CadastrarAtividadeDto` | `titulo` | Obrigatório, de 3 a 100 caracteres |
| | `conteudoId` | Obrigatório, inteiro |
| | `formato` | Obrigatório, `TEXTO`, `QUESTOES`, `DINAMICA` ou `VIDEO` |
| | `enunciado` | Obrigatório, até 300 caracteres |
| | `texto` | Opcional, até 2.000 caracteres |
| | `linkVideo` | Opcional, até 255 caracteres |
| | `questoes` | Opcional, lista de `{ id?, pergunta, alternativas }`, com `pergunta` até 300 caracteres e `alternativas` como lista de `{ id?, texto, correta }`, com `texto` até 100 caracteres. O `id` só é enviado na alteração, para as questões e alternativas que já existem |
| | `duracaoMinutos` | Obrigatório, inteiro de 1 a 20 |
| | `orientacoes` | Opcional, até 1.000 caracteres |
| | `visibilidade` | Obrigatória, `GERAL` ou `EXCLUSIVA` |
| | `criancaId` | Obrigatório quando a visibilidade é `EXCLUSIVA`, ignorado quando é `GERAL` |
| `AlterarAtividadeDto` | Os mesmos campos | Mesmas regras, mais `status` (`ATIVA` ou `DESATIVADA`) |
| `FiltroAtividadesDto` | `titulo` | Opcional |
| | `conteudoId` | Opcional, inteiro |
| | `formato` | Opcional, um dos quatro formatos |
| | `status` | Opcional, `ATIVA` (padrão), `DESATIVADA` ou `TODAS` |
| | `pagina` | Opcional, inteiro a partir de 1 (padrão 1) |

As regras que dependem do formato (texto, link e questões) ficam nas classes de formato, e não no DTO.

## Rotas da API (`/api/atividades`)

Todas com `@Perfis('CUIDADOR')`.

| Método | Rota | Controller | Resposta |
|---|---|---|---|
| `GET` | `/` | `AtividadeController.listar` | 200, `{ itens, total, pagina }` |
| `GET` | `/opcoes` | `AtividadeController.listarOpcoes` | 200, `{ conteudos, criancas }` |
| `GET` | `/:id` | `AtividadeController.buscar` | 200 |
| `POST` | `/` | `AtividadeController.cadastrar` | 201 |
| `PUT` | `/:id` | `AtividadeController.alterar` | 200 |

O controller converte as exceções de domínio nas respostas da tabela de exceções, com a mensagem no corpo.

## Comportamento

### Visibilidade no catálogo

- Atividades gerais: visíveis para todos os cuidadores/pedagogos da escola.
- Atividades exclusivas: visíveis apenas para os cuidadores/pedagogos vinculados à criança da atividade e para o autor.

### Cadastro

1. O cuidador preenche Título, Conteúdo, Formato, Enunciado, Duração estimada, Visibilidade, Criança (se exclusiva), Orientações ao responsável e os campos do formato, e salva.
2. A API valida o formato dos campos e confere que o conteúdo está ativo na escola.
3. Na visibilidade exclusiva, confere que a criança está ativa e vinculada ao cuidador (RF-06.7). Caso contrário, lança `CriancaDaAtividadeInvalida`.
4. Escolhe a classe do formato, chama `validar` e `normalizar`.
5. Grava a atividade como Ativa, com o cuidador como autor (`criado_por`), e a tela mostra "Cadastro realizado com sucesso" (RG10).

### Alteração (`alterar`)

1. Busca a atividade visível, ou lança `AtividadeNaoEncontrada`.
2. Se o usuário não é o autor, lança `AtividadeDeOutroAutor`.
3. Se a atividade já foi realizada e o pedido muda o formato ou as questões e alternativas, lança `AtividadeJaRealizada`. Os demais campos e o status continuam editáveis.
4. Se o pedido deixa de fora uma questão ou alternativa que já existe, lança `QuestaoNaoPodeSerRetirada`. Antes da primeira realização, o autor pode editar os textos, trocar a resposta correta e acrescentar questões e alternativas, até os limites.
5. Confere conteúdo e criança como no cadastro, chama `validar` e `normalizar` da classe do formato e grava.
6. A tela mostra "Alteração realizada com sucesso", "Cadastro desativado com sucesso" ou "Cadastro reativado com sucesso" (RG10).

Uma atividade desativada continua nos vínculos já feitos, mas não pode ser vinculada a novas crianças (RF-06.9, conferido na [Spec 0010](0010-vinculacao.md)).

### Tela (`/atividades`)

Protótipo "Tela 1 – Cadastro de atividade (formato Questões)" do RF07, com a pesquisa e a lista na mesma tela.

- Bloco Atividade: Título, Conteúdo, Formato, Enunciado, Duração estimada (min), Visibilidade e Criança (habilitada quando Exclusiva).
- Os campos do formato aparecem conforme o Formato: Texto da atividade (Texto e Dinâmica), Link do vídeo (Vídeo) ou o bloco Questões (1 a 5), com Pergunta, alternativas, a marcação da resposta correta, "+ adicionar alternativa (2 a 4)" e "+ adicionar questão".
- Bloco Apoio: Orientações ao responsável e Status, sem "Material de apoio para a IA". Na inclusão, o Status fica fixo em Ativa.
- Em atividade já realizada, Formato e Questões aparecem bloqueados. Antes disso, questões e alternativas existentes não têm botão de retirar.
- Campos com mais de 200 caracteres mostram o contador de caracteres restantes (RG08).
- Botões Cancelar e Salvar. Cancelar com dados alterados pede confirmação (RG12), e desativar pede a confirmação da RG11.
- Pesquisa: Título, Conteúdo, Formato e Status (Ativas por padrão).
- Tabela: Título, Conteúdo, Formato, Duração, Visibilidade (Geral ou o nome da criança), Status e Ações (Editar, apenas para o autor).
- 20 registros por página e "Nenhum registro encontrado" na lista vazia (RG09).
- O item "Atividades" entra no menu do perfil Cuidador/pedagogo.

## Limites aceitos

- Uma realização gravada ao mesmo tempo em que o autor altera as questões pode deixar a realização com respostas de uma versão anterior das questões, pois a verificação e a gravação não são bloqueadas entre si.
- Uma questão ou alternativa acrescentada por engano só pode ser corrigida, não retirada: as permissões do banco não permitem apagar questões e alternativas ([Spec 0002](0002-modelo-de-dados.md)).

## Testes

### Formatos (Jest)

- [x] `FormatoTexto` e `FormatoDinamica` lançam `CampoDoFormatoObrigatorio` sem texto e apagam link e questões.
- [x] `FormatoVideo` lança `CampoDoFormatoObrigatorio` sem link e `LinkInvalido` com link `http://`, e apaga texto e questões.
- [x] `FormatoQuestoes` lança `QuantidadeDeQuestoesInvalida` com 0 ou 6 questões e com 1 ou 5 alternativas.
- [x] `FormatoQuestoes` lança `QuestaoSemRespostaCorreta` sem correta ou com duas corretas.
- [x] `FormatoQuestoes` lança `AlternativasRepetidas` para "Bola" e "bóla" na mesma questão.
- [x] As quatro herdam de `FormatoDeAtividade`, e cada formato é atendido por exatamente uma delas.

### `AtividadeService` (Jest, com repositórios falsos)

- [x] O cadastro escolhe a classe pelo formato e grava com o cuidador como autor.
- [x] O cadastro exclusivo lança `CriancaDaAtividadeInvalida` para criança não vinculada ao cuidador ou desativada.
- [x] O cadastro lança `ConteudoInvalido` para conteúdo desativado ou de outra escola.
- [x] A alteração por quem não é o autor lança `AtividadeDeOutroAutor`.
- [x] Em atividade realizada, mudar o formato ou as questões lança `AtividadeJaRealizada`, e mudar o título ou o status é aceito.
- [x] Deixar de fora uma questão existente lança `QuestaoNaoPodeSerRetirada`, e acrescentar uma questão é aceito.

### Rotas (Supertest, banco de teste)

- [x] Visitante recebe 401, e usuário sem o perfil Cuidador/pedagogo recebe 403 em todas as rotas.
- [x] `POST` cria uma atividade de cada formato, e `GET /:id` devolve as questões e alternativas em ordem.
- [x] `POST` de Questões com alternativas repetidas, sem correta ou com link `http://` em Vídeo responde 400 com a mensagem do documento.
- [x] `GET` lista 20 por página, só ativas por padrão, pesquisa título sem diferenciar acentos e filtra por conteúdo e formato.
- [x] Uma atividade exclusiva aparece para o cuidador da criança e para o autor, e não aparece para outro cuidador (404 no `GET /:id`).
- [x] `PUT` por outro cuidador responde 403.
- [x] `PUT` mudando as questões de uma atividade com realização responde 400.
- [x] `GET /opcoes` traz os conteúdos ativos e só as crianças ativas vinculadas ao cuidador.

### Tela (Playwright)

- [x] O cuidador cadastra uma atividade de Questões, com a resposta correta marcada, e a vê na lista.
- [x] Trocar o formato para Vídeo mostra o campo do link e esconde as questões.
- [x] O item "Atividades" aparece no menu do cuidador e não aparece para outros perfis.
