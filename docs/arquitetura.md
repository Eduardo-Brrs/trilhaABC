# Arquitetura

O backend é uma API em NestJS dividida em camadas, com as regras de negócio concentradas nos services ([ADR 0002](adr/0002-nestjs-em-camadas.md)). O frontend é uma aplicação React separada, que consome essa API ([ADR 0005](adr/0005-react-vite.md)). Os dois ficam no mesmo repositório ([ADR 0006](adr/0006-monorepo.md)).

## Fluxo de uma requisição

```mermaid
flowchart LR
    Requisicao([Requisição]) --> Guard
    Guard -->|verifica sessão e perfil| Controller
    Controller -->|valida a entrada| DTO
    Controller -->|chama| Service
    Service -->|usa o contrato| Repositorio[Repositório]
    Repositorio --> Entidade[Entidade / TypeORM]
    Entidade --> Banco[(PostgreSQL)]
    Service -->|exceção de domínio| Controller
    Controller --> Resposta([Resposta JSON])
```

## Módulos (`backend/src/<modulo>/`)

- O backend tem um módulo por funcionalidade, e cada módulo reúne o seu controller, service, DTOs, entidades, repositórios, exceções e testes.
- Código usado por vários módulos fica em uma pasta compartilhada, apenas quando de fato é usado por mais de um módulo.
- Profissionais e responsáveis ficam no mesmo módulo, `usuarios`, por serem os dois tipos de usuário do sistema.

## Nomes

- Termos do domínio em português e sufixos técnicos em inglês, como no modelo do professor: `CriancaService`, `CriancaController`, `CriancaRepositorio`, `CadastrarCriancaDto`.
- Classes em `PascalCase`, métodos e variáveis em `camelCase`, constantes em `UPPER_CASE`.

## Controllers

- Recebem a requisição, chamam o service e devolvem a resposta.
- Não contêm regra de negócio e não acessam repositórios nem o TypeORM.
- Capturam as exceções de domínio com `try/catch` e as convertem nas exceções HTTP do NestJS (ex.: `NotFoundException`), preservando a causa ([ADR 0015](adr/0015-excecoes-convertidas-no-controller.md)).
- Definem os perfis exigidos pela rota com o decorator de perfis, verificado por um Guard antes de chegar ao controller ([ADR 0011](adr/0011-guard-de-perfis.md)).
- Definem e apagam o cookie de sessão, pois isso depende da resposta HTTP ([ADR 0007](adr/0007-autenticacao-jwt.md)). A validação das credenciais e a criação da sessão ficam no service.

## DTOs

- São classes que descrevem a entrada de cada rota e validam o formato dos campos com `class-validator`, pelo `ValidationPipe` do NestJS ([ADR 0016](adr/0016-dtos-com-class-validator.md)).
- Regras que dependem do estado do sistema, como CPF já cadastrado, ficam no service.

## Services

- Toda regra de negócio fica aqui, incluindo as validações de negócio ([ADR 0014](adr/0014-regras-de-negocio-nos-services.md)).
- Regras que variam por tipo são escritas como uma classe abstrata com uma subclasse por variação. O service escolhe a classe e chama o método, sem `if` ou `switch` sobre o tipo.
- Recebem dados simples e o usuário autenticado, nunca objetos de requisição ou resposta HTTP.
- Verificam se o usuário tem direito ao objeto, e não apenas o perfil: a escola do usuário e o vínculo com a criança, a turma ou a atividade. Um objeto fora do alcance do usuário é tratado como não encontrado.
- Comunicam falhas por exceções de domínio, declaradas no próprio módulo, que o controller converte em respostas HTTP.
- Acessam o banco apenas pelos repositórios.

## Repositórios

- Cada repositório tem um contrato declarado como classe abstrata (ex.: `CriancaRepositorio`), com os métodos de que os services precisam ([ADR 0010](adr/0010-repositorios-com-classe-abstrata.md)).
- A implementação com TypeORM herda do contrato (ex.: `TypeOrmCriancaRepositorio extends CriancaRepositorio`) e é registrada no módulo como provedora do contrato.
- Os services dependem do contrato, nunca da implementação.
- Não contêm regra de negócio, apenas consultas e gravações.

## Entidades

- Definem campos, relacionamentos e metadados do TypeORM, sem regra de negócio.
- O esquema do banco é criado e alterado apenas por migrations ([ADR 0003](adr/0003-typeorm.md)).

## Banco de dados

