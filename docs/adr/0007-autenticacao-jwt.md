# ADR 0007: Autenticação com JWT, tabela de sessões e cookie httpOnly

- **Status:** Aceito
- **Data:** 2026-11-25

## Contexto

O PRD exige que a sessão expire após 30 minutos sem uso e seja encerrada no logout e na desativação do usuário. Um JWT puro não pode ser invalidado antes de expirar. Guardar o token em `localStorage` o expõe a qualquer falha de XSS. O documento de requisitos aceita bcrypt ou Argon2 para as senhas.

## Decisão

- O login emite um JWT com o identificador de uma sessão gravada no banco, com a data do último uso.
- A cada requisição, o backend confere se a sessão existe, não foi revogada e foi usada nos últimos 30 minutos, e atualiza o último uso.
- O logout e a desativação do usuário revogam as sessões no banco.
- O token é enviado ao navegador em cookie `httpOnly` com `SameSite=Strict`.
- As senhas são guardadas com bcrypt.

## Consequências

- Todos os casos de encerramento de sessão do PRD são atendidos.
- O JavaScript do frontend não lê o token.
- Cada requisição autenticada faz uma consulta e uma escrita na tabela de sessões.
- No desenvolvimento, o frontend acessa a API pelo proxy do Vite, para que o cookie funcione na mesma origem.
