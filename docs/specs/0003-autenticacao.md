# Spec 0003: Autenticação

- **Status:** Implementado
- **Requisitos:** RF-01, RNF-03 e RNF-04 do [PRD 0001](../prd/0001-trilhaabc.md)
- **Decisões:** [ADR 0007](../adr/0007-autenticacao-jwt.md), [ADR 0008](../adr/0008-testes-e-ci.md), [ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md), [ADR 0011](../adr/0011-guard-de-perfis.md), [ADR 0014](../adr/0014-regras-de-negocio-nos-services.md), [ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md), [ADR 0016](../adr/0016-dtos-com-class-validator.md)
- **Depende de:** [Spec 0002](0002-modelo-de-dados.md)

Esta spec implementa o login, o logout, a expiração da sessão, a troca da senha provisória no primeiro login, o Guard de sessão e de perfis e o menu por perfil. Ela usa as tabelas `usuario`, `profissional_perfil`, `responsavel`, `escola` e `sessao` da [Spec 0002](0002-modelo-de-dados.md), sem alterá-las.

A base é o RF15 do documento de requisitos, dentro do escopo do PRD: sem e-mail (no lugar do convite, a senha provisória definida pelo gestor), sem recuperação de senha, sem alteração da própria senha fora do primeiro login e sem o aceite de termos (RF20 do documento de requisitos).

## Pacotes novos (backend)

| Pacote | Uso |
|---|---|
| `@nestjs/jwt` | Gerar e conferir o JWT |
| `bcrypt` | Hash das senhas ([ADR 0007](../adr/0007-autenticacao-jwt.md)) |
| `cookie-parser` | Ler o cookie da sessão nas requisições |

O Playwright (`@playwright/test`) entra no projeto com esta spec, que cria as primeiras telas ([ADR 0008](../adr/0008-testes-e-ci.md)).

## Base visual do frontend

Esta spec cria as primeiras telas e aplica o [frontend/design.md](../../frontend/design.md), que vale para todas as telas:

| Item | O que muda |
|---|---|
| Cores | Bloco `:root` do `src/index.css` trocado pelo da seção 2.1, bloco `.dark` removido e tokens próprios acrescentados ao `@theme inline` |
| Fontes | `@fontsource-variable/geist` removido. Entram `@fontsource/lexend` (400 e 500) e `@fontsource/andika` (400), importados no `main.tsx` |
| Movimento | Regra de `prefers-reduced-motion` no `index.css` (seção 5) |
| Acessibilidade | `eslint-plugin-jsx-a11y-x` no lint do frontend (fork do `eslint-plugin-jsx-a11y` com suporte ao ESLint 10) e `@axe-core/playwright` nos testes ponta a ponta (seção 9) |
| Layout | Menu lateral fixo de 240px (seção 6.1), com os itens filtrados por perfil |

## Peças compartilhadas (`backend/src/compartilhado/`)

Ficam na pasta compartilhada porque as próximas specs também as usam.

### `ErroDeDominio` (`erros/erro-de-dominio.ts`)

- Classe abstrata que herda de `Error`. Toda exceção de domínio do sistema herda dela.
- Cada subclasse define a sua mensagem, com o texto do documento de requisitos.
- Não conhece HTTP. Quem a converte em resposta é o controller ou o Guard ([ADR 0015](../adr/0015-excecoes-convertidas-no-controller.md)).

### `HashDeSenha` (`seguranca/hash-de-senha.ts`)

Contrato declarado como classe abstrata, no mesmo padrão dos repositórios ([ADR 0010](../adr/0010-repositorios-com-classe-abstrata.md)). Os services dependem do contrato, nunca da implementação.

| Método | O que faz |
|---|---|
| `gerar(senha): Promise<string>` | Devolve o hash da senha |
| `comparar(senha, hash): Promise<boolean>` | Diz se a senha corresponde ao hash |

A implementação `BcryptHashDeSenha` herda do contrato, usa o `bcrypt` com custo 10 (o mesmo do seed) e é registrada como provedora de `HashDeSenha`.

### `ValidadorSenha` (`validacao/validador-senha.ts`)

