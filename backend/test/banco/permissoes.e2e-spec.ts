import { Client } from 'pg';
import { conectar, emTransacao, erroDe, valor } from './ajudantes';

// Spec 0002: contas e permissões. A trilha_app é testada conectada de
// verdade; a trilha_relatorio, pelos privilégios do catálogo.
const TABELAS_COM_DELETE = [
  'conteudo_turma',
  'crianca_cuidador',
  'profissional_perfil',
  'vinculo_atividade',
];

describe('Permissões das contas', () => {
  let app: Client;
  let admin: Client;

  beforeAll(async () => {
    app = await conectar('app');
    admin = await conectar('admin');
  });

  afterAll(async () => {
    await app.end();
    await admin.end();
  });

  it('a API conecta como trilha_app', async () => {
    expect(await valor<string>(app, 'SELECT current_user')).toBe('trilha_app');
  });

  it('a trilha_app não consegue criar nem alterar tabelas', async () => {
    await emTransacao(
      app,
      async () => {
        expect((await erroDe(app, 'CREATE TABLE intrusa (id int)'))?.code).toBe('42501');
        expect((await erroDe(app, 'ALTER TABLE escola ADD COLUMN x int'))?.code).toBe('42501');
        expect((await erroDe(app, 'DROP TABLE sessao'))?.code).toBe('42501');
      },
      false,
    );
  });

  it('a trilha_app lê, insere e altera dados, e lê a view', async () => {
    await emTransacao(
      app,
      async () => {
        expect(await erroDe(app, 'SELECT * FROM crianca')).toBeNull();
        expect(await erroDe(app, 'SELECT * FROM vw_acompanhamento')).toBeNull();
        expect(await erroDe(app, `UPDATE sessao SET revogada_em = now() WHERE false`)).toBeNull();
        expect(
          await erroDe(
            app,
            `INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, numero, sem_numero, bairro, uf, municipio, status)
                             VALUES ('91000001', 'Escola App', 'app@escola.br', '(82) 3000-0009', '57000-009', 'Rua', NULL, true, 'Centro', 'AL', 'Maceió', 'ATIVA')`,
          ),
        ).toBeNull();
      },
      false,
    );
  });

  it('a trilha_app não consegue inserir, alterar nem excluir registros do histórico', async () => {
    await emTransacao(
      app,
      async () => {
        expect(
          (
            await erroDe(
              app,
              `INSERT INTO historico_nivel_crianca (escola_id, crianca_id, nivel_anterior, nivel_novo, alterado_por) VALUES (1, 1, 'SILABICO', 'ALFABETICO', 1)`,
            )
          )?.code,
        ).toBe('42501');
        expect(
          (await erroDe(app, `UPDATE historico_nivel_crianca SET nivel_novo = 'SILABICO'`))?.code,
        ).toBe('42501');
        expect((await erroDe(app, `DELETE FROM historico_nivel_crianca`))?.code).toBe('42501');
        expect(await erroDe(app, `SELECT * FROM historico_nivel_crianca`)).toBeNull();
      },
      false,
    );
  });

  it('a trilha_app exclui apenas em conteudo_turma, vinculo_atividade, profissional_perfil e crianca_cuidador', async () => {
    const tabelas = await admin.query<{ tabela: string }>(
      `SELECT tablename AS tabela FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migracoes'`,
    );
    await emTransacao(
      app,
      async () => {
        for (const { tabela } of tabelas.rows) {
          const erro = await erroDe(app, `DELETE FROM ${tabela} WHERE false`);
          expect([tabela, erro?.code ?? 'permitido']).toEqual([
            tabela,
            TABELAS_COM_DELETE.includes(tabela) ? 'permitido' : '42501',
          ]);
        }
      },
      false,
    );
  });

  it('a alteração de nível feita pela trilha_app grava o histórico pela função da trigger', async () => {
    // A fixture é criada pela dona das tabelas e confirmada, para a trilha_app enxergar.
    await admin.query('BEGIN');
    try {
      await admin.query(FIXTURE_CONFIRMAVEL);
      await admin.query('COMMIT');
      await app.query('BEGIN');
      try {
        await app.query(
          `SELECT set_config('app.usuario_id', (SELECT id FROM usuario WHERE email = 'perm@a.br')::text, true)`,
        );
        await app.query(
          `UPDATE crianca SET nivel_alfabetizacao = 'ALFABETICO' WHERE nome = 'Permissao Teste'`,
        );
        expect(
          await valor<string>(
            app,
            `SELECT count(*) FROM historico_nivel_crianca h JOIN crianca c ON c.id = h.crianca_id WHERE c.nome = 'Permissao Teste'`,
          ),
        ).toBe('1');
      } finally {
        await app.query('ROLLBACK');
      }
    } finally {
      await admin.query(LIMPAR_FIXTURE_CONFIRMAVEL);
    }
  });

  it('a trilha_relatorio lê a view e não lê as tabelas', async () => {
    expect(
      await valor<boolean>(
        admin,
        `SELECT has_table_privilege('trilha_relatorio', 'vw_acompanhamento', 'SELECT')`,
      ),
    ).toBe(true);
    const tabelasLegiveis = await admin.query(`
      SELECT c.relname FROM pg_class c JOIN pg_namespace n ON n.oid = c.relnamespace
       WHERE n.nspname = 'public' AND c.relkind = 'r'
         AND has_table_privilege('trilha_relatorio', c.oid, 'SELECT')`);
    expect(tabelasLegiveis.rows).toEqual([]);
  });

  it('uma tabela criada por uma migration nova já tem SELECT, INSERT e UPDATE para a trilha_app, sem DELETE', async () => {
    await emTransacao(
      admin,
      async () => {
        await admin.query('CREATE TABLE tabela_futura (id int)');
        const privilegios = await admin.query(`
          SELECT has_table_privilege('trilha_app', 'tabela_futura', 'SELECT') AS select,
                 has_table_privilege('trilha_app', 'tabela_futura', 'INSERT') AS insert,
                 has_table_privilege('trilha_app', 'tabela_futura', 'UPDATE') AS update,
                 has_table_privilege('trilha_app', 'tabela_futura', 'DELETE') AS delete`);
        expect(privilegios.rows[0]).toEqual({
          select: true,
          insert: true,
          update: true,
          delete: false,
        });
      },
      false,
    );
  });
});

