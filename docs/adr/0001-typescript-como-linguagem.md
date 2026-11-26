# ADR 0001: TypeScript como linguagem orientada a objetos, com modo `strict`

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

A disciplina de POO exige uma linguagem orientada a objetos e avalia os pilares de POO com peso de 60% da nota. O projeto de referência do professor usa Python e Django, mas o plano de avaliação aceita outras linguagens, entre elas TypeScript. O frontend será em React, que o autor do projeto já domina.

No TypeScript, o rigor das verificações é definido no `tsconfig.json`. As opções consideradas foram:

- **`strict` nos dois projetos:** liga de uma vez verificações como `strictNullChecks` (tratar `null` e `undefined` explicitamente), `noImplicitAny` (todo parâmetro com tipo declarado), `strictPropertyInitialization` (toda propriedade de classe inicializada) e `useUnknownInCatchVariables` (o erro do `catch` tem tipo `unknown`).
- **Padrão de cada ferramenta:** o template React do Vite já vem com `strict`, mas o projeto gerado pelo NestJS costuma vir com parte dessas verificações desligadas, o que deixaria backend e frontend com rigores diferentes.
- **Sem `strict`:** o compilador fica permissivo, e erros de `null` e de tipos só aparecem em tempo de execução.
- **`strict` com verificações extras**, como `noUncheckedIndexedAccess`: mais rígido, com muito atrito para pouco ganho em um MVP com prazo curto.

## Decisão

Todo o sistema, backend e frontend, é escrito em TypeScript com a opção `"strict": true` no `tsconfig.json` dos dois projetos. Nenhuma verificação incluída no `strict` é desligada individualmente.

## Consequências

- Uma única linguagem no backend e no frontend, com tipos compartilháveis entre os dois.
- Classes, interfaces, modificadores de acesso e classes abstratas deixam explícitos os pilares de POO.
- Erros de `null`, `undefined` e de tipos aparecem na compilação, e não em tempo de execução.
- A falta de um registro precisa ser tratada no código. Isso combina com as exceções de domínio nos services, como `CriancaNaoEncontrada`.
- Há mais anotações de tipo e verificações de `null` a escrever, e o compilador reclama mais no início.
- O `strictPropertyInitialization` conflita com as entidades do TypeORM, que são preenchidas pelo ORM e não pelo construtor. Nesses casos, as propriedades são marcadas com `!` (ex.: `nome!: string`), uma garantia que o compilador não verifica.
- As regras e skills do professor específicas de Python e Django não valem como estão e precisam ser adaptadas.
- O framework do professor deixa de servir, e o backend exige outra escolha ([ADR 0002](0002-nestjs-em-camadas.md)).
