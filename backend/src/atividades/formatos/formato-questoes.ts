import { Injectable } from '@nestjs/common';
import { AlternativasRepetidas } from '../excecoes/alternativas-repetidas';
import { CampoDoFormatoObrigatorio } from '../excecoes/campo-do-formato-obrigatorio';
import { QuantidadeDeQuestoesInvalida } from '../excecoes/quantidade-de-questoes-invalida';
import { QuestaoSemRespostaCorreta } from '../excecoes/questao-sem-resposta-correta';
import type { DadosDaAtividade } from '../tipos';
import { FormatoDeAtividade } from './formato-de-atividade';

/** Texto sem maiúsculas, acentos e espaços nas pontas, para comparar alternativas. */
function comparavel(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim()
    .toLowerCase();
}

/**
 * Questões: de 1 a 5 questões, cada uma com 2 a 4 alternativas diferentes
 * entre si e exatamente uma correta (RF-06.5).
 */
@Injectable()
export class FormatoQuestoes extends FormatoDeAtividade {
  readonly formato = 'QUESTOES';

  validar(dados: DadosDaAtividade): void {
    const { questoes } = dados;
    if (questoes.length < 1 || questoes.length > 5) throw new QuantidadeDeQuestoesInvalida();
    for (const questao of questoes) {
      if (questao.alternativas.length < 2 || questao.alternativas.length > 4) {
        throw new QuantidadeDeQuestoesInvalida();
      }
      if (!questao.pergunta.trim() || questao.alternativas.some((a) => !a.texto.trim())) {
        throw new CampoDoFormatoObrigatorio();
      }
      const textos = questao.alternativas.map((a) => comparavel(a.texto));
      if (new Set(textos).size !== textos.length) throw new AlternativasRepetidas();
      if (questao.alternativas.filter((a) => a.correta).length !== 1) {
        throw new QuestaoSemRespostaCorreta();
      }
    }
  }

  normalizar(dados: DadosDaAtividade): DadosDaAtividade {
    return { ...dados, texto: null, linkVideo: null };
  }
}
