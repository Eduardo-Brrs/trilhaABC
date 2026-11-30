// Resposta paginada das listagens (RG09: 20 registros por página).
export const ITENS_POR_PAGINA = 20;

export interface Pagina<T> {
  itens: T[];
  total: number;
  pagina: number;
}
