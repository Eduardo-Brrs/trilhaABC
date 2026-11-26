# ADR 0014: Regras de negócio na camada de service, organizadas em classes

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O projeto de referência do professor ([labiv20262](https://github.com/own4rd/labiv20262)) define, no ADR 0001 e no `arquitetura.md` dele, que toda regra de negócio fica na camada de service e que os models contêm apenas campos, relacionamentos e metadados.

A alternativa considerada era dividir as regras entre services e entidades com comportamento: os services orquestrariam (buscar, verificar permissão e gravar), e as regras de um único objeto ficariam nele, como `Atividade.corrigir(respostas)` ou um CPF como classe que se valida. Essa opção mostraria mais POO nas entidades, mas se afastaria do modelo do professor.

Seguir o modelo do professor com um único service por funcionalidade levaria a código procedural: regras que variam por tipo, como as do formato da atividade (Texto, Questões, Dinâmica e Vídeo), virariam cadeias de `if` ou `switch` dentro do service. Os pilares de POO valem 60% da nota da disciplina.

## Decisão

- Toda regra de negócio fica na camada de service, como no modelo do professor. As entidades contêm apenas campos, relacionamentos e metadados do TypeORM.
- A camada de service não se limita a uma classe por funcionalidade. Regras que variam por tipo são escritas como hierarquias de classes, com uma classe abstrata e uma subclasse por variação, e o service escolhe a classe e chama o método, sem `if` ou `switch` sobre o tipo.
- As classes de cada caso são definidas na spec da funcionalidade.

## Consequências

- O projeto segue a regra de arquitetura do professor, e todas as regras ficam na camada de service, fáceis de encontrar e de testar sem HTTP.
- Abstração, herança e polimorfismo aparecem também nas regras do domínio, e não apenas na infraestrutura ([ADR 0010](0010-repositorios-com-classe-abstrata.md)).
- As entidades não protegem os próprios dados, então o encapsulamento das regras depende de toda gravação passar pelos services.
- Há mais classes a criar e a explicar do que em um service único.
