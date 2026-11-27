import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class EscolaEUsuarios1795700000002 implements MigrationInterface {
  name = 'EscolaEUsuarios1795700000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0002-escola-e-usuarios.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0002-escola-e-usuarios.down.sql'));
  }
}
