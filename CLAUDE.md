# TrilhaABC

Projeto acadêmico (3AF, Cesmac): plataforma de apoio à alfabetização de crianças com TEA (4 a 8 anos) fora da escola, conectando escola, responsáveis e criança. A estrutura segue o modelo do professor de POO: <https://github.com/own4rd/labiv20262>.

# Ao iniciar e ao concluir

O projeto não depende da memória de uma conversa: o ponto em que paramos fica no repositório.

- **Ao iniciar** qualquer sessão, leia `docs/state.md` (trabalho em andamento, próximos passos e pendências) antes de propor qualquer coisa. Para o histórico de decisões, consulte `docs/ia/registro-de-uso.md`, os ADRs e as specs.
- **Ao concluir** uma etapa, atualize `docs/state.md`: retire o que foi resolvido e escreva o próximo passo de forma que uma sessão nova, sem esta conversa, saiba continuar. Atualize também o registro de uso de IA.
- O estado vai junto no commit da etapa, para ficar no GitHub e não só na máquina local.

# Fluxo obrigatório

Nenhuma implementação do sistema é feita sem que existam antes, nesta ordem:

1. **PRD** em `docs/prd/`: o que o produto faz.
2. **ADR** em `docs/adr/`: por que cada decisão estrutural foi tomada.
3. **Spec** em `docs/specs/`: como cada funcionalidade será construída.
4. Só então o **código**, com testes.

Se o pedido exigir código e faltar PRD, ADR ou spec que o cubra, pare e proponha o documento primeiro. Não implemente nada sem ordem explícita do usuário.

## Nada entra sem o usuário

Regra rígida. Na implementação do banco, entraram coisas que o usuário não pediu, e ele perdeu tempo revisando.

- Tudo o que entra no projeto (documento, spec, código, teste, campo, regra, validação, mensagem, tabela, dependência ou arquivo) precisa vir de uma decisão do usuário ou do documento de requisitos. Se não vier de nenhum dos dois, não entra.
- Isso vale também para extras que pareçam boa prática: melhorias, refatorações, validações a mais, campos "úteis" ou funcionalidades além da spec. Se algo parecer necessário, pergunte antes e explique o motivo; nunca acrescente por conta própria para perguntar depois.
- Na implementação, faça exatamente o que a spec diz. Se a spec estiver incompleta ou errada, pare e pergunte, em vez de completar sozinho.

## Como escrever os documentos

- Siga à risca os modelos do professor, que estão nas skills em `.agents/skills/` (`prd`, `adr`, `spec`): mesmas seções, mesmo cabeçalho, mesmo formato.
- Claude não decide o conteúdo dos documentos sozinho. Cada decisão vem do usuário, por perguntas ou por falas dele. Claude escreve o texto, aponta lacunas e conflitos e pergunta, mas não preenche lacunas por conta própria.

## Registro de uso de IA

- `docs/ia/registro-de-uso.md` documenta para os professores as ferramentas e modelos usados, o método, os prompts relevantes (literais), as decisões do grupo e as falhas da IA corrigidas pelo grupo.
- Mantenha-o atualizado: ao fim de cada etapa (documento, decisão de banco, implementação), acrescente os prompts que a definiram e qualquer falha da IA que o usuário corrigiu. Foi a base da seção de IA da entrega de Banco de Dados e serve também à de POO.

## Specs e implementação

- As specs são escritas junto com o usuário, como os ADRs: as decisões são dele, e o texto segue o modelo do professor.
- Várias specs podem ser escritas de uma vez, antes de qualquer implementação.
- Ao escrever e ao implementar uma spec, consulte sempre o documento de requisitos (`materiais/REQUISITOS_v16.docx`) além do PRD: o RF original, as regras de negócio, os RNFs, os campos, as mensagens e os protótipos. Se o documento e o PRD divergirem, aponte a divergência e pergunte ao usuário. Como `materiais/` não vai para o Git, se o arquivo não existir na máquina, avise o usuário antes de continuar.
- Escrever uma spec não autoriza implementá-la. Ao terminar as specs, Claude pergunta se o usuário quer implementar e espera. O usuário é quem ativa o modo de planejamento (plan mode) do Claude Code e pede a implementação, por exemplo: "implemente a spec 0001".
- Claude nunca começa a implementar uma spec fora do plan mode iniciado pelo usuário.

## Foco em POO: o usuário precisa dominar tudo

A entrega de Banco de Dados terminou em 2026-11-27. O foco agora é a disciplina de POO, que tem **apresentação** e cobra os conceitos de POO. O usuário quer entender tudo o que for feito, não só ter o código pronto. O jeito de trabalhar é o mesmo (PRD, ADR, spec e código, com as decisões do usuário), com mais atenção ao ensino:

