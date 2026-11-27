import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class ListasEAtividades1795700000004 implements MigrationInterface {
  name = 'ListasEAtividades1795700000004';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0004-listas-e-atividades.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0004-listas-e-atividades.down.sql'));
  }
}
