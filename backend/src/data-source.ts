import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource } from 'typeorm';
import { urlBancoAdmin } from './compartilhado/config/ambiente';

// Usada pelas migrations, com a conta trilha_admin (dona das tabelas).
// Com NODE_ENV=test, aponta para o banco de teste.
export const dataSource = new DataSource({
  type: 'postgres',
  url: urlBancoAdmin(),
  synchronize: false,
  entities: [
    join(__dirname, '**', '*.entity.{ts,js}'),
    join(__dirname, '**', '*.view-entity.{ts,js}'),
  ],
  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],
  migrationsTableName: 'migracoes',
});

export default dataSource;
