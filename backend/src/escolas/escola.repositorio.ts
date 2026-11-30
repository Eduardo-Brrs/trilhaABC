import type { Escola } from './escola.entity';

// Contrato do repositório de escolas (ADR 0010).
export abstract class EscolaRepositorio {
  abstract buscarPorId(id: number): Promise<Escola | null>;
}
