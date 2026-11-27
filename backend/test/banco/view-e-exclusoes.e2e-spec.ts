import { Client } from 'pg';
import { conectar, emTransacao, erroDe, valor } from './ajudantes';

// Spec 0002: view vw_acompanhamento e as regras de exclusão.
describe('View de acompanhamento e exclusões', () => {
  let cliente: Client;

  beforeAll(async () => {
    cliente = await conectar('admin');
  });

  afterAll(async () => {
    await cliente.end();
  });

  it('a view mostra uma atividade concluída e uma não concluída, com tempo e acertos calculados', async () => {
    await emTransacao(cliente, async () => {
      const linhas = await cliente.query(`
        SELECT atividade_titulo, situacao, tempo::text AS tempo, acertos::int AS acertos,
               total_questoes::int AS total_questoes, registrado_por_nome, estado_antes, estado_depois
          FROM vw_acompanhamento WHERE crianca_id = pg_temp.f('criancaA') ORDER BY atividade_titulo`);
      expect(linhas.rows).toEqual([
        {
          atividade_titulo: 'Letras A',
          situacao: 'CONCLUIDA',
          tempo: '00:07:00',
          acertos: 1,
          total_questoes: 2,
          registrado_por_nome: 'Rita Responsável',
          estado_antes: 'Agitada',
          estado_depois: 'Calma',
        },
        {
          atividade_titulo: 'Texto B',
          situacao: 'NAO_CONCLUIDA',
          tempo: null,
          acertos: null,
          total_questoes: null,
          registrado_por_nome: null,
          estado_antes: null,
          estado_depois: null,
        },
      ]);
    });
  });

  it('excluir um conteúdo da turma mantém os vínculos, com conteudo_turma_id nulo (RF-07.7)', async () => {
    await emTransacao(cliente, async () => {
      await cliente.query(`DELETE FROM conteudo_turma WHERE id = pg_temp.f('ctA')`);
      expect(
        await valor<string>(
          cliente,
          `SELECT count(*) FROM vinculo_atividade WHERE crianca_id = pg_temp.f('criancaA') AND conteudo_turma_id IS NULL`,
        ),
      ).toBe('2');
    });
  });

  it('um vínculo com realização não pode ser removido (RF-08.4)', async () => {
    await emTransacao(cliente, async () => {
      const erro = await erroDe(
        cliente,
        `DELETE FROM vinculo_atividade WHERE id = pg_temp.f('vQ')`,
      );
      expect(erro?.constraint).toBe('fk_realizacao_vinculo');
    });
  });

  it('um vínculo sem realização pode ser removido', async () => {
    await emTransacao(cliente, async () => {
      expect(
        await erroDe(cliente, `DELETE FROM vinculo_atividade WHERE id = pg_temp.f('vT')`),
      ).toBeNull();
    });
  });
});
