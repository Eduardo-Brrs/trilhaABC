import { Injectable } from '@nestjs/common';
import { CampoDoFormatoObrigatorio } from '../excecoes/campo-do-formato-obrigatorio';
import type { DadosDaAtividade } from '../tipos';
import { FormatoDeAtividade } from './formato-de-atividade';

/** Dinâmica: atividade conduzida pelo responsável, descrita no texto. Exige o texto (RF-06.3). */
@Injectable()
export class FormatoDinamica extends FormatoDeAtividade {
  readonly formato = 'DINAMICA';

  validar(dados: DadosDaAtividade): void {
    if (!dados.texto?.trim()) throw new CampoDoFormatoObrigatorio();
  }

  normalizar(dados: DadosDaAtividade): DadosDaAtividade {
    return { ...dados, linkVideo: null, questoes: [] };
  }
}
