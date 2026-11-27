import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class TurmasECriancas1795700000003 implements MigrationInterface {
  name = 'TurmasECriancas1795700000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0003-turmas-e-criancas.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0003-turmas-e-criancas.down.sql'));
  }
}
