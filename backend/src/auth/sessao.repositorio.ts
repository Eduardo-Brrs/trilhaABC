import type { Sessao } from './sessao.entity';

// Contrato do repositório de sessões (ADR 0010). As specs de desativação
// (RF-02 e RF-04) também usam revogarTodasDoUsuario.
export abstract class SessaoRepositorio {
  abstract criar(usuarioId: number): Promise<Sessao>;
  abstract buscarPorId(id: number): Promise<Sessao | null>;
  abstract registrarUso(id: number, agora: Date): Promise<void>;
  abstract revogar(id: number, agora: Date): Promise<void>;
  abstract revogarTodasDoUsuario(usuarioId: number, agora: Date, exceto?: number): Promise<void>;
}
