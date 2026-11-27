import 'reflect-metadata';
import { Client } from 'pg';
import { urlBancoAdmin } from '../../src/compartilhado/config/ambiente';
import { dataSource } from '../../src/data-source';

// Preparação global dos testes (Jest globalSetup): recria o schema do banco
// de teste e roda todas as migrations do TypeORM com a conta trilha_admin.
// O Jest define NODE_ENV=test antes de tudo, então ambiente.ts e o
// data-source já apontam para o banco de teste.
export default async function prepararBancoTeste(): Promise<void> {
  if (process.env.NODE_ENV !== 'test') {
    throw new Error('A preparação do banco de teste só roda com NODE_ENV=test.');
  }

  const admin = new Client({ connectionString: urlBancoAdmin() });
  await admin.connect();
  await admin.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await admin.end();

  await dataSource.initialize();
  await dataSource.runMigrations();
  await dataSource.destroy();
}
