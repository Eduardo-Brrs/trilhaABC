# ADR 0003: TypeORM, com o esquema e o SQL da disciplina de Banco de Dados em migrations

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O plano de avaliação de POO aceita ORM e cita TypeORM e Prisma como exemplos. No Prisma, o modelo de dados fica em um arquivo próprio, sem classes. A disciplina de Banco de Dados avalia o SQL de criação das estruturas: tabelas com as 4 integridades, trigger, índice, contas e permissões, e view.

O TypeORM oferece duas formas de criar o esquema: a sincronização automática (`synchronize`), que recria as tabelas a partir das entidades a cada execução, e as migrations, arquivos versionados com os comandos de criação e alteração. A sincronização é mais rápida no início, mas pode apagar colunas e dados sem aviso, e o SQL real só existiria quando as migrations fossem geradas no fim.

## Decisão

O acesso ao banco usa TypeORM, com entidades escritas como classes. O esquema é criado e alterado apenas por migrations versionadas, e a sincronização automática fica desligada em todos os ambientes. A trigger, a view, o índice e as contas e permissões são escritos em SQL puro dentro das migrations.

## Consequências

- O modelo de dados também demonstra POO, inclusive com herança entre entidades.
- O SQL entregue à disciplina de Banco de Dados é exatamente o que roda, e o mesmo esquema sobe no desenvolvimento e na CI.
- Cada mudança em uma entidade exige gerar e revisar uma migration.
- As migrations que criam contas e permissões precisam rodar com um usuário do banco com privilégio para isso.
- O TypeORM tem documentação irregular e tipagem de consultas menos rígida que a do Prisma.