Classe que implementa a interface `ValidatorConstraintInterface` do class-validator, usada nos DTOs pelo decorator `@Senha()`: de 8 a 72 caracteres, com pelo menos uma letra e um número (documento de requisitos, RF01, nota 7). A [Spec 0004](0004-profissionais.md) a reaproveita na senha provisória.

## `UsuarioAutenticado` (`auth/usuario-autenticado.ts`)

Classe que representa o usuário da requisição. O Guard a cria a partir da sessão, e os controllers a repassam aos services.

| Membro | Descrição |
|---|---|
| `id`, `escolaId`, `nome`, `deveTrocarSenha` | Campos privados, expostos apenas para leitura |
| `profissionalId`, `responsavelId` | Id do registro em `profissional` ou em `responsavel`, ou `null` quando o usuário não é um deles. Usados pelas regras das próximas specs (ex.: autor da atividade, crianças vinculadas) |
| `perfis` | Lista de `Perfil`, devolvida como cópia, para que ninguém altere os perfis de fora |
| `temPerfil(perfil): boolean` | Diz se o usuário tem o perfil |
| `temAlgumPerfil(perfis): boolean` | Diz se o usuário tem pelo menos um dos perfis |

`Perfil` é `'GESTOR' | 'PROFESSOR' | 'CUIDADOR' | 'RESPONSAVEL'`. Os três primeiros vêm de `profissional_perfil`, e `RESPONSAVEL` vale para o usuário que tem registro em `responsavel`.

## Exceções de domínio (`auth/excecoes/`)

Todas herdam de `ErroDeDominio`.

| Exceção | Mensagem (documento de requisitos) | Resposta HTTP |
|---|---|---|
| `CredenciaisInvalidas` | "E-mail ou senha incorretos" | 401 |
| `AcessoBloqueado` | "Acesso bloqueado temporariamente por excesso de tentativas. Tente novamente em 15 minutos" | 403 |
| `UsuarioDesativado` | "Seu acesso está desativado. Procure a gestão da escola" | 403 |
| `EscolaDesativada` | "O acesso desta escola está desativado. Procure a gestão da escola" | 403 |
| `SessaoInvalida` | Sem mensagem na tela: o frontend volta ao login | 401 |
| `TrocaDeSenhaObrigatoria` | Sem mensagem na tela: o frontend abre a troca de senha | 403 |
| `TrocaDeSenhaNaoPermitida` | Sem mensagem na tela: a troca só existe no primeiro login | 403 |
| `SenhasNaoConferem` | "Campo preenchido incorretamente" (RG01), no campo de confirmação | 400 |

## `UsuarioRepositorio` (`usuarios/`)

Contrato em classe abstrata, com a implementação `TypeOrmUsuarioRepositorio`.

| Método | O que consulta ou grava |
|---|---|
| `buscarPorEmail(email): Promise<Usuario \| null>` | Usuário pelo e-mail, já em minúsculas |
| `buscarPorId(id): Promise<Usuario \| null>` | Usuário pelo id |
| `emailEmUso(email, excetoUsuarioId?): Promise<boolean>` | Diz se outro usuário do sistema tem o e-mail. Usado pelos cadastros de profissional e de responsável |
| `buscarPerfis(usuarioId): Promise<{ perfis, profissionalId, responsavelId }>` | Perfis de `profissional_perfil` e `RESPONSAVEL` se houver registro em `responsavel`, com os ids desses registros |
| `registrarTentativas(id, tentativas, bloqueadoAte)` | Grava `tentativas_falhas` e `bloqueado_ate` |
| `alterarSenha(id, senhaHash)` | Grava o novo hash e `deve_trocar_senha = false` |

## `EscolaRepositorio` (`escolas/`)

Contrato em classe abstrata, com a implementação `TypeOrmEscolaRepositorio`.

| Método | O que consulta |
|---|---|
| `buscarPorId(id): Promise<Escola \| null>` | Escola pelo id, para conferir o status |

## `SessaoRepositorio` (`auth/`)

Contrato em classe abstrata, com a implementação `TypeOrmSessaoRepositorio`.

