import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class Indices1795700000006 implements MigrationInterface {
  name = 'Indices1795700000006';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0006-indices.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0006-indices.down.sql'));
  }
}
