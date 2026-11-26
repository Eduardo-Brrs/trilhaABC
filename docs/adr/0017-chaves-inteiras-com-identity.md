# ADR 0017: Chaves primárias inteiras com `GENERATED ALWAYS AS IDENTITY`

- **Status:** Proposto
- **Data:** 2026-11-25

## Contexto

Toda tabela precisa de uma chave primária. As opções eram UUID ou inteiro com autoincremento.

O UUID seria a escolha normal em um sistema em produção com dados sensíveis de crianças: os identificadores não são sequenciais, então ninguém consegue adivinhar o identificador de outro registro pela URL. Em troca, ocupa mais espaço e é menos legível.

Este projeto é um MVP acadêmico, e a estrutura do banco será apresentada e explicada na disciplina de Banco de Dados. Inteiros sequenciais são mais simples de ler nos exemplos, nas consultas e nas chaves estrangeiras.

No PostgreSQL, o autoincremento pode ser feito com `SERIAL` ou com `GENERATED ALWAYS AS IDENTITY`. O `SERIAL` é a forma antiga: cria uma sequence separada e aceita um identificador gravado à mão, o que pode dessincronizar a sequence. O `IDENTITY` é o padrão SQL, recomendado pelo PostgreSQL desde a versão 10.

## Decisão

As chaves primárias são do tipo `INTEGER GENERATED ALWAYS AS IDENTITY`. No TypeORM, são declaradas com `@PrimaryGeneratedColumn('identity')`.

## Consequências

- As tabelas, as chaves estrangeiras e os exemplos de SQL ficam simples de ler e de explicar.
- O banco impede que um identificador seja gravado à mão por engano.
- Os identificadores são previsíveis. A proteção contra acesso indevido depende inteiramente da verificação de acesso nos services ([ADR 0011](0011-guard-de-perfis.md) e [arquitetura](../arquitetura.md)).
- Uma versão em produção deve reavaliar esta decisão em um novo ADR, considerando UUID.
