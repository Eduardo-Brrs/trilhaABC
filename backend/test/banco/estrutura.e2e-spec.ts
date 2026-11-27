import { Client } from 'pg';
import { dataSource } from '../../src/data-source';
import { conectar } from './ajudantes';

// Spec 0002: as migrations criam todos os objetos, desfazem e refazem sem
// erro; as FKs usam RESTRICT; as entidades batem com as tabelas.

const TABELAS = [
  'alternativa',
  'atividade',
  'conteudo',
  'conteudo_turma',
  'crianca',
  'crianca_cuidador',
  'crianca_responsavel',
  'escola',
  'estado_crianca',
  'historico_nivel_crianca',
  'profissional',
  'profissional_perfil',
  'questao',
  'realizacao',
  'realizacao_resposta',
  'responsavel',
  'sessao',
  'turma',
  'usuario',
  'vinculo_atividade',
];

describe('Estrutura criada pelas migrations', () => {
  let cliente: Client;

  beforeAll(async () => {
    cliente = await conectar('admin');
    if (!dataSource.isInitialized) await dataSource.initialize();
  });

  afterAll(async () => {
    await cliente.end();
    await dataSource.destroy();
  });

  const linhas = async (sql: string): Promise<string[]> =>
    (await cliente.query<{ nome: string }>(sql)).rows.map((r) => r.nome);

  it('cria as extensões, a função f_unaccent e todas as tabelas', async () => {
    expect(
      await linhas(
        `SELECT extname AS nome FROM pg_extension WHERE extname IN ('unaccent', 'pgcrypto') ORDER BY 1`,
      ),
    ).toEqual(['pgcrypto', 'unaccent']);
    expect(
      await linhas(`SELECT proname AS nome FROM pg_proc WHERE proname = 'f_unaccent'`),
    ).toEqual(['f_unaccent']);
    expect(
      await linhas(
        `SELECT tablename AS nome FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migracoes' ORDER BY 1`,
      ),
    ).toEqual(TABELAS);
  });

  it('cria a trigger, a view e os índices', async () => {
    expect(await linhas(`SELECT tgname AS nome FROM pg_trigger WHERE NOT tgisinternal`)).toEqual([
      'trg_historico_nivel_crianca',
    ]);
    expect(
      await linhas(`SELECT viewname AS nome FROM pg_views WHERE schemaname = 'public'`),
    ).toEqual(['vw_acompanhamento']);
    const indices = await linhas(
      `SELECT indexname AS nome FROM pg_indexes WHERE schemaname = 'public'`,
    );
    expect(indices).toEqual(
      expect.arrayContaining([
        'ix_realizacao_crianca_concluida',
        'ux_usuario_email',
        'ix_crianca_turma',
        'ix_crianca_responsavel_responsavel',
        'ix_crianca_cuidador_profissional',
        'ix_conteudo_turma_turma',
        'ix_vinculo_atividade_atividade',
        'ix_vinculo_atividade_conteudo_turma',
        'ux_conteudo_nome',
        'ux_estado_crianca_nome',
        'ux_alternativa_texto',
        'ux_alternativa_correta',
      ]),
    );
  });

  it('todas as chaves estrangeiras usam ON DELETE RESTRICT, exceto o SET NULL do conteúdo da turma', async () => {
    const naoRestrict = await cliente.query<{ nome: string; regra: string }>(`
      SELECT conname AS nome, confdeltype::text AS regra
        FROM pg_constraint WHERE contype = 'f' AND confdeltype <> 'r'`);
    expect(naoRestrict.rows).toEqual([{ nome: 'fk_vinculo_conteudo_turma', regra: 'n' }]);
  });

  it('as entidades do TypeORM batem com as colunas do banco', async () => {
    const colunas = await cliente.query<{ tabela: string; coluna: string; nulo: string }>(`
      SELECT table_name AS tabela, column_name AS coluna, is_nullable AS nulo
        FROM information_schema.columns WHERE table_schema = 'public'`);
    const doBanco = new Map(colunas.rows.map((c) => [`${c.tabela}.${c.coluna}`, c.nulo === 'YES']));

    const entidades = dataSource.entityMetadatas.filter((m) => m.tableType !== 'view');
    expect(entidades.map((m) => m.tableName).sort()).toEqual(TABELAS);

    for (const meta of entidades) {
      const daEntidade = meta.columns.map((c) => `${meta.tableName}.${c.databaseName}`).sort();
      const daTabela = [...doBanco.keys()].filter((k) => k.startsWith(`${meta.tableName}.`)).sort();
      expect(daEntidade).toEqual(daTabela);
      for (const coluna of meta.columns) {
        expect([`${meta.tableName}.${coluna.databaseName}`, coluna.isNullable]).toEqual([
          `${meta.tableName}.${coluna.databaseName}`,
          doBanco.get(`${meta.tableName}.${coluna.databaseName}`),
        ]);
      }
    }
  });

  it('as migrations desfazem tudo e sobem de novo sem erro', async () => {
    for (let i = 0; i < dataSource.migrations.length; i++) {
      await dataSource.undoLastMigration();
    }
    expect(
      await linhas(
        `SELECT tablename AS nome FROM pg_tables WHERE schemaname = 'public' AND tablename <> 'migracoes'`,
      ),
    ).toEqual([]);

    const executadas = await dataSource.runMigrations();
    expect(executadas).toHaveLength(9);
  });
});
