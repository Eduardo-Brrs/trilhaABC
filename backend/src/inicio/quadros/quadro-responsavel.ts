import { Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../../auth/usuario-autenticado';
import { hojeEmBrasilia } from '../../compartilhado/datas';
import { InicioRepositorio } from '../inicio.repositorio';
import type { Aviso, Quadro } from '../tipos';
import { QuadroDoPerfil } from './quadro-do-perfil';

/** Responsável: para cada criança, o que fazer e o que está pendente (RF-11.5). */
@Injectable()
export class QuadroResponsavel extends QuadroDoPerfil {
  readonly perfil = 'RESPONSAVEL';

  constructor(inicio: InicioRepositorio) {
    super(inicio);
  }

  async montar(usuario: UsuarioAutenticado): Promise<Quadro> {
    const hoje = hojeEmBrasilia();
    const criancas = await this.inicio.criancasDoResponsavel(usuario.responsavelId!, hoje);
    const avisos: Aviso[] = [];
    for (const crianca of criancas) {
      if (crianca.aRealizar > 0) {
        avisos.push({
          texto: `${crianca.nome}: ${crianca.aRealizar} atividade(s) a realizar`,
          caminho: '/realizar',
        });
      }
      // Mensagem do RF14 do documento de requisitos.
      if (crianca.pendentes > 0) {
        avisos.push({
          texto: `${crianca.nome}: você tem ${crianca.pendentes} assunto(s) pendente(s) de semanas anteriores`,
          caminho: '/realizar',
        });
      }
    }
    return {
      perfil: this.perfil,
      titulo: 'Responsável',
      avisos,
      atalhos: [{ rotulo: 'Realizar atividades', caminho: '/realizar' }],
    };
  }
}
