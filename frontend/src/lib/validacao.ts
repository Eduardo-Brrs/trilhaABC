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

/** RG03: de 3 a 120 caracteres, letras, espaço, apóstrofo e hífen, com sobrenome. */
export function nomePessoaValido(valor: string): boolean {
  const nome = valor.trim();
  if (nome.length < 3 || nome.length > 120 || !/^[\p{L}' -]+$/u.test(nome)) return false;
  return nome.split(/\s+/).filter((parte) => /\p{L}/u.test(parte)).length >= 2;
}

/** RG04: 11 dígitos, dígitos verificadores válidos e não todos iguais. */
export function cpfValido(valor: string): boolean {
  if (!/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(valor) && !/^\d{11}$/.test(valor)) return false;
  const d = valor.replace(/\D/g, '');
  if (/^(\d)\1{10}$/.test(d)) return false;
  const digito = (tamanho: number) => {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(d[i]) * (tamanho + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return digito(9) === Number(d[9]) && digito(10) === Number(d[10]);
}

const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43,
  44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77,
  79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

/** RG05: (XX) XXXX-XXXX ou (XX) 9XXXX-XXXX, com DDD brasileiro válido. */
export function telefoneValido(valor: string): boolean {
  const partes = /^\((\d{2})\) (9\d{4}|\d{4})-\d{4}$/.exec(valor);
  return partes !== null && DDDS.has(Number(partes[1]));
}
