# ADR 0016: Validação da entrada com DTOs e class-validator

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O projeto de referência do professor ([labiv20262](https://github.com/own4rd/labiv20262)) usa forms para validar o formato da entrada e deixa nos services as regras que dependem do estado do sistema. O PRD exige que toda validação feita na tela seja repetida no servidor.

As opções eram DTOs em classes validados com `class-validator` pelo `ValidationPipe` do NestJS, ou esquemas Zod, que poderiam ser compartilhados com o frontend, mas são menos integrados ao NestJS e não são baseados em classes.

## Decisão

A entrada de cada rota é descrita por uma classe DTO, com o formato dos campos validado por decorators do `class-validator` e aplicado pelo `ValidationPipe`. Regras que dependem do estado do sistema, como CPF já cadastrado, ficam nos services.

## Consequências

- A divisão entre validação de formato e regra de negócio segue o modelo do professor, com os DTOs no papel dos forms.
- A validação é declarada em classes, o que combina com o restante do backend.
- As regras de formato não são compartilhadas com o frontend e precisam ser escritas também nos formulários das telas.
- Validações próprias, como o dígito verificador do CPF, exigem escrever decorators personalizados.
