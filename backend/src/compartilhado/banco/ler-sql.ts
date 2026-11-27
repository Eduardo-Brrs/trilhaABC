import { readFileSync } from 'node:fs';
import { join } from 'node:path';

// As migrations executam os arquivos .sql de src/migrations/sql/, os mesmos
// usados para montar o docs/bd/trilhaabc.sql da entrega (Spec 0002).
const PASTA_SQL = join(__dirname, '..', '..', 'migrations', 'sql');

export function lerSqlDaMigration(arquivo: string): string {
  return readFileSync(join(PASTA_SQL, arquivo), 'utf8');
}
