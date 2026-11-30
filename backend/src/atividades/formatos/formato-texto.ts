import { Injectable } from '@nestjs/common';
import { CampoDoFormatoObrigatorio } from '../excecoes/campo-do-formato-obrigatorio';
import type { DadosDaAtividade } from '../tipos';
import { FormatoDeAtividade } from './formato-de-atividade';

/** Texto: leitura de um texto da atividade. Exige o texto (RF-06.3). */
@Injectable()
export class FormatoTexto extends FormatoDeAtividade {
  readonly formato = 'TEXTO';

  validar(dados: DadosDaAtividade): void {
    if (!dados.texto?.trim()) throw new CampoDoFormatoObrigatorio();
  }

  normalizar(dados: DadosDaAtividade): DadosDaAtividade {
    return { ...dados, linkVideo: null, questoes: [] };
  }
}
