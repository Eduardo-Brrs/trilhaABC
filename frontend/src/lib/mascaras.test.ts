import { mascararCpf, mascararTelefone } from './mascaras';
import { cpfValido, nomePessoaValido, telefoneValido } from './validacao';

describe('máscaras', () => {
  it('formata o CPF enquanto o usuário digita', () => {
    expect(mascararCpf('529')).toBe('529');
    expect(mascararCpf('5299822')).toBe('529.982.2');
    expect(mascararCpf('52998224725')).toBe('529.982.247-25');
    expect(mascararCpf('529.982.247-2599')).toBe('529.982.247-25');
  });

  it('formata telefone fixo e celular', () => {
    expect(mascararTelefone('82')).toBe('(82');
    expect(mascararTelefone('8232211234')).toBe('(82) 3221-1234');
    expect(mascararTelefone('82987654321')).toBe('(82) 98765-4321');
  });
});

describe('validações da tela', () => {
  it('confere CPF, telefone e nome como a API', () => {
    expect(cpfValido('529.982.247-25')).toBe(true);
    expect(cpfValido('529.982.247-24')).toBe(false);
    expect(telefoneValido('(82) 98765-4321')).toBe(true);
    expect(telefoneValido('(20) 98765-4321')).toBe(false);
    expect(nomePessoaValido('Ana Lúcia')).toBe(true);
    expect(nomePessoaValido('Ana')).toBe(false);
  });
});
