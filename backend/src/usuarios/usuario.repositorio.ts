import type { Perfil } from '../auth/perfil';
import type { Usuario } from './usuario.entity';

export interface PerfisDoUsuario {
  perfis: Perfil[];
  profissionalId: number | null;
  responsavelId: number | null;
}

// Contrato do repositório de usuários (ADR 0010). Os services dependem desta
// classe abstrata; a implementação TypeORM herda dela.
export abstract class UsuarioRepositorio {
  abstract buscarPorEmail(email: string): Promise<Usuario | null>;
  abstract buscarPorId(id: number): Promise<Usuario | null>;
  abstract emailEmUso(email: string, excetoUsuarioId?: number): Promise<boolean>;
  abstract buscarPerfis(usuarioId: number): Promise<PerfisDoUsuario>;
  abstract registrarTentativas(
    id: number,
    tentativas: number,
    bloqueadoAte: Date | null,
  ): Promise<void>;
  abstract alterarSenha(id: number, senhaHash: string): Promise<void>;
}
