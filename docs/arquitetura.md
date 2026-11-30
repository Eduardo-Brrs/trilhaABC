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

Leitura, com a exceção de domínio convertida em resposta HTTP:

```typescript
@Controller('criancas')
export class CriancaController {
  constructor(private readonly criancaService: CriancaService) {}

  @Get(':id')
  @Perfis(Perfil.GESTOR, Perfil.PROFESSOR, Perfil.CUIDADOR)
  async obter(@Param('id') id: string, @UsuarioAtual() usuario: Usuario) {
    try {
      return await this.criancaService.obter(id, usuario);
    } catch (erro) {
      if (erro instanceof CriancaNaoEncontrada) {
        throw new NotFoundException({ cause: erro });
      }
      throw erro;
    }
  }
}
```

Service dependendo do contrato do repositório:

```typescript
@Injectable()
export class CriancaService {
  constructor(private readonly criancas: CriancaRepositorio) {}

  async obter(id: string, usuario: Usuario): Promise<Crianca> {
    const crianca = await this.criancas.buscarVisivelPara(id, usuario);
    if (crianca === null) {
      throw new CriancaNaoEncontrada(id);
    }
    return crianca;
  }
}
```

Contrato e implementação do repositório:

```typescript
export abstract class CriancaRepositorio {
  abstract buscarVisivelPara(id: string, usuario: Usuario): Promise<Crianca | null>;
}

@Injectable()
export class TypeOrmCriancaRepositorio extends CriancaRepositorio {
  // consultas com TypeORM
}
```

## Diagrama C4

### Contexto

```mermaid
C4Context
    title TrilhaABC - Contexto
    Person(gestor, "Gestor da escola", "Cadastra profissionais, turmas, responsáveis e crianças")
    Person(professor, "Professor", "Informa os conteúdos das turmas")
    Person(cuidador, "Cuidador/pedagogo", "Cadastra e vincula atividades")
    Person(responsavel, "Responsável", "Realiza as atividades com a criança em casa")
    Person(equipe, "Equipe da plataforma", "Sem telas: atua direto no banco")
    System(trilha, "TrilhaABC", "Apoio à alfabetização de crianças com TEA")
    Rel(gestor, trilha, "Usa")
    Rel(professor, trilha, "Usa")
    Rel(cuidador, trilha, "Usa")
    Rel(responsavel, trilha, "Usa")
    Rel(equipe, trilha, "Cria a escola e o primeiro gestor")
```

### Containers

```mermaid
C4Container
    title TrilhaABC - Containers
    Person(usuario, "Usuário", "Gestor, professor, cuidador/pedagogo ou responsável")
    Person(equipe, "Equipe da plataforma", "Sem telas")
    System_Boundary(trilha, "TrilhaABC") {
        Container(front, "Frontend", "React, Vite", "Telas do sistema no navegador")
        Container(api, "API", "NestJS, TypeORM", "Regras de negócio e autenticação")
        ContainerDb(banco, "Banco de dados", "PostgreSQL", "Cadastros, atividades, realizações e sessões")
    }
    Rel(usuario, front, "Usa", "HTTPS")
    Rel(front, api, "Chama", "JSON, cookie de sessão")
    Rel(api, banco, "Lê e grava", "SQL")
    Rel(equipe, banco, "Cria a escola e o primeiro gestor", "SQL")
```

### Componentes da API

```mermaid
C4Component
    title TrilhaABC - Componentes da API
    Container(front, "Frontend", "React, Vite")
    ContainerDb(banco, "Banco de dados", "PostgreSQL")
    Container_Boundary(api, "API") {
        Component(auth, "Autenticação", "Módulo NestJS", "Login, logout, sessões e perfis (RF-01)")
        Component(usuarios, "Usuários", "Módulo NestJS", "Profissionais e responsáveis (RF-02 e RF-04)")
        Component(turmas, "Turmas", "Módulo NestJS", "RF-03")
        Component(criancas, "Crianças", "Módulo NestJS", "RF-05")
        Component(atividades, "Atividades", "Módulo NestJS", "RF-06")
        Component(conteudos, "Conteúdos da turma", "Módulo NestJS", "RF-07")
        Component(vinculos, "Vínculos", "Módulo NestJS", "RF-08")
        Component(realizacoes, "Realizações", "Módulo NestJS", "RF-09")
        Component(acompanhamento, "Acompanhamento", "Módulo NestJS", "RF-10")
    }
    Rel(front, auth, "Chama")
    Rel(front, criancas, "Chama")
    Rel(front, realizacoes, "Chama")
    Rel(criancas, banco, "Lê e grava")
    Rel(realizacoes, banco, "Lê e grava")
    Rel(acompanhamento, banco, "Lê")
```
