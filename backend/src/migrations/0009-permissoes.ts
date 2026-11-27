import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class Permissoes1795700000009 implements MigrationInterface {
  name = 'Permissoes1795700000009';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0009-permissoes.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0009-permissoes.down.sql'));
  }
}
