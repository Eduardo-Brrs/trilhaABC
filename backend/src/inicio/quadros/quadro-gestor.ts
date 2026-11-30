import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../../compartilhado/datas';
import { InicioRepositorio } from '../inicio.repositorio';
import type { Aviso, Quadro } from '../tipos';
import { QuadroDoPerfil } from './quadro-do-perfil';

/** Gestor: pendências dos cadastros da escola (RF-11.2). */
@Injectable()
export class QuadroGestor extends QuadroDoPerfil {
  readonly perfil = 'GESTOR';

  constructor(inicio: InicioRepositorio) {
    super(inicio);
  }

  async montar(usuario: UsuarioAutenticado): Promise<Quadro> {
    const hoje = hojeEmBrasilia();
    const pendentes = await this.inicio.primeiroAcessoPendente(usuario.escolaId);
    const semVinculo = await this.inicio.criancasSemVinculo(usuario.escolaId);
    const semConteudo = await this.inicio.turmasSemConteudoEmAndamento(usuario.escolaId, hoje);
    const avisos: Aviso[] = [];
    if (pendentes > 0) {
      avisos.push({
        texto: `${pendentes} usuário(s) com primeiro acesso pendente`,
        caminho: '/profissionais',
      });
    }
    if (semVinculo > 0) {
      avisos.push({
        texto: `${semVinculo} criança(s) sem atividades vinculadas`,
        caminho: '/criancas',
      });
    }
    if (semConteudo > 0) {
      avisos.push({
        texto: `${semConteudo} turma(s) sem conteúdo em andamento`,
        caminho: '/turmas',
      });
    }
    return {
      perfil: this.perfil,
      titulo: 'Gestor',
      avisos,
      atalhos: [
        { rotulo: 'Responsáveis', caminho: '/responsaveis' },
        { rotulo: 'Crianças', caminho: '/criancas' },
        { rotulo: 'Profissionais', caminho: '/profissionais' },
        { rotulo: 'Turmas', caminho: '/turmas' },
      ],
    };
  }
}