- Ao propor ou implementar algo, explique qual conceito de POO está em jogo (encapsulamento, herança, polimorfismo, abstração, interfaces e classes abstratas, injeção de dependência, composição) e por que ele resolve o problema ali.
- Prefira soluções que mostrem os pilares de forma clara e defensável numa apresentação, sem complicar além do necessário.
- Depois de cada spec implementada, resuma o que foi feito em termos de POO: onde está cada pilar no código, com os arquivos, para servir de material de estudo e de roteiro da apresentação.
- Se o usuário perguntar "por quê", responda com o raciocínio e as alternativas, não só com a regra.

## Arquitetura obrigatória (critério de POO)

O professor de POO segue MVT com camada de service, e a organização do projeto é avaliada. As regras essenciais dele (`AGENTS.md` do modelo), adaptadas ao NestJS:

| Modelo do professor (Django) | TrilhaABC (NestJS) |
|---|---|
| MVT, com toda regra de negócio e consulta ao ORM nos services | Controller, service e repositório, com toda regra de negócio nos services e todo acesso ao banco nos repositórios |
| Toda view é uma classe que herda de `View` e implementa só os métodos HTTP necessários | Todo controller é uma classe que só recebe a requisição, chama o service e devolve a resposta |
| Mixins de acesso, como `LoginRequiredMixin` | Guard de sessão e de perfis (ADR 0011) |
| Services não recebem `request` nem retornam `HttpResponse` | Services não recebem `Request` nem `Response` e não lançam exceções HTTP; lançam exceções de domínio, que o controller converte (ADR 0015) |

- Antes de escrever ou alterar código, leia `docs/arquitetura.md` (regras completas de cada camada, nomes e organização em módulos) e a spec da funcionalidade.
- Antes de criar ou alterar qualquer tela, leia `frontend/design.md`, o guia visual obrigatório, e siga-o estritamente, inclusive as decisões da seção 12, que resolvem os conflitos com os protótipos e as specs. Dúvida ou conflito novo: pergunte ao usuário.
- Respeite a organização: um módulo por funcionalidade em `backend/src/<modulo>/`, com controller, service, DTOs, entidades, repositórios (contrato em classe abstrata e implementação TypeORM), exceções e testes.
- Código que fuja dessa arquitetura não entra, mesmo que funcione. Se uma regra parecer não caber nela, pergunte antes.

# Decisões

## Escopo: 11 requisitos

O documento de requisitos do grupo (`materiais/REQUISITOS_v16.docx`) levanta 34 RFs, mas só 11 serão implementados. No PRD eles são renumerados de RF-01 a RF-11, com o número original entre parênteses:

| PRD | Original | Funcionalidade |
|---|---|---|
| RF-01 | RF15 | Login (e-mail e senha, logout, bloqueio após 5 tentativas) |
| RF-02 | RF16 | Cadastro de profissional da escola, com perfis |
| RF-03 | RF17 | Cadastro de turma |
| RF-04 | RF03 | Cadastro de responsável |
| RF-05 | RF05 | Cadastro de criança |
| RF-06 | RF07 | Cadastro de atividade (Texto, Questões, Dinâmica e Vídeo) |
| RF-07 | RF10 | Conteúdo da turma |
| RF-08 | RF18 | Vinculação de atividades à criança |
| RF-09 | RF09 | Realização de atividade, com feedback |
| RF-10 | RF11 | Acompanhamento pela escola |
| RF-11 | RF23 | Tela inicial por perfil (enxuta, sem alterar o banco; incluída em 2026-11-30) |

A escola e o primeiro gestor são criados por seed ou script, sem autocadastro (o RF01 original fica fora do escopo). Assistente de IA, LGPD (RF20 a RF22) e os requisitos desejáveis também ficam fora.

## Stack

- Linguagem: **TypeScript**, a linguagem orientada a objetos escolhida para a disciplina de POO. O modelo do professor usa Python e Django, então as regras e skills dele específicas de Django não valem como estão e precisam ser adaptadas.
- Banco: **PostgreSQL** (no lugar do SQLite do modelo do professor).
- Stack decidida em 2026-11-25 e registrada nos ADRs 0001 a 0019:
  - Backend: **NestJS** (API), com controller, service e repositório em classes.
  - ORM: **TypeORM**, com entidades em classes. Trigger, view, índice e contas/permissões do banco ficam em migrations com SQL puro.
  - Frontend: **React + Vite**, como app separado que consome a API.
  - Testes: **Jest** (unidade e services), **Supertest** (rotas da API) e **Playwright** (ponta a ponta das telas).
  - Repositório: **monorepo**, com `backend/` e `frontend/` no mesmo repo, usando **npm workspaces**.
  - Autenticação: **JWT**. Para cumprir o RNF16 (expiração após 30 min sem uso e invalidação no logout, na troca de senha e na desativação), o servidor precisa guardar algum estado do token; o mecanismo é definido no ADR.
  - PostgreSQL de desenvolvimento: **instalado direto na máquina**. Na CI, o banco roda como serviço do próprio GitHub Actions.
