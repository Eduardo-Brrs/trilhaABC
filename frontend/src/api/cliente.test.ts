import { api, ErroDaApi, ErroNaoAutenticado } from './cliente';

function responder(status: number, corpo: string): void {
  globalThis.fetch = jest.fn().mockResolvedValue({
    status,
    ok: status >= 200 && status < 300,
    text: () => Promise.resolve(corpo),
    json: () => Promise.resolve(JSON.parse(corpo)),
  });
}

describe('api', () => {
  it('aceita resposta 200 sem corpo, como a das alterações', async () => {
    responder(200, '');
    await expect(api('/profissionais/1', { method: 'PUT' })).resolves.toBeUndefined();
  });

  it('devolve o JSON da resposta', async () => {
    responder(200, '{"id":1}');
    await expect(api('/x')).resolves.toEqual({ id: 1 });
  });

  it('lança ErroDaApi com a mensagem e o corpo, e ErroNaoAutenticado no 401', async () => {
    responder(409, '{"message":"CPF já cadastrado nesta escola","turmas":[]}');
    const erro = await api('/x').catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ErroDaApi);
    expect((erro as ErroDaApi).message).toBe('CPF já cadastrado nesta escola');
    responder(401, '');
    await expect(api('/x')).rejects.toBeInstanceOf(ErroNaoAutenticado);
  });
});
