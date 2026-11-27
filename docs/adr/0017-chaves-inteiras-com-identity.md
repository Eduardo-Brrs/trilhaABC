# ADR 0017: Chaves primárias inteiras com `GENERATED ALWAYS AS IDENTITY`

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

Toda tabela precisa de uma chave primária. As opções eram UUID ou inteiro com autoincremento.

O UUID seria a escolha normal em um sistema em produção com dados sensíveis de crianças: os identificadores não são sequenciais, então ninguém consegue adivinhar o identificador de outro registro pela URL. Em troca, ocupa mais espaço e é menos legível.

Este projeto é um MVP acadêmico, e a estrutura do banco será apresentada e explicada na disciplina de Banco de Dados. Inteiros sequenciais são mais simples de ler nos exemplos, nas consultas e nas chaves estrangeiras.

No PostgreSQL, o autoincremento pode ser feito com `SERIAL` ou com `GENERATED ALWAYS AS IDENTITY`. O `SERIAL` é a forma antiga: cria uma sequence separada e aceita um identificador gravado à mão, o que pode dessincronizar a sequence. O `IDENTITY` é o padrão SQL, recomendado pelo PostgreSQL desde a versão 10.

Tabelas de ligação entre duas tabelas (relações N:N, como criança e responsável) podem usar a própria dupla de chaves estrangeiras como chave primária, o padrão para esse tipo de tabela, ou ganhar também uma coluna `IDENTITY` com `UNIQUE` na dupla. A coluna extra não seria usada por nenhuma consulta.

## Decisão

- As chaves primárias são do tipo `INTEGER GENERATED ALWAYS AS IDENTITY`. No TypeORM, são declaradas com `@PrimaryGeneratedColumn('identity', { generatedIdentity: 'ALWAYS' })`, pois sem essa opção o TypeORM usa `BY DEFAULT`, que aceita identificador gravado à mão.
- Única exceção: as tabelas de ligação (`profissional_perfil`, `crianca_responsavel` e `crianca_cuidador`) usam a dupla de colunas como chave primária composta (ex.: `PRIMARY KEY (crianca_id, responsavel_id)`). Todas as outras tabelas, inclusive as que têm relação 1:1 com outra, usam `IDENTITY`, com `UNIQUE` onde for preciso impedir repetição.

## Consequências

- As tabelas, as chaves estrangeiras e os exemplos de SQL ficam simples de ler e de explicar.
- O banco impede que um identificador seja gravado à mão por engano.
- Nas tabelas de ligação, a chave composta já impede que a mesma dupla seja gravada duas vezes, sem coluna extra.
- O projeto passa a ter dois padrões de chave primária, e cada tabela de ligação precisa ser identificada como tal na spec do modelo de dados.
- Os identificadores são previsíveis. A proteção contra acesso indevido depende inteiramente da verificação de acesso nos services ([ADR 0011](0011-guard-de-perfis.md) e [arquitetura](../arquitetura.md)).
- Uma versão em produção deve reavaliar esta decisão em um novo ADR, considerando UUID.
