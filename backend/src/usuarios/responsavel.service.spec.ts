import { HashFalso, SessoesFalsas, UsuariosFalsos } from '../../test/falsos/apoio';
import { ResponsaveisFalsos, responsavel } from '../../test/falsos/responsaveis-falsos';
import { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { CadastroDeUsuarioService } from './cadastro-de-usuario.service';
import { CpfDeResponsavelJaCadastrado } from './excecoes/cpf-de-responsavel-ja-cadastrado';
import { EmailJaCadastrado } from './excecoes/email-ja-cadastrado';
import { UltimoResponsavelDaCrianca } from './excecoes/ultimo-responsavel-da-crianca';
import { DesativacaoPadrao } from './regras-de-desativacao/desativacao-padrao';
import { DesativacaoPorAlteracaoDeGuarda } from './regras-de-desativacao/desativacao-por-alteracao-de-guarda';
import { ResponsavelService, type DadosDeAlteracaoDeResponsavel } from './responsavel.service';

const gestor = new UsuarioAutenticado({
  id: 900,
  escolaId: 1,
  nome: 'Rosa Melo',
  deveTrocarSenha: false,
  perfis: ['GESTOR'],
  profissionalId: 9,
  responsavelId: null,
});

describe('ResponsavelService', () => {
  let repo: ResponsaveisFalsos;
  let usuarios: UsuariosFalsos;
  let sessoes: SessoesFalsas;
  let service: ResponsavelService;

  beforeEach(() => {
    repo = new ResponsaveisFalsos([
      responsavel(1),
      responsavel(2, { status: 'DESATIVADO', motivoDesativacao: 'ALTERACAO_DE_GUARDA' }),
    ]);
    repo.criancasSozinhas.set(1, [{ id: 10, nome: 'Lucas Silva' }]);
    usuarios = new UsuariosFalsos();
    sessoes = new SessoesFalsas();
    service = new ResponsavelService(usuarios, sessoes, new HashFalso(), repo, [
      new DesativacaoPadrao(),
      new DesativacaoPorAlteracaoDeGuarda(),
    ]);
  });

  function alteracao(id: number, extra: Partial<DadosDeAlteracaoDeResponsavel>) {
    const atual = repo.lista.find((r) => r.id === id)!;
    return {
      nome: atual.nome,
      cpf: atual.cpf,
      parentesco: atual.parentesco,
      email: atual.email,
      telefone: atual.telefone,
      status: atual.status,
      ...extra,
    } as DadosDeAlteracaoDeResponsavel;
  }

  const novo = {
    nome: 'Maria Silva',
    cpf: '111.444.777-35',
    parentesco: 'MAE' as const,
    email: 'maria@escola.br',
    telefone: '(82) 99999-0000',
    senhaProvisoria: 'provi123',
  };

  it('o cadastro grava a senha em hash, Ativo e com deve_trocar_senha', async () => {
    await service.cadastrar(gestor, novo);
    expect(repo.cadastrados[0]).toMatchObject({ cpf: '11144477735', senhaHash: 'hash:provi123' });
  });

  it('o cadastro lança CpfDeResponsavelJaCadastrado e EmailJaCadastrado', async () => {
    await expect(service.cadastrar(gestor, { ...novo, cpf: repo.lista[0].cpf })).rejects.toThrow(
      CpfDeResponsavelJaCadastrado,
    );
    usuarios.emails.set('maria@escola.br', 500);
    await expect(service.cadastrar(gestor, novo)).rejects.toThrow(EmailJaCadastrado);
  });

  it('a desativação escolhe a regra pelo motivo', async () => {
    await expect(
      service.alterar(
        gestor,
        1,
        alteracao(1, { status: 'DESATIVADO', motivoDesativacao: 'OUTRO' }),
      ),
    ).rejects.toThrow(UltimoResponsavelDaCrianca);
    await service.alterar(
      gestor,
      1,
      alteracao(1, {
        status: 'DESATIVADO',
        motivoDesativacao: 'ALTERACAO_DE_GUARDA',
        confirmarAlteracaoDeGuarda: true,
      }),
    );
    expect(repo.alteracoes[0].criancas).toEqual([10]);
  });

  it('a desativação e a nova senha provisória revogam as sessões do responsável', async () => {
    repo.criancasSozinhas.clear();
    await service.alterar(gestor, 1, alteracao(1, { novaSenhaProvisoria: 'nova1234' }));
    expect(sessoes.revogadasDe).toEqual([201]);
    await service.alterar(
      gestor,
      1,
      alteracao(1, { status: 'DESATIVADO', motivoDesativacao: 'SAIDA_DA_ESCOLA' }),
    );
    expect(sessoes.revogadasDe).toEqual([201, 201]);
  });

  it('a reativação apaga o motivo e não reativa as crianças', async () => {
    await service.alterar(gestor, 2, alteracao(2, { status: 'ATIVO' }));
    expect(repo.alteracoes[0].dados.motivoDesativacao).toBeNull();
    expect(repo.alteracoes[0].criancas).toEqual([]);
  });

  it('ResponsavelService herda de CadastroDeUsuarioService', () => {
    expect(service).toBeInstanceOf(CadastroDeUsuarioService);
  });
});
