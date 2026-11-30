import { Injectable } from '@nestjs/common';
import { ProfessorComTurmasAtivas } from '../excecoes/professor-com-turmas-ativas';
import { ProfissionalRepositorio } from '../profissional.repositorio';
import type { Substituicoes } from '../tipos';
import { RegraDePerfil, type ContextoDeRetirada } from './regra-de-perfil';

// Cada turma ativa do professor precisa de um novo professor (RF-02.7).
@Injectable()
export class RegraProfessor extends RegraDePerfil {
  readonly perfil = 'PROFESSOR';

  constructor(profissionais: ProfissionalRepositorio) {
    super(profissionais);
  }

  async verificarRetirada(contexto: ContextoDeRetirada): Promise<void> {
    const turmas = await this.profissionais.turmasAtivasDoProfessor(contexto.profissionalId);
    const semSubstituto = turmas.filter(
      (turma) => !contexto.substituicoes.turmas.some((s) => s.turmaId === turma.id),
    );
    if (semSubstituto.length > 0) throw new ProfessorComTurmasAtivas(semSubstituto);

    for (const turma of turmas) {
      const substituicao = contexto.substituicoes.turmas.find((s) => s.turmaId === turma.id)!;
      await this.conferirSubstituto(contexto, substituicao.professorId);
    }
  }

  /** Troca o professor de cada turma ativa dele. */
  async aplicarRetirada(contexto: ContextoDeRetirada): Promise<Substituicoes> {
    const turmas = await this.profissionais.turmasAtivasDoProfessor(contexto.profissionalId);
    return {
      turmas: contexto.substituicoes.turmas.filter((s) => turmas.some((t) => t.id === s.turmaId)),
      criancas: [],
    };
  }
}
