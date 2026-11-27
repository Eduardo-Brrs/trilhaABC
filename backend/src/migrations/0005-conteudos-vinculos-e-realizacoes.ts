import { MigrationInterface, QueryRunner } from 'typeorm';
import { lerSqlDaMigration } from '../compartilhado/banco/ler-sql';

export class ConteudosVinculosERealizacoes1795700000005 implements MigrationInterface {
  name = 'ConteudosVinculosERealizacoes1795700000005';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0005-conteudos-vinculos-e-realizacoes.up.sql'));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(lerSqlDaMigration('0005-conteudos-vinculos-e-realizacoes.down.sql'));
  }
}
