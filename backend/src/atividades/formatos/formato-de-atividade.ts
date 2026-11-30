import { RespostasInvalidas } from '../excecoes/respostas-invalidas';
import type { Acertos, DadosDaAtividade, Formato, QuestaoGravada, Resposta } from '../tipos';

// Regras de cada formato de atividade (Spec 0008). Classe abstrata com uma
// subclasse por formato: o service escolhe a classe pelo formato e chama os
// mesmos métodos, sem if ou switch no formato (polimorfismo). A Spec 0011
// acrescenta a esta hierarquia os métodos da realização.
export abstract class FormatoDeAtividade {
  abstract readonly formato: Formato;

  /** Lança uma exceção de domínio se faltar ou estiver errado um campo do formato. */
  abstract validar(dados: DadosDaAtividade): void;

  /** Devolve os dados só com os campos do formato, apagando os que não se aplicam. */
  abstract normalizar(dados: DadosDaAtividade): DadosDaAtividade;

  /**
   * Realização (Spec 0011): lança RespostasInvalidas se as respostas não
   * servem para a atividade. Por padrão, o formato não tem questões e não
   * aceita nenhuma resposta; FormatoQuestoes sobrescreve.
   */

  validarRespostas(_questoes: QuestaoGravada[], respostas: Resposta[]): void {
    if (respostas.length > 0) throw new RespostasInvalidas();
  }

  /** Realização (Spec 0011): acertos sobre o total, ou null quando não se aplica. */
  // Os parâmetros existem para as subclasses sobrescreverem com a mesma assinatura.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  contarAcertos(_questoes: QuestaoGravada[], _respostas: Resposta[]): Acertos | null {
    return null;
  }

  atende(formato: Formato): boolean {
    return this.formato === formato;
  }
}
