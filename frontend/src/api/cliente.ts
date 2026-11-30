// Mensagem da RG13 do documento de requisitos, para erros inesperados.
export const ERRO_INESPERADO =
  'Não foi possível concluir a operação. Tente novamente em instantes.';

/** Erro devolvido pela API, com a mensagem pronta para o usuário. */
export class ErroDaApi extends Error {
  constructor(
    readonly status: number,
    mensagem: string,
    /** Corpo da resposta, com dados extras (ex.: as turmas pendentes). */
    readonly corpo: unknown = null,
  ) {
    super(mensagem);
  }
}

/** Resposta 401: sessão ausente ou encerrada. */
export class ErroNaoAutenticado extends ErroDaApi {
  constructor() {
    super(401, 'Sessão encerrada');
  }
}

function mensagemDoCorpo(corpo: unknown, status: number): string {
  // Erros 5xx nunca mostram detalhes técnicos (RG13).
  if (status >= 500 || typeof corpo !== 'object' || corpo === null) return ERRO_INESPERADO;
  const mensagem = (corpo as { message?: unknown }).message;
  if (typeof mensagem === 'string') return mensagem;
  if (Array.isArray(mensagem) && typeof mensagem[0] === 'string') return mensagem[0];
  return ERRO_INESPERADO;
}

/** Chama a API em /api, com o cookie da sessão (mesma origem pelo proxy do Vite). */
export async function api<T>(caminho: string, opcoes: RequestInit = {}): Promise<T> {
  const resposta = await fetch(`/api${caminho}`, {
    ...opcoes,
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json', ...opcoes.headers },
  });
  if (resposta.status === 401 && caminho !== '/auth/login') throw new ErroNaoAutenticado();
  if (!resposta.ok) {
    const corpo: unknown = await resposta.json().catch(() => null);
    throw new ErroDaApi(resposta.status, mensagemDoCorpo(corpo, resposta.status), corpo);
  }
  // 204, ou 200 sem corpo (ex.: alterações), não têm JSON para ler.
  const texto = await resposta.text();
  return (texto ? JSON.parse(texto) : undefined) as T;
}
