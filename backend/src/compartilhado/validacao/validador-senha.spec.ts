import { ValidadorSenha } from './validador-senha';

describe('ValidadorSenha', () => {
  const validador = new ValidadorSenha();

  it('aceita senha de 8 a 72 caracteres com letra e número', () => {
    expect(validador.validate('senha123')).toBe(true);
    expect(validador.validate('a1'.repeat(36))).toBe(true);
  });

  it('recusa senha sem letra, sem número, com menos de 8 e com mais de 72 caracteres', () => {
    expect(validador.validate('12345678')).toBe(false);
    expect(validador.validate('abcdefgh')).toBe(false);
    expect(validador.validate('abc1234')).toBe(false);
    expect(validador.validate('a1'.repeat(36) + 'a')).toBe(false);
  });
});