| Método | O que consulta ou grava |
|---|---|
| `criar(usuarioId): Promise<Sessao>` | Nova sessão |
| `buscarPorId(id): Promise<Sessao \| null>` | Sessão pelo id |
| `registrarUso(id, agora)` | Atualiza `ultimo_uso_em` |
| `revogar(id, agora)` | Grava `revogada_em` |
| `revogarTodasDoUsuario(usuarioId, agora, exceto?)` | Revoga as sessões abertas do usuário, menos a indicada em `exceto`. As specs de desativação (RF-02 e RF-04) também usam este método |

## `AutenticacaoService` (`auth/`)

Recebe `UsuarioRepositorio`, `EscolaRepositorio`, `SessaoRepositorio`, `HashDeSenha` e o `JwtService` por injeção de dependência.

| Método | Regra |
|---|---|
| `entrar(email, senha)` | Fluxo do login, descrito em Comportamento. Devolve o token e o `UsuarioAutenticado` |
| `sair(sessaoId)` | Revoga a sessão (RF-01.5) |
| `validarSessao(sessaoId)` | Usado pelo Guard a cada requisição. Lança `SessaoInvalida` se a sessão não existe, foi revogada ou não é usada há mais de 30 minutos (RF-01.6). Se o usuário ou a escola estiverem desativados, revoga a sessão e lança `SessaoInvalida` (RF-01.7). Caso contrário, registra o uso e devolve o `UsuarioAutenticado` |
| `trocarSenhaInicial(usuario, sessaoId, novaSenha, confirmacao)` | Lança `TrocaDeSenhaNaoPermitida` se o usuário não está com `deve_trocar_senha`. Lança `SenhasNaoConferem` se a confirmação for diferente. Grava o novo hash e revoga as outras sessões do usuário, mantendo a atual (RF-01.9) |

Constantes do service: `MAXIMO_TENTATIVAS = 5`, `MINUTOS_BLOQUEIO = 15` e `MINUTOS_INATIVIDADE = 30`.

## DTO

| DTO | Campo | Validação (RG01 e RG02 do documento de requisitos) |
|---|---|---|
| `EntrarDto` | `email` | Obrigatório, formato de e-mail, até 120 caracteres, sem espaços nas pontas e convertido para minúsculas |
| | `senha` | Obrigatória, de 1 a 72 caracteres |
| `TrocarSenhaInicialDto` | `novaSenha` | Obrigatória, `@Senha()` |
| | `confirmacao` | Obrigatória |

O formato completo da senha só é exigido na troca: no login, uma senha fora do formato é apenas uma senha errada.

## Guards e decorators (`auth/`)

Dois Guards globais, registrados uma única vez e executados nesta ordem ([ADR 0011](../adr/0011-guard-de-perfis.md)):

1. **`SessaoGuard`**: libera as rotas marcadas com `@Publico()`. Nas demais, lê o JWT do cookie, chama `validarSessao` e coloca o `UsuarioAutenticado` na requisição. Se o usuário está com `deve_trocar_senha` e a rota não tem `@LiberadoNaTrocaDeSenha()`, responde 403.
2. **`PerfisGuard`**: se a rota tem `@Perfis(...)`, responde 403 quando o usuário não tem nenhum dos perfis. Uma rota sem o decorator fica aberta a qualquer usuário autenticado.

| Decorator | Uso |
|---|---|
| `@Publico()` | Rota sem login (só o `POST /auth/login`) |
| `@LiberadoNaTrocaDeSenha()` | Rota que o usuário com senha provisória pode usar |
| `@Perfis(...perfis)` | Perfis exigidos pela rota |
| `@Usuario()` | Parâmetro do controller que recebe o `UsuarioAutenticado` |

## Token e cookie

- O JWT leva apenas o id da sessão. Ele não tem expiração própria: quem controla o tempo é a sessão no banco ([ADR 0007](../adr/0007-autenticacao-jwt.md)).
- O cookie se chama `sessao`, com `httpOnly`, `SameSite=Strict`, `path=/` e `secure` fora do desenvolvimento e dos testes. Ele não tem `Max-Age`, então o navegador o apaga ao fechar.

## Rotas da API (`/api/auth`)

