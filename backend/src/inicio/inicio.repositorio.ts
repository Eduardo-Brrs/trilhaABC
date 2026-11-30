import type { CriancaDoQuadro } from './tipos';

// Contrato do repositório da tela inicial (ADR 0010). Só consultas, nas
// tabelas já existentes: o banco não muda (RF-11.7).
export abstract class InicioRepositorio {
  abstract primeiroAcessoPendente(escolaId: number): Promise<number>;
  abstract criancasSemVinculo(escolaId: number): Promise<number>;
  abstract turmasSemConteudoEmAndamento(escolaId: number, hoje: string): Promise<number>;
  abstract turmasDoProfessor(profissionalId: number): Promise<string[]>;
  abstract conteudosEmAndamento(profissionalId: number, hoje: string): Promise<string[]>;
  abstract criancasDoCuidador(profissionalId: number, hoje: string): Promise<CriancaDoQuadro[]>;
  abstract criancasDoResponsavel(responsavelId: number, hoje: string): Promise<CriancaDoQuadro[]>;
}
