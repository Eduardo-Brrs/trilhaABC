import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../../compartilhado/datas';
import { InicioRepositorio } from '../inicio.repositorio';
import type { Aviso, Quadro } from '../tipos';
import { QuadroDoPerfil } from './quadro-do-perfil';

/** Professor: suas turmas e os conteúdos em andamento (RF-11.3). */
@Injectable()
export class QuadroProfessor extends QuadroDoPerfil {
  readonly perfil = 'PROFESSOR';

  constructor(inicio: InicioRepositorio) {
    super(inicio);
  }

  async montar(usuario: UsuarioAutenticado): Promise<Quadro> {
    const hoje = hojeEmBrasilia();
    const turmas = await this.inicio.turmasDoProfessor(usuario.profissionalId!);
    const conteudos = await this.inicio.conteudosEmAndamento(usuario.profissionalId!, hoje);
    const avisos: Aviso[] = [];
    if (turmas.length > 0) {
      avisos.push({ texto: `Suas turmas: ${turmas.join(', ')}`, caminho: '/conteudos-turma' });
    }
    if (conteudos.length > 0) {
      avisos.push({
        texto: `Conteúdos em andamento: ${conteudos.join(', ')}`,
        caminho: '/conteudos-turma',
      });
    }
    return {
      perfil: this.perfil,
      titulo: 'Professor',
      avisos,
      atalhos: [{ rotulo: 'Conteúdos da turma', caminho: '/conteudos-turma' }],
    };
  }
}
