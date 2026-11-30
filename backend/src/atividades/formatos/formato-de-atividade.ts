import type { DadosDaAtividade, Formato } from '../tipos';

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

  atende(formato: Formato): boolean {
    return this.formato === formato;
  }
}
