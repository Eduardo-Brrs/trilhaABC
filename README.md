# TrilhaABC

[![CI](https://github.com/Eduardo-Brrs/trilhaABC/actions/workflows/ci.yml/badge.svg?branch=master)](https://github.com/Eduardo-Brrs/trilhaABC/actions/workflows/ci.yml)

Plataforma de apoio educacional voltada ao reforço da alfabetização de crianças com Transtorno do Espectro Autista (TEA) fora do ambiente escolar. O sistema conecta a escola, os responsáveis e a criança, de modo que o conteúdo trabalhado em sala de aula seja complementado em casa de forma lúdica e balanceada.

Projeto acadêmico do 4º período (turma B) de Sistemas de Informação do Cesmac, das disciplinas de Programação Orientada a Objetos e de Banco de Dados.

![Tela inicial do gestor](docs/imagens/inicio.png)

## O problema

Hoje a criança com TEA frequenta a escola convencional, onde há profissionais capacitados e adaptações (inclusive em provas, mediante laudo médico). Ao voltar para casa, porém, o apoio fica a cargo de pais e mães que, em geral, não têm formação pedagógica e não sabem como reforçar o aprendizado, recorrendo a buscas soltas por material na internet.

## Público-alvo

O foco é a alfabetização de crianças pequenas com TEA, de 4 a 8 anos, da Pré-escola ao 3º ano do ensino fundamental: a Pré-escola trabalha a preparação para a alfabetização, o 1º e o 2º ano concentram a alfabetização formal e o 3º ano dá margem ao atraso comum em crianças com TEA. A criança não usa o sistema sozinha: o usuário em casa é o responsável, que opera o sistema inclusive durante as atividades, enquanto a criança responde apontando ou falando.

## Usuários

- **Gestor da escola** (dono, coordenação ou TI): cadastra os profissionais, as turmas, os responsáveis e as crianças e acompanha as atividades realizadas em casa.
- **Professor:** informa os conteúdos trabalhados com suas turmas (ex.: assunto da próxima prova) e acompanha as atividades das crianças dessas turmas.
- **Cuidador/pedagogo:** cadastra as atividades no catálogo da escola, escolhe as atividades das crianças vinculadas a ele, adaptando o conteúdo da turma, e acompanha o que foi feito em casa.
- **Responsável** (pai, mãe ou tutor): é quem opera o sistema em casa, inclusive durante as atividades da criança; escolhe em que momento trabalhar cada atividade e a realiza com ela, registrando como foi.
- **Criança com TEA:** realiza as atividades lúdicas acompanhada do responsável, respondendo apontando ou falando.

Um mesmo profissional pode ter mais de um perfil (por exemplo, Gestor e Professor).

## Funcionalidades

O documento de requisitos do grupo levanta 34 requisitos funcionais. Este MVP implementa 11, renumerados no [PRD](docs/prd/0001-trilhaabc.md):

| PRD | Original | Funcionalidade | Quem usa |
|---|---|---|---|
| RF-01 | RF15 | Login com e-mail e senha, logout e bloqueio após 5 tentativas | Todos |
| RF-02 | RF16 | Cadastro de profissional da escola, com um ou mais perfis | Gestor |
| RF-03 | RF17 | Cadastro de turma | Gestor |
| RF-04 | RF03 | Cadastro de responsável | Gestor |
| RF-05 | RF05 | Cadastro de criança | Gestor (o cuidador altera o nível de alfabetização) |
| RF-06 | RF07 | Cadastro de atividade: Texto, Questões, Dinâmica e Vídeo | Cuidador/pedagogo |
| RF-07 | RF10 | Conteúdo da turma, com assuntos pendentes | Professor |
| RF-08 | RF18 | Vinculação de atividades à criança | Cuidador/pedagogo |
| RF-09 | RF09 | Realização da atividade em casa, com feedback | Responsável |
| RF-10 | RF11 | Acompanhamento pela escola | Gestor, Professor e Cuidador/pedagogo |
| RF-11 | RF23 | Tela inicial por perfil, com avisos e atalhos | Todos |

A escola e o primeiro gestor são criados por script (`backend/seed.sql`).

## Telas

| | |
|---|---|
| ![Login](docs/imagens/login.png) **Login** | ![Crianças](docs/imagens/criancas.png) **Cadastro de crianças** |
| ![Cadastro de atividade](docs/imagens/cadastro-de-atividade.png) **Cadastro de atividade de Questões** | ![Atividade da criança](docs/imagens/atividade-da-crianca.png) **A criança fazendo a atividade, com o responsável** |
| ![Acompanhamento](docs/imagens/acompanhamento.png) **Acompanhamento pela escola** | ![Início](docs/imagens/inicio.png) **Tela inicial do gestor** |

A tela da atividade segue o RNF01 e o RNF02 do documento de requisitos: visual calmo, cores de baixa saturação, letras grandes, sem cronômetro, sem som ou vídeo automático e sem animações piscando.

## Onde entraria a IA

O documento de requisitos propõe um assistente de IA e recomendações por IA, que dependem de integrar um modelo de linguagem (LLM) externo. Elas ficaram fora deste MVP, mas o sistema já guarda os dados que usariam:

| Função (documento de requisitos) | Objetivo | Onde entraria | O que o MVP já tem | O que faltaria |
|---|---|---|---|---|
| **RF13 – Recomendações por IA** | "Exibir, em uma aba de recomendações, quais atividades vinculadas à criança a IA sugere realizar primeiro, com base no desempenho, nas últimas atividades realizadas e nos assuntos pendentes." | Tela **Realizar atividades** do responsável | As atividades vinculadas e não realizadas (RF-08); os acertos, o tempo, a atenção, o engajamento, o interesse e as observações de cada realização (RF-09); os assuntos pendentes e os conteúdos em andamento, já calculados no Acompanhamento e na tela inicial | Enviar esses dados ao LLM e ordenar a lista. Sem histórico, a regra do documento já basta: primeiro os assuntos pendentes, depois os conteúdos em andamento |
| **RF12 – Assistente de IA** | "Permitir que o responsável faça perguntas ao assistente de IA e receba respostas com atividades e materiais do catálogo da escola, para saber como ensinar a criança em casa." | Tela nova do responsável | O catálogo de atividades da escola, com conteúdo, formato e orientações ao responsável (RF-06) | A integração com o LLM, o histórico das conversas e as fontes confiáveis da escola (RF25), que exigem tabelas novas no banco |

Também ficaram para as próximas versões o autocadastro da escola validado pelo Código INEP (RF01) e o consentimento e os direitos do titular previstos na LGPD (RF20 a RF22).

## Programação orientada a objetos

O backend segue o modelo do professor (camadas com service), adaptado ao NestJS: o controller só recebe a requisição, o service concentra as regras de negócio e o repositório concentra o acesso ao banco. Os pilares aparecem assim:

| Pilar | Exemplo | Onde |
|---|---|---|
| **Abstração** | Contratos em classe abstrata: cada repositório e o `HashDeSenha`. O service conhece só o contrato, e não o TypeORM nem o bcrypt | [`crianca.repositorio.ts`](backend/src/criancas/crianca.repositorio.ts), [`hash-de-senha.ts`](backend/src/compartilhado/seguranca/hash-de-senha.ts) |
| **Encapsulamento** | `UsuarioAutenticado` guarda os dados em campos privados (`#`), só com leitura, e devolve os perfis como cópia | [`usuario-autenticado.ts`](backend/src/auth/usuario-autenticado.ts) |
| **Herança** | `CadastroDeUsuarioService` reúne o que o cadastro de profissional e o de responsável têm em comum; todas as exceções de domínio herdam de `ErroDeDominio` | [`cadastro-de-usuario.service.ts`](backend/src/usuarios/cadastro-de-usuario.service.ts), [`erro-de-dominio.ts`](backend/src/compartilhado/erros/erro-de-dominio.ts) |
| **Polimorfismo** | Hierarquias com uma subclasse por caso, chamadas pelo service sem `if` ou `switch`: regras de cada perfil, regras de desativação, quais crianças cada perfil vê, os quatro formatos de atividade e os quadros da tela inicial | [`regras-de-perfil/`](backend/src/usuarios/regras-de-perfil/), [`regras-de-desativacao/`](backend/src/usuarios/regras-de-desativacao/), [`visibilidade/`](backend/src/criancas/visibilidade/), [`formatos/`](backend/src/atividades/formatos/), [`quadros/`](backend/src/inicio/quadros/) |
| **Injeção de dependência** | O NestJS entrega aos services as implementações dos contratos e as listas das hierarquias polimórficas; nos testes, entram repositórios falsos no lugar dos reais | [`atividades.module.ts`](backend/src/atividades/atividades.module.ts), [`inicio.module.ts`](backend/src/inicio/inicio.module.ts) |

O exemplo mais completo é o `FormatoDeAtividade`: Texto, Questões, Dinâmica e Vídeo validam, normalizam e corrigem as respostas cada um do seu jeito, e um formato novo seria só uma classe a mais.

## Stack e arquitetura

- **Linguagem:** TypeScript.
- **Backend:** NestJS (API REST), com controller, service e repositório em classes.
- **Banco:** PostgreSQL, com TypeORM. Trigger, view, índice, contas e permissões ficam em migrations com SQL puro.
- **Frontend:** React + Vite, com React Router, TanStack Query, shadcn/ui e Tailwind.
- **Autenticação:** JWT em cookie httpOnly, com sessão guardada no servidor (expira após 30 minutos sem uso).
- **Testes:** Jest (unidade e services), Supertest (rotas da API) e Playwright (ponta a ponta das telas, com verificação de acessibilidade pelo axe).
- **CI:** GitHub Actions, com checagem de tipos, lint, formatação e todos os testes.
- **Repositório:** monorepo com npm workspaces (`backend/` e `frontend/`).

As regras de cada camada e os diagramas C4 (contexto, containers, componentes e classes) estão em [docs/arquitetura.md](docs/arquitetura.md). As decisões estão nos [ADRs](docs/adr/).

## Como rodar

### Requisitos

- Node.js 24 e npm.
- PostgreSQL 18, com o `psql` no PATH.

### Preparar o banco (uma vez por máquina)

1. Crie as contas e os bancos com o superusuário:

   ```
   psql -U postgres -f backend/preparar-banco.sql
   ```

2. Defina as senhas das contas, sem deixá-las no histórico do terminal:

   ```
   psql -U postgres
   \password trilha_admin
   \password trilha_app
   \password trilha_relatorio
   ```

3. Copie `.env.example` para `.env` e preencha as senhas.
4. Aplique as migrations e crie a escola, o primeiro gestor e as listas padrão (a senha do gestor é pedida pelo `\prompt`):

   ```
   npm run sql:aplicar -- up
   psql "<DATABASE_URL_ADMIN>" -f backend/seed.sql
   ```

### Instalar e verificar

```
npm ci
npx playwright install chromium   # uma vez por máquina
npm run typecheck
npm run lint
npm run format:check
npm test
npm run test:e2e                  # telas, com Playwright, no banco de teste
```

### Rodar o sistema

```
npm run dev -w backend    # API em http://localhost:3000
npm run dev -w frontend   # telas em http://localhost:5173
```

### SQL do banco

- `npm run sql:aplicar -- up` aplica as migrations SQL no banco de desenvolvimento (`down` desfaz; `--teste` usa o banco de teste).
- `npm run sql:entrega` gera o [docs/bd/trilhaabc.sql](docs/bd/trilhaabc.sql), o script único da entrega de Banco de Dados, sem comandos do psql.

## Documentação

- [PRD](docs/prd/0001-trilhaabc.md): o que o produto faz.
- [ADRs](docs/adr/): por que cada decisão estrutural foi tomada.
- [Specs](docs/specs/): como cada funcionalidade foi construída, com os testes de cada uma.
- [Arquitetura](docs/arquitetura.md): camadas, módulos e diagramas C4.
- [Guia visual](frontend/design.md): cores, tipografia e regras das telas.
- [Script do banco](docs/bd/trilhaabc.sql).
- [Registro de uso de IA](docs/ia/registro-de-uso.md): ferramentas, prompts e decisões do grupo no desenvolvimento.
- [Skills](.agents/skills/): modelos de PRD, ADR e spec usados na documentação.

## Equipe

- Eduardo Souza de Barros
- Pedro Victhor Monteiro Gomes de Oliveira