- A trigger, a view, o índice e as contas e permissões são escritos em SQL puro dentro das migrations.
- Constraints do banco garantem as integridades de entidade, referencial, de domínio e definida pelo usuário, além das validações no código.

## Frontend (`frontend/`)

- As telas buscam e alteram dados pela API usando TanStack Query ([ADR 0012](adr/0012-tanstack-query.md)).
- O frontend não contém regra de negócio. Ele valida apenas o formato dos campos, e toda validação é repetida no backend.
- A interface usa componentes shadcn/ui com Tailwind ([ADR 0013](adr/0013-shadcn-ui-e-tailwind.md)), respeitando as regras de interface do PRD: visual calmo e, nas telas de atividade, nenhum som ou vídeo automático e nenhuma animação piscando.
- O estilo de todas as telas (cores, fontes, espaços, movimento, layout e acessibilidade) segue o [`frontend/design.md`](../frontend/design.md).

## Exemplos

Os trechos abaixo são do módulo de crianças, resumidos (`...` marca o que foi omitido).

Controller: recebe a requisição, chama o service e converte a exceção de domínio em resposta HTTP ([`crianca.controller.ts`](../backend/src/criancas/crianca.controller.ts)):

```typescript
function converter(erro: unknown): never {
  if (erro instanceof CriancaNaoEncontrada) throw new NotFoundException({ cause: erro });
  ...
  throw erro;
}

@Controller('criancas')
export class CriancaController {
  constructor(private readonly criancas: CriancaService) {}

  @Perfis('GESTOR', 'PROFESSOR', 'CUIDADOR', 'RESPONSAVEL')
  @Get(':id')
  async buscar(
    @Usuario() usuario: UsuarioAutenticado,
    @Param('id', ParseIntPipe) id: number,
  ): Promise<CriancaDetalhada> {
    try {
      return await this.criancas.buscar(usuario, id);
    } catch (erro) {
      converter(erro);
    }
  }
}
```

Service: depende dos contratos e da lista de visibilidades, recebidos por injeção de dependência, e lança exceção de domínio ([`crianca.service.ts`](../backend/src/criancas/crianca.service.ts)):

```typescript
@Injectable()
export class CriancaService {
  constructor(
    private readonly criancas: CriancaRepositorio,
    ...
    @Inject(VISIBILIDADES_DE_CRIANCAS) private readonly visibilidades: VisibilidadeDeCriancas[],
  ) {}

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<CriancaDetalhada> {
    const crianca = await this.criancas.buscarVisivel(usuario.escolaId, this.filtros(usuario), id);
    if (!crianca) throw new CriancaNaoEncontrada();
    return crianca;
  }

  private filtros(usuario: UsuarioAutenticado): FiltroDeVisibilidade[] {
    return this.visibilidades
      .filter((visibilidade) => usuario.temPerfil(visibilidade.perfil))
      .map((visibilidade) => visibilidade.filtro(usuario));
  }
}
```

Contrato e implementação do repositório ([`crianca.repositorio.ts`](../backend/src/criancas/crianca.repositorio.ts) e [`typeorm-crianca.repositorio.ts`](../backend/src/criancas/typeorm-crianca.repositorio.ts)):

```typescript
export abstract class CriancaRepositorio {
  abstract buscarVisivel(
    escolaId: number,
    visibilidade: FiltroDeVisibilidade[],
    id: number,
  ): Promise<CriancaDetalhada | null>;
  ...
}

@Injectable()
export class TypeOrmCriancaRepositorio extends CriancaRepositorio {
  constructor(@InjectDataSource() private readonly banco: DataSource) {
    super();
  }

  async buscarVisivel(...): Promise<CriancaDetalhada | null> {
    // consulta SQL pelo DataSource do TypeORM
  }
}
```

Registro no módulo: o contrato é a chave e a implementação TypeORM é o que o NestJS entrega ([`criancas.module.ts`](../backend/src/criancas/criancas.module.ts)):

```typescript
{ provide: CriancaRepositorio, useClass: TypeOrmCriancaRepositorio }
```

## Diagrama C4

O modelo C4 descreve o sistema em níveis de zoom, do mais geral ao mais detalhado. Cada nível responde a uma pergunta:

