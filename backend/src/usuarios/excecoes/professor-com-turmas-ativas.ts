import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';
import type { ItemPendente } from '../tipos';

// Professor com turmas ativas sem substituto (RF-02.7). Leva a lista das
// turmas para a tela pedir o novo professor de cada uma.
export class ProfessorComTurmasAtivas extends ErroDeDominio {
  constructor(readonly turmas: ItemPendente[]) {
    super(
      `Este profissional é professor responsável pelas turmas ${turmas.map((t) => t.nome).join(', ')}. Selecione o novo professor de cada turma para continuar`,
    );
  }
}
