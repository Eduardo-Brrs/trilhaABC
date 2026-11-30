import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../../compartilhado/datas';
import { InicioRepositorio } from '../inicio.repositorio';
import type { Aviso, Quadro } from '../tipos';
import { QuadroDoPerfil } from './quadro-do-perfil';

/** Cuidador/pedagogo: crianças vinculadas e as que pedem atenção (RF-11.4). */
@Injectable()
export class QuadroCuidador extends QuadroDoPerfil {
  readonly perfil = 'CUIDADOR';

  constructor(inicio: InicioRepositorio) {
    super(inicio);
  }

  async montar(usuario: UsuarioAutenticado): Promise<Quadro> {
    const hoje = hojeEmBrasilia();
    const criancas = await this.inicio.criancasDoCuidador(usuario.profissionalId!, hoje);
    const semAtividades = criancas.filter((c) => c.aRealizar === 0).map((c) => c.nome);
    const comPendentes = criancas
      .filter((c) => c.pendentes > 0)
      .map((c) => `${c.nome} (${c.pendentes})`);
    const avisos: Aviso[] = [];
    if (criancas.length > 0) {
      avisos.push({ texto: `Crianças vinculadas: ${criancas.length}`, caminho: '/criancas' });
    }
    if (semAtividades.length > 0) {
      avisos.push({
        texto: `Sem atividades a realizar: ${semAtividades.join(', ')}`,
        caminho: '/vincular',
      });
    }
    if (comPendentes.length > 0) {
      avisos.push({
        texto: `Com assuntos pendentes: ${comPendentes.join(', ')}`,
        caminho: '/vincular',
      });
    }
    return {
      perfil: this.perfil,
      titulo: 'Cuidador/pedagogo',
      avisos,
      atalhos: [
        { rotulo: 'Atividades', caminho: '/atividades' },
        { rotulo: 'Vincular atividades', caminho: '/vincular' },
      ],
    };
  }
}
