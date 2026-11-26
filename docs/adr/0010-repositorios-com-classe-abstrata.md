# ADR 0010: Repositórios próprios com contrato em classe abstrata

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

Os services acessam o banco ([ADR 0002](0002-nestjs-em-camadas.md)). As opções eram injetar diretamente o `Repository` do TypeORM nos services ou criar repositórios próprios. Injetar o `Repository` do TypeORM é o padrão do NestJS e gera menos código, mas acopla os services ao TypeORM.

Com repositórios próprios, o contrato pode ser uma interface ou uma classe abstrata. Interfaces do TypeScript não existem depois da compilação, então o NestJS não consegue injetá-las sem um token (`Symbol`) e o decorator `@Inject` em cada uso. Uma classe abstrata continua existindo depois da compilação e serve como token sozinha.

## Decisão

Cada repositório tem um contrato declarado como classe abstrata, com os métodos de que os services precisam. A implementação com TypeORM herda do contrato e é registrada no módulo como provedora dele. Os services dependem apenas do contrato.

## Consequências

- Os services não conhecem o TypeORM e podem ser testados com implementações falsas do contrato.
- Abstração, herança e polimorfismo ficam visíveis em todos os módulos, o que ajuda a demonstrar os pilares de POO.
- Cada entidade ganha duas classes a mais (contrato e implementação), em um prazo curto.
- Recursos do TypeORM só ficam disponíveis aos services quando o contrato declara um método para eles.