const FIXTURE_CONFIRMAVEL = `
  WITH e AS (
    INSERT INTO escola (codigo_inep, nome, email, telefone, cep, logradouro, numero, sem_numero, bairro, uf, municipio, status)
    VALUES ('92000001', 'Escola Permissao', 'perm@escola.br', '(82) 3000-0010', '57000-010', 'Rua', NULL, true, 'Centro', 'AL', 'Maceió', 'ATIVA')
    RETURNING id
  ), u AS (
    INSERT INTO usuario (escola_id, nome, email, telefone, senha_hash, status)
    SELECT id, 'Perm Cuidador', 'perm@a.br', '(82) 99999-0010', 'x', 'ATIVO' FROM e RETURNING id, escola_id
  ), p AS (
    INSERT INTO profissional (usuario_id, escola_id, cpf) SELECT id, escola_id, '11144477735' FROM u RETURNING id, escola_id
  ), t AS (
    INSERT INTO turma (escola_id, nome, serie, ano_letivo, professor_id, status)
    SELECT escola_id, 'Turma Perm', 'ANO_1', 2026, id, 'ATIVA' FROM p RETURNING id, escola_id
  )
  INSERT INTO crianca (escola_id, nome, data_nascimento, turma_id, nivel_alfabetizacao, status)
  SELECT escola_id, 'Permissao Teste', '2020-01-01', id, 'SILABICO', 'ATIVO' FROM t`;

const LIMPAR_FIXTURE_CONFIRMAVEL = `
  DELETE FROM historico_nivel_crianca WHERE crianca_id IN (SELECT id FROM crianca WHERE nome = 'Permissao Teste');
  DELETE FROM crianca WHERE nome = 'Permissao Teste';
  DELETE FROM turma WHERE nome = 'Turma Perm';
  DELETE FROM profissional WHERE usuario_id IN (SELECT id FROM usuario WHERE email = 'perm@a.br');
  DELETE FROM usuario WHERE email = 'perm@a.br';
  DELETE FROM escola WHERE codigo_inep = '92000001';`;
