// Contrato do hash de senha (Spec 0003), no mesmo padrão dos repositórios
// (ADR 0010). Os services dependem desta classe abstrata, e o NestJS injeta a
// implementação registrada no módulo.
export abstract class HashDeSenha {
  abstract gerar(senha: string): Promise<string>;
  abstract comparar(senha: string, hash: string): Promise<boolean>;
}