| Método | Rota | Controller | Acesso | Resposta |
|---|---|---|---|---|
| `POST` | `/login` | `AutenticacaoController.entrar` | `@Publico()` | 200, com o cookie e `{ nome, perfis, deveTrocarSenha }` |
| `POST` | `/logout` | `AutenticacaoController.sair` | Autenticado, `@LiberadoNaTrocaDeSenha()` | 204, apagando o cookie |
| `GET` | `/eu` | `AutenticacaoController.eu` | Autenticado, `@LiberadoNaTrocaDeSenha()` | 200, com `{ nome, perfis, deveTrocarSenha }` |
| `POST` | `/trocar-senha-inicial` | `AutenticacaoController.trocarSenhaInicial` | Autenticado, `@LiberadoNaTrocaDeSenha()` | 204 |

O controller converte as exceções de domínio nas respostas HTTP da tabela de exceções, com a mensagem no corpo, e define e apaga o cookie.

## Comportamento

### Login (`entrar`)

1. Busca o usuário pelo e-mail. Se não existe, lança `CredenciaisInvalidas`.
2. Se `bloqueado_ate` está no futuro, lança `AcessoBloqueado`, mesmo com a senha certa (RF-01.3).
3. Se `bloqueado_ate` já passou, o bloqueio terminou: a contagem volta a zero antes de conferir a senha.
4. Se a senha está errada, soma 1 em `tentativas_falhas`. Na quinta tentativa errada seguida, grava `bloqueado_ate` para dali a 15 minutos e lança `AcessoBloqueado`. Nas anteriores, lança `CredenciaisInvalidas` (RF-01.2).
5. Com a senha certa, se o usuário está desativado, lança `UsuarioDesativado`. Se a escola está desativada, lança `EscolaDesativada` (RF-01.4). Essas mensagens só aparecem com a senha certa, para não revelar a quem não sabe a senha que o e-mail existe.
6. Com tudo certo, zera a contagem, cria a sessão, gera o JWT e devolve o usuário.

### Sessão a cada requisição

- Sem cookie, com JWT inválido ou com sessão revogada, expirada (mais de 30 minutos sem uso) ou de usuário ou escola desativados, a API responde 401, e o frontend volta à tela de login.
- A desativação é coberta de duas formas: o Guard confere o status do usuário e da escola em toda requisição (o que cobre a escola, desativada direto no banco), e os services de desativação das próximas specs revogam as sessões com `revogarTodasDoUsuario`.

### Primeiro login (RF-01.9)

- Após o login com `deveTrocarSenha = true`, o frontend abre a tela de troca de senha.
- Enquanto a senha não é trocada, a API recusa com 403 toda rota sem `@LiberadoNaTrocaDeSenha()`. Assim, a obrigação não depende só da tela.
- Ao trocar, o usuário segue para a tela inicial, e as suas outras sessões são encerradas.

### Telas (`frontend/`)

| Tela | Rota | Conteúdo |
|---|---|---|
| Login | `/login` | Protótipo "Tela 1 – Login" do RF15: E-mail e Senha (mascarada, com opção de mostrar), botão Entrar e o aviso "Após 5 tentativas erradas, o acesso é bloqueado por 15 minutos. A sessão expira após 30 minutos sem uso." Sem os links "Esqueci minha senha" e "Sou escola, quero me cadastrar", que estão fora do escopo |
| Troca de senha | `/trocar-senha` | Bloco "Definir nova senha" do protótipo "Tela 2": Nova senha e Confirmar nova senha, botão Salvar senha |
| Início | `/` | Layout com o nome do usuário, o menu e o botão Sair |

- Campos obrigatórios vazios mostram "Campo(s) obrigatório(s) não preenchido(s)", e campos fora do formato, "Campo preenchido incorretamente", destacando os campos (RG01). A mesma validação é repetida na API.
- As mensagens de erro do login vêm da API e são exibidas na tela.
- Toda rota, menos `/login`, exige sessão. Uma resposta 401 da API leva ao login.
- O menu mostra apenas os itens dos perfis do usuário (RF-01.8). Esta spec cria o menu e a regra, sem itens de funcionalidade: cada spec seguinte acrescenta o seu item ao ser implementada, e o menu nunca aponta para uma tela que não existe.

## Limites aceitos

- O login com um e-mail inexistente responde mais rápido que o login com senha errada, pois não roda o bcrypt. A diferença de tempo pode indicar se um e-mail está cadastrado.
- Duas tentativas erradas simultâneas do mesmo e-mail podem ser contadas como uma.

