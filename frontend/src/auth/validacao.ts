// Validação de formato na tela, com as mensagens da RG01. Toda validação é
// repetida na API.
export const CAMPO_OBRIGATORIO = 'Campo(s) obrigatório(s) não preenchido(s)';
export const CAMPO_INCORRETO = 'Campo preenchido incorretamente';

export function emailValido(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 120;
}

/** De 8 a 72 caracteres, com pelo menos uma letra e um número. */
export function senhaValida(senha: string): boolean {
  return senha.length >= 8 && senha.length <= 72 && /\p{L}/u.test(senha) && /[0-9]/.test(senha);
}
