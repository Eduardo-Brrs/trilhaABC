# ADR 0011: Verificação de perfis com Guard global e decorator

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O PRD define funções exclusivas de cada perfil (ex.: só o gestor cadastra turmas) e restringe o que cada usuário vê (ex.: o cuidador/pedagogo só vê as crianças vinculadas a ele). As opções eram verificar o perfil dentro de cada método de service ou declarar o perfil exigido na rota e verificá-lo antes de chegar ao controller, com um Guard do NestJS.

Um Guard pode ser aplicado controller por controller ou de forma global, a todas as rotas da API. Aplicado controller por controller, um controller novo em que o Guard for esquecido fica sem nenhuma verificação de perfil, e o erro não aparece até alguém acessar a rota indevidamente.

## Decisão

- Cada rota declara os perfis exigidos com um decorator próprio.
- Um Guard global, registrado uma única vez para toda a API, bloqueia a requisição com status 403 quando o usuário não tem nenhum dos perfis exigidos.
- O service continua verificando se o usuário tem direito ao objeto: a escola do usuário e o vínculo com a criança, a turma ou a atividade.

## Consequências

- Nenhuma rota escapa da verificação por esquecimento, pois o Guard vale para todas as rotas, inclusive as criadas depois.
- A regra de acesso por perfil fica visível na própria rota e não se repete em cada método de service.
- Rotas públicas, como o login, precisam ser marcadas explicitamente para o Guard liberá-las.
- O acesso fica dividido em dois lugares: o perfil no Guard e o direito ao objeto no service. Os testes precisam cobrir os dois.
- Uma rota sem o decorator de perfis fica aberta a qualquer usuário autenticado, então a falta do decorator precisa ser pega em revisão ou em teste.
