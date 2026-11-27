import { join } from 'node:path';
import { Client } from 'pg';
import { conectar, rodarPsql } from './ajudantes';

// Spec 0002: o seed cria a escola, o gestor com senha em hash bcrypt de
// custo 10 e as listas padrão. A senha vem da variável senha_gestor ou,
// sem ela, do \prompt.
const SEED = join(__dirname, '..', '..', 'seed.sql');

const LIMPAR = `
  DELETE FROM profissional_perfil WHERE profissional_id IN (SELECT p.id FROM profissional p JOIN escola e ON e.id = p.escola_id WHERE e.codigo_inep = '27000001');
  DELETE FROM profissional WHERE escola_id IN (SELECT id FROM escola WHERE codigo_inep = '27000001');
  DELETE FROM usuario WHERE escola_id IN (SELECT id FROM escola WHERE codigo_inep = '27000001');
  DELETE FROM conteudo WHERE escola_id IN (SELECT id FROM escola WHERE codigo_inep = '27000001');
  DELETE FROM estado_crianca WHERE escola_id IN (SELECT id FROM escola WHERE codigo_inep = '27000001');
  DELETE FROM escola WHERE codigo_inep = '27000001';`;

describe('Seed', () => {
  let cliente: Client;

  beforeAll(async () => {
    cliente = await conectar('admin');
    await cliente.query(LIMPAR);
  });

  afterEach(async () => {
    await cliente.query(LIMPAR);
  });

  afterAll(async () => {
    await cliente.end();
  });

  const conferir = async (senha: string): Promise<void> => {
    const gestor = await cliente.query(
      `
      SELECT u.senha_hash LIKE '$2a$10$%' AS custo_10, u.senha_hash = crypt($1, u.senha_hash) AS senha_confere,
             u.deve_trocar_senha, pp.perfil
        FROM usuario u
        JOIN profissional p ON p.usuario_id = u.id
        JOIN profissional_perfil pp ON pp.profissional_id = p.id
        JOIN escola e ON e.id = u.escola_id
       WHERE e.codigo_inep = '27000001'`,
      [senha],
    );
    expect(gestor.rows).toEqual([
      { custo_10: true, senha_confere: true, deve_trocar_senha: true, perfil: 'GESTOR' },
    ]);

    const listas = await cliente.query(`
      SELECT (SELECT count(*) FROM conteudo c WHERE c.escola_id = e.id)::int AS conteudos,
             (SELECT count(*) FROM estado_crianca s WHERE s.escola_id = e.id)::int AS estados
        FROM escola e WHERE e.codigo_inep = '27000001' AND e.status = 'ATIVA'`);
    expect(listas.rows).toEqual([{ conteudos: 8, estados: 5 }]);
  };

  it('recebe a senha pela variável senha_gestor', async () => {
    const resultado = rodarPsql(['-v', 'senha_gestor=Variavel2026', '-f', SEED]);
    expect(resultado.stderr).toBe('');
    expect(resultado.status).toBe(0);
    await conferir('Variavel2026');
  });

  it('sem a variável, pede a senha com \\prompt em vez de dar erro de sintaxe', async () => {
    const resultado = rodarPsql(['-f', SEED], 'Prompt2026\n');
    expect(resultado.status).toBe(0);
    await conferir('Prompt2026');
  });
});
