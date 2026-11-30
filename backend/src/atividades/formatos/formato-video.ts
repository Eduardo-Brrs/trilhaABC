import { Injectable } from '@nestjs/common';
import { CampoDoFormatoObrigatorio } from '../excecoes/campo-do-formato-obrigatorio';
import { LinkInvalido } from '../excecoes/link-invalido';
import type { DadosDaAtividade } from '../tipos';
import { FormatoDeAtividade } from './formato-de-atividade';

/** Vídeo: exige um link que comece com https:// (RF-06.4). */
@Injectable()
export class FormatoVideo extends FormatoDeAtividade {
  readonly formato = 'VIDEO';

  validar(dados: DadosDaAtividade): void {
    const link = dados.linkVideo?.trim();
    if (!link) throw new CampoDoFormatoObrigatorio();
    if (!link.startsWith('https://')) throw new LinkInvalido();
  }

  normalizar(dados: DadosDaAtividade): DadosDaAtividade {
    return { ...dados, texto: null, questoes: [] };
  }
}
