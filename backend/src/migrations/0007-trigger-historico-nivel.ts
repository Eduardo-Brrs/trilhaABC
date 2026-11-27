import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class TriggerHistoricoNivel1795700000007 implements MigrationInterface {
  name = 'TriggerHistoricoNivel1795700000007';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0007-trigger-historico-nivel.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0007-trigger-historico-nivel.down.sql'));
  }
}