## Testes

### `AutenticacaoService` (Jest, com repositórios e `HashDeSenha` falsos)

- [x] Login com e-mail e senha certos devolve o token e o usuário com os perfis e zera a contagem.
- [x] Login com e-mail inexistente lança `CredenciaisInvalidas`.
- [x] Login com senha errada lança `CredenciaisInvalidas` e soma 1 na contagem.
- [x] A quinta tentativa errada seguida grava o bloqueio de 15 minutos e lança `AcessoBloqueado`.
- [x] Durante o bloqueio, até a senha certa lança `AcessoBloqueado`.
- [x] Passados os 15 minutos, a contagem recomeça: uma senha errada lança `CredenciaisInvalidas`, e a certa entra.
- [x] Usuário desativado com a senha certa lança `UsuarioDesativado`, e com a senha errada, `CredenciaisInvalidas`.
- [x] Escola desativada com a senha certa lança `EscolaDesativada`.
- [x] `validarSessao` lança `SessaoInvalida` para sessão inexistente, revogada ou sem uso há mais de 30 minutos, e registra o uso da sessão válida.
- [x] `validarSessao` revoga a sessão e lança `SessaoInvalida` quando o usuário ou a escola foram desativados.
- [x] `trocarSenhaInicial` grava o hash, desliga `deve_trocar_senha` e revoga as outras sessões, mantendo a atual.
- [x] `trocarSenhaInicial` lança `SenhasNaoConferem` com a confirmação diferente e `TrocaDeSenhaNaoPermitida` para quem não está com senha provisória.

### Peças compartilhadas (Jest)

- [x] `BcryptHashDeSenha` gera um hash que `comparar` aceita com a senha certa e recusa com a errada.
- [x] `ValidadorSenha` recusa senha sem letra, sem número, com menos de 8 e com mais de 72 caracteres.
- [x] `UsuarioAutenticado` responde `temPerfil` e `temAlgumPerfil`, e alterar a lista devolvida por `perfis` não muda os perfis do objeto.
- [x] Todas as exceções de `auth/excecoes/` herdam de `ErroDeDominio`.

### Rotas (Supertest, banco de teste)

- [x] `POST /api/auth/login` certo responde 200 com o cookie `httpOnly` e `SameSite=Strict`.
- [x] `POST /api/auth/login` responde 401 com "E-mail ou senha incorretos", 403 com a mensagem de bloqueio após 5 erros e 403 com as mensagens de usuário e de escola desativados.
- [x] `POST /api/auth/login` com campo vazio ou e-mail fora do formato responde 400.
- [x] `POST /api/auth/login` aceita o e-mail com maiúsculas e espaços nas pontas.
- [x] `GET /api/auth/eu` responde 401 sem cookie (visitante) e 200 com o próprio usuário (dono).
- [x] Depois do `POST /api/auth/logout`, o mesmo cookie responde 401.
- [x] Uma sessão sem uso há mais de 30 minutos responde 401.
- [x] Desativar o usuário ou a escola no banco faz a sessão aberta responder 401 na requisição seguinte.
- [x] Com senha provisória, uma rota sem `@LiberadoNaTrocaDeSenha()` responde 403, e `/eu`, `/logout` e `/trocar-senha-inicial` funcionam.
- [x] `POST /api/auth/trocar-senha-inicial` responde 204 e encerra a outra sessão do mesmo usuário, mantendo a atual. Com senha fora do formato, responde 400, e com a confirmação diferente, 400 com "Campo preenchido incorretamente".
- [x] Uma rota de teste com `@Perfis('GESTOR')` responde 403 para um usuário de outro perfil e 200 para o gestor.

### Telas (Playwright)

- [x] O login certo leva à tela inicial com o nome do usuário, e o botão Sair volta ao login.
- [x] O login errado mostra "E-mail ou senha incorretos".
- [x] O primeiro login leva à troca de senha e, depois de salvar, à tela inicial.
- [x] Acessar `/` sem sessão leva ao login.
- [x] As telas de login, de troca de senha e de início passam no `@axe-core/playwright` sem violações.
