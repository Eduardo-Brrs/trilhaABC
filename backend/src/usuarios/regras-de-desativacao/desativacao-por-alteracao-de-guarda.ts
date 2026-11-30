import { Injectable } from '@nestjs/common';
import { ConfirmacaoDeAlteracaoDeGuarda } from '../excecoes/confirmacao-de-alteracao-de-guarda';
import type { ItemPendente, MotivoDesativacaoResponsavel } from '../tipos';
import { RegraDeDesativacao, type ContextoDeDesativacao } from './regra-de-desativacao';

// Alteração de guarda: a desativação é permitida, e as crianças que ficariam
// sem responsável ativo são desativadas junto, depois da confirmação (RF-04.6).
@Injectable()
export class DesativacaoPorAlteracaoDeGuarda extends RegraDeDesativacao {
  readonly motivos: MotivoDesativacaoResponsavel[] = ['ALTERACAO_DE_GUARDA'];

  verificar(contexto: ContextoDeDesativacao): ItemPendente[] {
    const criancas = contexto.criancasSemOutroResponsavel;
    if (criancas.length > 0 && !contexto.confirmado) {
      throw new ConfirmacaoDeAlteracaoDeGuarda(criancas);
    }
    return criancas;
  }
}
