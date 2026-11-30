import { config } from 'dotenv';
import { resolve } from 'node:path';

// O .env fica na raiz do repositório. Em src/ e em dist/ ele está quatro
// pastas acima deste arquivo. Variáveis já definidas no ambiente (como na
// CI) não são sobrescritas.
config({ path: resolve(__dirname, '..', '..', '..', '..', '.env'), quiet: true });

function obrigatoria(nome: string): string {
  const valor = process.env[nome];
  if (!valor) {
    throw new Error(`Variável de ambiente ${nome} não definida. Veja o .env.example.`);
  }
  return valor;
}

const emTeste = (): boolean => process.env.NODE_ENV === 'test';

/** Conexão da API (conta trilha_app). Nos testes, o banco de teste. */
export function urlBancoApp(): string {
  return obrigatoria(emTeste() ? 'DATABASE_URL_TESTE' : 'DATABASE_URL');
}

/** Conexão das migrations e do seed (conta trilha_admin). Nos testes, o banco de teste. */
export function urlBancoAdmin(): string {
  return obrigatoria(emTeste() ? 'DATABASE_URL_TESTE_ADMIN' : 'DATABASE_URL_ADMIN');
}

/** Segredo usado para assinar os tokens JWT (ADR 0007). */
export function jwtSecret(): string {
  return obrigatoria('JWT_SECRET');
}
