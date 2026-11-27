import { Client } from 'pg';
import { conectar, emTransacao, erroDe, valor } from './ajudantes';

// Spec 0002: trigger trg_historico_nivel_crianca (RF-05.7).
describe('Trigger do histórico do nível de alfabetização', () => {
  let cliente: Client;

  beforeEach(async () => {
    cliente = await conectar('admin');
  });

  afterEach(async () => {
    await cliente.end();
  });

  const MUDAR_NIVEL = `UPDATE crianca SET nivel_alfabetizacao = 'ALFABETICO' WHERE id = pg_temp.f('criancaA')`;

  it('grava o histórico com o usuário de app.usuario_id quando o nível muda', async () => {
    await emTransacao(cliente, async () => {
      await cliente.query(`SELECT set_config('app.usuario_id', pg_temp.f('uCuidA')::text, true)`);
      await cliente.query(MUDAR_NIVEL);

      const historico = await cliente.query(`
        SELECT nivel_anterior, nivel_novo, alterado_por = pg_temp.f('uCuidA') AS autor_certo,
               escola_id = pg_temp.f('escolaA') AS escola_certa
          FROM historico_nivel_crianca WHERE crianca_id = pg_temp.f('criancaA')`);
      expect(historico.rows).toEqual([
        {
          nivel_anterior: 'SILABICO',
          nivel_novo: 'ALFABETICO',
          autor_certo: true,
          escola_certa: true,
        },
      ]);
    });
  });

  it('não grava quando o nível continua o mesmo', async () => {
    await emTransacao(cliente, async () => {
      await cliente.query(`SELECT set_config('app.usuario_id', pg_temp.f('uCuidA')::text, true)`);
      await cliente.query(
        `UPDATE crianca SET nivel_alfabetizacao = 'SILABICO', nome = 'Ana Souza Lima' WHERE id = pg_temp.f('criancaA')`,
      );
      expect(await valor<string>(cliente, `SELECT count(*) FROM historico_nivel_crianca`)).toBe(
        '0',
      );
    });
  });

  it('falha com mensagem clara numa conexão nova, sem app.usuario_id', async () => {
    await emTransacao(cliente, async () => {
      const erro = await erroDe(cliente, MUDAR_NIVEL);
      expect(erro?.message).toBe('app.usuario_id não definido na transação');
    });
  });

  it('falha numa conexão que já usou a variável antes (valor volta como texto vazio)', async () => {
    await cliente.query('BEGIN');
    await cliente.query(`SELECT set_config('app.usuario_id', '1', true)`);
    await cliente.query('ROLLBACK');

    await emTransacao(cliente, async () => {
      expect(await valor<string>(cliente, `SELECT current_setting('app.usuario_id', true)`)).toBe(
        '',
      );
      const erro = await erroDe(cliente, MUDAR_NIVEL);
      expect(erro?.message).toBe('app.usuario_id não definido na transação');
    });
  });
});
