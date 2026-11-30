import { ErroDeDominio } from '../../compartilhado/erros/erro-de-dominio';
import type { ItemPendente } from '../tipos';

// Alteração de guarda sem confirmação (RF-04.6). Leva a lista das crianças
// que serão desativadas, para a tela pedir o Sim ou o Não.
export class ConfirmacaoDeAlteracaoDeGuarda extends ErroDeDominio {
  constructor(readonly criancas: ItemPendente[]) {
    super(
      `A(s) criança(s) ${criancas.map((c) => c.nome).join(', ')} ficará(ão) sem responsável ativo e será(ão) desativada(s) até que um novo responsável seja vinculado. Deseja continuar?`,
    );
  }
}
