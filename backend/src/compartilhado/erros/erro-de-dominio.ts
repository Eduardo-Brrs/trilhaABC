// Base de toda exceção de domínio (Spec 0003). É abstrata: ninguém lança um
// ErroDeDominio genérico, só as subclasses, cada uma com a sua mensagem do
// documento de requisitos. Não conhece HTTP: quem converte em resposta é o
// controller ou o Guard (ADR 0015).
export abstract class ErroDeDominio extends Error {
  protected constructor(mensagem: string) {
    super(mensagem);
    this.name = new.target.name;
  }
}