| Nível | Pergunta | Seção |
|---|---|---|
| 1. Contexto | Quem usa o sistema e com o que ele conversa? | [Contexto](#1-contexto) |
| 2. Containers | Quais aplicações e bancos formam o sistema? | [Containers](#2-containers) |
| 3. Componentes | Como a API se divide por dentro? | [Componentes da API](#3-componentes-da-api) |
| 4. Código | Como as classes se organizam? | [Classes](#4-classes) |

Os diagramas são escritos em Mermaid e aparecem desenhados no GitHub. No VS Code, a pré-visualização de Markdown precisa de uma extensão de Mermaid para desenhá-los.

### 1. Contexto

O sistema inteiro é uma caixa só. Em volta ficam as pessoas que o usam. Neste MVP, o TrilhaABC não depende de nenhum sistema externo: e-mail, consulta de CEP, base do INEP, conversão de texto em fala e LLM ficaram fora do escopo (o LLM no [ADR 0020](adr/0020-llm-fora-do-escopo.md)).

```mermaid
C4Context
    title TrilhaABC - Contexto
    Person(gestor, "Gestor da escola", "Cadastra profissionais, turmas, responsáveis e crianças e acompanha as atividades")
    Person(professor, "Professor", "Informa os conteúdos das turmas e acompanha as atividades")
    Person(cuidador, "Cuidador/pedagogo", "Cadastra atividades, vincula às crianças e acompanha")
    Person(responsavel, "Responsável", "Realiza as atividades com a criança em casa e registra como foi")
    Person(crianca, "Criança com TEA", "Faz as atividades acompanhada do responsável, apontando ou falando")
    Person(equipe, "Equipe da plataforma", "Sem telas: atua direto no banco")
    System(trilha, "TrilhaABC", "Apoio à alfabetização de crianças com TEA fora da escola")
    Rel(gestor, trilha, "Usa")
    Rel(professor, trilha, "Usa")
    Rel(cuidador, trilha, "Usa")
    Rel(responsavel, trilha, "Usa, inclusive durante as atividades")
    Rel(crianca, responsavel, "Responde à atividade junto com")
    Rel(equipe, trilha, "Cria a escola e o primeiro gestor")
```

A criança não tem seta para o sistema: ela não usa o TrilhaABC sozinha, e quem opera a tela é o responsável.

### 2. Containers

Abrindo a caixa do sistema: um container é algo que roda separado, como uma aplicação ou um banco de dados.

```mermaid
C4Container
    title TrilhaABC - Containers
    Person(usuario, "Usuário", "Gestor, professor, cuidador/pedagogo ou responsável")
    Person(equipe, "Equipe da plataforma", "Sem telas")
    System_Boundary(trilha, "TrilhaABC") {
        Container(front, "Frontend", "React, Vite", "Telas do sistema no navegador")
        Container(api, "API", "NestJS, TypeORM", "Regras de negócio, autenticação e acesso ao banco")
        ContainerDb(banco, "Banco de dados", "PostgreSQL", "Cadastros, atividades, realizações e sessões, com trigger, view e permissões")
    }
    Rel(usuario, front, "Usa", "Navegador")
    Rel(front, api, "Chama", "HTTP, JSON e cookie de sessão")
    Rel(api, banco, "Lê e grava", "SQL")
    Rel(equipe, banco, "Cria a escola e o primeiro gestor", "seed.sql")
```

### 3. Componentes da API

Abrindo a API: cada componente é um módulo NestJS em `backend/src/<modulo>/`, com controller, service e repositório. Todas as requisições passam primeiro pelos guards de sessão e de perfis, registrados para a aplicação inteira ([ADR 0011](adr/0011-guard-de-perfis.md)). Todos os módulos acessam o banco pelos seus repositórios; as setas para o banco foram omitidas para o diagrama não ficar ilegível.

```mermaid
C4Component
    title TrilhaABC - Componentes da API
    Container(front, "Frontend", "React, Vite", "Telas do sistema")
    ContainerDb(banco, "Banco de dados", "PostgreSQL")
    Container_Boundary(api, "API") {
        Component(guards, "Guards", "SessaoGuard e PerfisGuard", "Barram quem não tem sessão válida ou o perfil exigido pela rota")
        Component(auth, "Autenticação", "Módulo NestJS", "Login, logout, troca de senha e sessões (RF-01)")
        Component(usuarios, "Usuários", "Módulo NestJS", "Cadastro de profissionais com perfis e de responsáveis (RF-02 e RF-04)")
        Component(turmas, "Turmas", "Módulo NestJS", "Cadastro de turmas com o professor responsável (RF-03)")
        Component(criancas, "Crianças", "Módulo NestJS", "Cadastro de crianças e quem pode ver cada uma (RF-05)")
        Component(atividades, "Atividades", "Módulo NestJS", "Catálogo nos formatos Texto, Questões, Dinâmica e Vídeo (RF-06)")
        Component(conteudos, "Conteúdos da turma", "Módulo NestJS", "Conteúdos de cada turma, com a situação pelas datas (RF-07)")
        Component(vinculos, "Vínculos", "Módulo NestJS", "Escolha das atividades de cada criança (RF-08)")
        Component(realizacoes, "Realizações", "Módulo NestJS", "Realização em casa, acertos e feedback (RF-09)")
        Component(acompanhamento, "Acompanhamento", "Módulo NestJS", "Atividades e assuntos pendentes por criança (RF-10)")
        Component(inicio, "Início", "Módulo NestJS", "Quadros de avisos e atalhos por perfil (RF-11)")
    }
    Rel(front, guards, "Toda requisição passa por", "HTTP")
    Rel(guards, auth, "Valida a sessão com")
    Rel(auth, usuarios, "Busca o usuário e os perfis em")
    Rel(turmas, usuarios, "Confere o professor em")
    Rel(criancas, turmas, "Confere a turma em")
    Rel(criancas, usuarios, "Confere responsáveis e cuidadores em")
    Rel(vinculos, criancas, "Usa a visibilidade de")
    Rel(realizacoes, criancas, "Usa a visibilidade de")
    Rel(realizacoes, atividades, "Corrige as respostas com os formatos de")
    Rel(acompanhamento, criancas, "Usa a visibilidade de")
    Rel(inicio, banco, "Só lê")
    UpdateLayoutConfig($c4ShapeInRow="4", $c4BoundaryInRow="1")
```

As setas entre módulos mostram quem usa o quê: por exemplo, Vínculos, Realizações e Acompanhamento não repetem a regra de quais crianças cada perfil vê, e usam a do módulo Crianças.

### 4. Classes

O nível de código mostra as classes. Em vez de desenhar todas, que são centenas, os diagramas abaixo mostram as que explicam os pilares de POO do projeto. Todos os nomes, métodos e atributos são os do código.

**Como ler os diagramas de classes (UML):**

| Símbolo | Significado |
|---|---|
| `<<abstract>>` | Classe abstrata: não pode ser instanciada, só serve de base para as subclasses |
| Método em *itálico* | Abstrato: a subclasse é obrigada a implementar. Os atributos `perfil`, `formato` e `motivos` também são abstratos no código, mas o UML do Mermaid só marca métodos |
| `+` | Público |
| `#` | Protegido: só a própria classe e as subclasses usam |
| `-` | Privado: só a própria classe usa |
| Seta com triângulo vazio (`<\|--`) | Herança: a subclasse "é um" tipo da classe base |
| Seta tracejada com triângulo vazio (`<\|..`) | Implementação de um contrato |
| Seta com losango vazio (`o--`) | A classe recebe e guarda uma lista ou um objeto de outra (agregação) |
| Seta tracejada simples (`..>`) | A classe usa a outra |

#### 4.1. Formatos de atividade (polimorfismo e herança)

Cada formato de atividade valida e corrige do seu jeito. `AtividadeService` e `RealizacaoService` recebem a lista dos quatro formatos e escolhem o certo com `atende(formato)`, sem `if` nem `switch` no formato. `validarRespostas` e `contarAcertos` têm um comportamento padrão na classe base (recusar respostas e não contar acertos), que serve para Texto, Dinâmica e Vídeo; só `FormatoQuestoes` os sobrescreve.

```mermaid
classDiagram
    class FormatoDeAtividade {
        <<abstract>>
        +formato: Formato
        +validar(dados) void*
        +normalizar(dados) DadosDaAtividade*
        +validarRespostas(questoes, respostas) void
        +contarAcertos(questoes, respostas) Acertos
        +atende(formato) boolean
    }
    class FormatoTexto {
        +validar(dados) void
        +normalizar(dados) DadosDaAtividade
    }
    class FormatoQuestoes {
        +validar(dados) void
        +normalizar(dados) DadosDaAtividade
        +validarRespostas(questoes, respostas) void
        +contarAcertos(questoes, respostas) Acertos
    }
    class FormatoDinamica {
        +validar(dados) void
        +normalizar(dados) DadosDaAtividade
    }
    class FormatoVideo {
        +validar(dados) void
        +normalizar(dados) DadosDaAtividade
    }
    class AtividadeService
    class RealizacaoService
    FormatoDeAtividade <|-- FormatoTexto
    FormatoDeAtividade <|-- FormatoQuestoes
    FormatoDeAtividade <|-- FormatoDinamica
    FormatoDeAtividade <|-- FormatoVideo
    AtividadeService o-- FormatoDeAtividade : lista dos 4 formatos
    RealizacaoService o-- FormatoDeAtividade : lista dos 4 formatos
```

Código: [`atividades/formatos/`](../backend/src/atividades/formatos/).

#### 4.2. Quadros da tela inicial (polimorfismo)

Mesmo desenho dos formatos: uma classe abstrata, uma subclasse por perfil e um service que chama `montar` em cada quadro dos perfis do usuário. O repositório fica na classe base, `protected`, e as subclasses o recebem pelo construtor (`super(inicio)`).

```mermaid
classDiagram
    class QuadroDoPerfil {
        <<abstract>>
        +perfil: Perfil
        #inicio: InicioRepositorio
        +montar(usuario) Promise~Quadro~*
    }
    class QuadroGestor {
        +montar(usuario) Promise~Quadro~
    }
    class QuadroProfessor {
        +montar(usuario) Promise~Quadro~
    }
    class QuadroCuidador {
        +montar(usuario) Promise~Quadro~
    }
    class QuadroResponsavel {
        +montar(usuario) Promise~Quadro~
    }
    class InicioService {
        -quadrosDoPerfil: QuadroDoPerfil[]
        +quadros(usuario) Promise~Quadro[]~
    }
    class InicioRepositorio {
        <<abstract>>
    }
    QuadroDoPerfil <|-- QuadroGestor
    QuadroDoPerfil <|-- QuadroProfessor
    QuadroDoPerfil <|-- QuadroCuidador
    QuadroDoPerfil <|-- QuadroResponsavel
    InicioService o-- QuadroDoPerfil : lista dos 4 quadros
    QuadroDoPerfil ..> InicioRepositorio : consulta
```

Código: [`inicio/quadros/`](../backend/src/inicio/quadros/).

#### 4.3. Outras hierarquias polimórficas

As três seguem o mesmo padrão: classe abstrata, uma subclasse por caso e um service que recebe a lista pronta por injeção de dependência.

```mermaid
classDiagram
    class RegraDePerfil {
        <<abstract>>
        +perfil: PerfilProfissional
        #profissionais: ProfissionalRepositorio
        +verificarRetirada(contexto) Promise~void~*
        +aplicarRetirada(contexto) Promise~Substituicoes~*
    }
    RegraDePerfil <|-- RegraGestor
    RegraDePerfil <|-- RegraProfessor
    RegraDePerfil <|-- RegraCuidador
    ProfissionalService o-- RegraDePerfil : lista de regras

    class RegraDeDesativacao {
        <<abstract>>
        +motivos: MotivoDesativacaoResponsavel[]
        +verificar(contexto) ItemPendente[]*
        +atende(motivo) boolean
    }
    RegraDeDesativacao <|-- DesativacaoPadrao
    RegraDeDesativacao <|-- DesativacaoPorAlteracaoDeGuarda
    ResponsavelService o-- RegraDeDesativacao : lista de regras

    class VisibilidadeDeCriancas {
        <<abstract>>
        +perfil: Perfil
        +filtro(usuario) FiltroDeVisibilidade*
    }
    VisibilidadeDeCriancas <|-- VisibilidadeGestor
    VisibilidadeDeCriancas <|-- VisibilidadeProfessor
    VisibilidadeDeCriancas <|-- VisibilidadeCuidador
    VisibilidadeDeCriancas <|-- VisibilidadeResponsavel
    CriancaService o-- VisibilidadeDeCriancas : lista de visibilidades
```

- `RegraDePerfil`: o que acontece ao retirar um perfil de um profissional (por exemplo, a escola não pode ficar sem gestor ativo). Código: [`usuarios/regras-de-perfil/`](../backend/src/usuarios/regras-de-perfil/).
- `RegraDeDesativacao`: o que conferir ao desativar um responsável, conforme o motivo. Código: [`usuarios/regras-de-desativacao/`](../backend/src/usuarios/regras-de-desativacao/).
- `VisibilidadeDeCriancas`: quais crianças cada perfil enxerga. Também é usada por Vínculos, Realizações e Acompanhamento. Código: [`criancas/visibilidade/`](../backend/src/criancas/visibilidade/).

#### 4.4. Herança de comportamento comum

Aqui a herança reaproveita código, e não só define um contrato. `CadastroDeUsuarioService` guarda o que os cadastros de profissional e de responsável têm em comum, em métodos `protected`. `ErroDeDominio` é a base de todas as exceções de regra de negócio, que o controller converte em resposta HTTP ([ADR 0015](adr/0015-excecoes-convertidas-no-controller.md)).

```mermaid
classDiagram
    class CadastroDeUsuarioService {
        <<abstract>>
        #usuarios: UsuarioRepositorio
        #sessoes: SessaoRepositorio
        #hash: HashDeSenha
        #garantirEmailLivre(email, excetoUsuarioId) Promise~void~
        #gerarHashDaSenha(senha) Promise~string~
        #calcularAcesso(status, deveTrocarSenha) Acesso
        #ocultarCpf(cpf) string
    }
    class ProfissionalService {
        -profissionais: ProfissionalRepositorio
        -regras: RegraDePerfil[]
    }
    class ResponsavelService
    CadastroDeUsuarioService <|-- ProfissionalService
    CadastroDeUsuarioService <|-- ResponsavelService

    class Error
    class ErroDeDominio {
        <<abstract>>
    }
    Error <|-- ErroDeDominio
    ErroDeDominio <|-- CriancaNaoEncontrada
    ErroDeDominio <|-- EmailJaCadastrado
    ErroDeDominio <|-- RespostasInvalidas
```

`CriancaNaoEncontrada`, `EmailJaCadastrado` e `RespostasInvalidas` são três exemplos entre as exceções de cada módulo (pastas `excecoes/`). Código: [`cadastro-de-usuario.service.ts`](../backend/src/usuarios/cadastro-de-usuario.service.ts) e [`erro-de-dominio.ts`](../backend/src/compartilhado/erros/erro-de-dominio.ts).

#### 4.5. Contratos e implementações (abstração e injeção de dependência)

O service depende do contrato (classe abstrata), e não da implementação. O módulo NestJS decide qual implementação entregar: no sistema, a do TypeORM ou a do bcrypt; nos testes, uma classe falsa que herda do mesmo contrato ([ADR 0010](adr/0010-repositorios-com-classe-abstrata.md)).

```mermaid
classDiagram
    class CriancaRepositorio {
        <<abstract>>
        +listar(...)*
        +buscarVisivel(...)*
        +listarVisiveis(...)*
        +cadastrar(dados, usuarioId) Promise~number~*
        +alterar(id, dados, usuarioId) Promise~void~*
        +alterarNivel(id, nivel, usuarioId) Promise~void~*
    }
    class TypeOrmCriancaRepositorio
    class CriancasFalsas
    CriancaRepositorio <|-- TypeOrmCriancaRepositorio : no sistema
    CriancaRepositorio <|-- CriancasFalsas : nos testes
    CriancaService ..> CriancaRepositorio : depende só do contrato

    class HashDeSenha {
        <<abstract>>
        +gerar(senha) Promise~string~*
        +comparar(senha, hash) Promise~boolean~*
    }
    HashDeSenha <|-- BcryptHashDeSenha
    CadastroDeUsuarioService ..> HashDeSenha : depende só do contrato
```

Todos os repositórios do projeto seguem esse desenho (`<entidade>.repositorio.ts` e `typeorm-<entidade>.repositorio.ts`). O `CriancaRepositorio` aparece com parte dos métodos.

#### 4.6. Encapsulamento

`UsuarioAutenticado` representa o usuário da requisição. Os dados ficam em campos privados do JavaScript (`#`), que nem o TypeScript nem o código de fora conseguem acessar. Só há leitura, pelos `get`, e a lista de perfis sai como cópia, para ninguém alterar os perfis do objeto. As regras sobre perfis ficam em métodos.

```mermaid
classDiagram
    class UsuarioAutenticado {
        -#id: number
        -#escolaId: number
        -#nome: string
        -#deveTrocarSenha: boolean
        -#perfis: Perfil[]
        -#profissionalId: number
        -#responsavelId: number
        +constructor(dados)
        +get id() number
        +get escolaId() number
        +get nome() string
        +get deveTrocarSenha() boolean
        +get perfis() Perfil[]
        +get profissionalId() number
        +get responsavelId() number
        +temPerfil(perfil) boolean
        +temAlgumPerfil(perfis) boolean
    }
```

Código: [`auth/usuario-autenticado.ts`](../backend/src/auth/usuario-autenticado.ts).
