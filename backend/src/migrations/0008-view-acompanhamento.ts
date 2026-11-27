import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class ViewAcompanhamento1795700000008 implements MigrationInterface {
  name = 'ViewAcompanhamento1795700000008';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0008-view-acompanhamento.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0008-view-acompanhamento.down.sql'));
  }
}