- Frontend: o usuário domina React. Há a possibilidade de usar componentes prontos (ex.: shadcn/ui). Componentes e animações prontos precisam respeitar o RNF01 e o RNF02 do documento de requisitos: visual calmo, cores de baixa saturação, nenhum som ou vídeo automático e nenhuma animação piscando nas telas de atividade.
- Arquitetura: manter a ideia do modelo do professor, com camadas e regras de negócio concentradas em services que não conhecem HTTP. O detalhamento fica em `docs/arquitetura.md`, adaptado a TypeScript.

## Extras desejáveis (não obrigatórios para a nota)

- **Diagrama C4** (decidido): níveis de Contexto, Containers e Componentes, em Mermaid, dentro de `docs/arquitetura.md`. Feito depois dos ADRs da stack, pois os containers dependem dela.
- **Docker e deploy** (só no final, se sobrar tempo): Postgres via Docker Compose (o usuário quer aprender Docker) e deploy na Vercel para a apresentação. O backend NestJS e o Postgres de produção precisam de ADR próprio (serverless na Vercel ou outro host, como o Render; Postgres gerenciado, como o Neon, conferindo se aceita trigger, view, `CREATE ROLE` e `GRANT`). Sem deploy, a apresentação é local.
- **MCPs** (ferramentas de desenvolvimento, não fazem parte do sistema): a decisão fica em **um único ADR, "Uso de MCPs no desenvolvimento"**, escrito junto com os ADRs da stack. Ele lista todos os MCPs abaixo, com propósito, momento de entrada, restrições e custos. Cada MCP é ligado quando sua dependência existir (projeto React, telas rodando, banco criado), apenas adicionando a entrada prevista no ADR ao `.mcp.json` versionado. Um MCP fora dessa lista exige atualizar o ADR antes de ser ligado.

  | MCP | Quando ligar | Uso |
  |---|---|---|
  | Context7 | Junto com os ADRs da stack (primeiro a ser discutido) | Documentação atualizada de NestJS, TypeORM, React etc. |
  | shadcn/ui | Início do frontend | Gerar componentes de interface |
  | Playwright MCP | Quando existirem as primeiras telas | Conferir telas contra os protótipos e ajudar a escrever os testes ponta a ponta |
  | PostgreSQL | Opcional, depois do banco | Conferir trigger e view; somente leitura e somente no banco local |

  Os testes Playwright do projeto não dependem do MCP: rodam localmente e na CI como parte da stack.

# CI e commits

- Nenhum commit é feito sem a CI verde e sem todos os testes necessários escritos e passando.
- Antes de cada commit, rode localmente as mesmas verificações da CI (por exemplo, checagem de tipos, lint e testes) e só faça o commit se tudo passar.
- Toda funcionalidade nova ou alterada vem com os testes que cobrem os critérios da sua spec.
- Nunca pule hooks nem verificações para conseguir commitar.
- Exceção: commits que alteram apenas documentação (`docs/`, `CLAUDE.md`, `.agents/`, `README.md`, `.gitignore`), sem nenhum código, podem ser feitos sem CI. Assim que a CI existir, ela roda nesses commits também.

## Avaliação

- **POO** (entrega 2026-12-01), conforme o plano de avaliação (`materiais/AV03-1.pdf`):
  - Critérios: **pilares de POO 60%** ("compreende os pilares de POO"), complexidade das funcionalidades 20% ("7 funcionalidades ou complexidade envolvida"), conexão com banco de dados 10% ("compreende ORM/SQL") e apresentação 10%.
  - Mínimo de **7 funcionalidades plenamente operacionais**, cada uma com fluxo funcional completo, persistência em banco e regras de negócio implementadas.
  - Linguagem orientada a objetos (TypeScript está na lista) e persistência por SQL puro ou ORM (TypeORM está na lista).
  - Documentação em markdown em `docs/`: `prd.md` conforme mostrado em aula, arquivo de arquitetura do sistema, `specs/**.md` do que será desenvolvido e, se possível, as skills utilizadas.
  - Entrega: código-fonte em repositório **público** no GitHub e o script do banco de dados.
- **Banco de Dados** (entrega 2026-11-27): avalia só o SQL, com DDL que mantenha as 4 integridades, 1 trigger, 1 campo indexado, contas e permissões, e 1 view. A entrega em PDF ou txt informa o modelo de IA e os prompts usados.

## Repositório

- A pasta `materiais/` (documento de requisitos e PDFs dos professores) **não vai para o Git**.
- Branch principal: `master`.
