import { ValidadorCpf } from './validador-cpf';
import { ValidadorNomePessoa } from './validador-nome-pessoa';
import { ValidadorTelefone } from './validador-telefone';

describe('ValidadorCpf', () => {
  const v = new ValidadorCpf();

  it('aceita CPF válido com e sem máscara', () => {
    expect(v.validate('529.982.247-25')).toBe(true);
    expect(v.validate('52998224725')).toBe(true);
  });

  it('recusa dígito verificador errado, todos os dígitos iguais e tamanho errado', () => {
    expect(v.validate('529.982.247-24')).toBe(false);
    expect(v.validate('111.111.111-11')).toBe(false);
    expect(v.validate('5299822472')).toBe(false);
    expect(v.validate('529.982.24725')).toBe(false);
  });
});

describe('ValidadorTelefone', () => {
  const v = new ValidadorTelefone();

  it('aceita fixo e celular com DDD válido', () => {
    expect(v.validate('(82) 3221-1234')).toBe(true);
    expect(v.validate('(11) 98765-4321')).toBe(true);
  });

  it('recusa DDD inexistente e formato errado', () => {
    expect(v.validate('(20) 98765-4321')).toBe(false);
    expect(v.validate('82 98765-4321')).toBe(false);
    expect(v.validate('(82) 88765-43210')).toBe(false);
  });
});

describe('ValidadorNomePessoa', () => {
  const v = new ValidadorNomePessoa();

  it('aceita nome com acento, apóstrofo e hífen', () => {
    expect(v.validate('Ana Lúcia Melo')).toBe(true);
    expect(v.validate("Joana D'Arc")).toBe(true);
    expect(v.validate('Maria-Clara Souza')).toBe(true);
  });

  it('recusa nome sem sobrenome, com números e com menos de 3 caracteres', () => {
    expect(v.validate('Ana')).toBe(false);
    expect(v.validate('Ana Melo 2')).toBe(false);
    expect(v.validate('A')).toBe(false);
  });
});
