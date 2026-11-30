import { BcryptHashDeSenha } from './bcrypt-hash-de-senha';
import { HashDeSenha } from './hash-de-senha';

describe('BcryptHashDeSenha', () => {
  const hash = new BcryptHashDeSenha();

  it('herda do contrato HashDeSenha', () => {
    expect(hash).toBeInstanceOf(HashDeSenha);
  });

  it('gera um hash que comparar aceita com a senha certa e recusa com a errada', async () => {
    const gerado = await hash.gerar('senha123');
    expect(gerado).not.toBe('senha123');
    await expect(hash.comparar('senha123', gerado)).resolves.toBe(true);
    await expect(hash.comparar('senha124', gerado)).resolves.toBe(false);
  });
});
