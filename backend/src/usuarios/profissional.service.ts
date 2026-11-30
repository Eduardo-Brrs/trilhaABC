import { Inject, Injectable } from '@nestjs/common';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import { SessaoRepositorio } from '../auth/sessao.repositorio';
import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import { somenteDigitos } from '../compartilhado/validacao/validador-cpf';
import { CadastroDeUsuarioService } from './cadastro-de-usuario.service';
import { AlteracaoDoProprioCadastro } from './excecoes/alteracao-do-proprio-cadastro';
import { CpfJaCadastrado } from './excecoes/cpf-ja-cadastrado';
import { ProfissionalNaoEncontrado } from './excecoes/profissional-nao-encontrado';
import type { Pagina } from '../compartilhado/pagina';
import { ProfissionalRepositorio, type FiltrosDeProfissionais } from './profissional.repositorio';
import { REGRAS_DE_PERFIL } from './regras-de-perfil';
import type { ContextoDeRetirada, RegraDePerfil } from './regras-de-perfil/regra-de-perfil';
import type {
  Acesso,
  ItemPendente,
  PerfilProfissional,
  StatusUsuario,
  Substituicoes,
} from './tipos';
import { UsuarioRepositorio } from './usuario.repositorio';

export interface DadosDeCadastro {
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  perfis: PerfilProfissional[];
  senhaProvisoria: string;
}

export interface DadosDeAlteracao extends Omit<DadosDeCadastro, 'senhaProvisoria'> {
  status: StatusUsuario;
  novaSenhaProvisoria?: string;
  substituicoes?: Partial<Substituicoes>;
}

export interface ProfissionalDaLista {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  perfis: PerfilProfissional[];
  acesso: Acesso;
}

export interface ProfissionalDetalhado {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  telefone: string;
  perfis: PerfilProfissional[];
  status: StatusUsuario;
}

// Cadastro de profissional da escola (RF-02). Herda de
// CadastroDeUsuarioService o que é comum aos cadastros de usuário e recebe a
// lista de regras por perfil, sem saber qual subclasse é cada uma.
@Injectable()
export class ProfissionalService extends CadastroDeUsuarioService {
  constructor(
    usuarios: UsuarioRepositorio,
    sessoes: SessaoRepositorio,
    hash: HashDeSenha,
    private readonly profissionais: ProfissionalRepositorio,
    @Inject(REGRAS_DE_PERFIL) private readonly regras: RegraDePerfil[],
  ) {
    super(usuarios, sessoes, hash);
  }

  async listar(
    usuario: UsuarioAutenticado,
    filtros: FiltrosDeProfissionais,
    pagina: number,
  ): Promise<Pagina<ProfissionalDaLista>> {
    const cpf = filtros.cpf ? somenteDigitos(filtros.cpf) : undefined;
    const resultado = await this.profissionais.listar(
      usuario.escolaId,
      { ...filtros, cpf: cpf || undefined },
      pagina,
    );
    return {
      ...resultado,
      itens: resultado.itens.map((linha) => ({
        id: linha.id,
        nome: linha.nome,
        cpf: this.ocultarCpf(linha.cpf),
        email: linha.email,
        perfis: linha.perfis,
        acesso: this.calcularAcesso(linha.status, linha.deveTrocarSenha),
      })),
    };
  }

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<ProfissionalDetalhado> {
    const profissional = await this.profissionais.buscarPorId(usuario.escolaId, id);
    if (!profissional) throw new ProfissionalNaoEncontrado();
    const { nome, cpf, email, telefone, perfis, status } = profissional;
    return { id, nome, cpf, email, telefone, perfis, status };
  }

  listarOpcoes(usuario: UsuarioAutenticado, perfil: PerfilProfissional): Promise<ItemPendente[]> {
    return this.profissionais.listarOpcoes(usuario.escolaId, perfil);
  }

  /** RF-02.1 a RF-02.3. */
  async cadastrar(usuario: UsuarioAutenticado, dados: DadosDeCadastro): Promise<number> {
    const cpf = somenteDigitos(dados.cpf);
    if (await this.profissionais.cpfEmUso(usuario.escolaId, cpf)) throw new CpfJaCadastrado();
    await this.garantirEmailLivre(dados.email);
    return this.profissionais.cadastrar({
      escolaId: usuario.escolaId,
      nome: dados.nome,
      cpf,
      email: dados.email,
      telefone: dados.telefone,
      perfis: dados.perfis,
      senhaHash: await this.gerarHashDaSenha(dados.senhaProvisoria),
    });
  }

  /** RF-02.5 a RF-02.10. */
  async alterar(usuario: UsuarioAutenticado, id: number, dados: DadosDeAlteracao): Promise<void> {
    // 1. Profissional da escola do gestor.
    const atual = await this.profissionais.buscarPorId(usuario.escolaId, id);
    if (!atual) throw new ProfissionalNaoEncontrado();

    const desativando = atual.status === 'ATIVO' && dados.status === 'DESATIVADO';
    const reativando = atual.status === 'DESATIVADO' && dados.status === 'ATIVO';

    // 2. O gestor não desativa nem retira de si o perfil Gestor (RF-02.10).
    const retiraGestor = atual.perfis.includes('GESTOR') && !dados.perfis.includes('GESTOR');
    if (atual.id === usuario.profissionalId && (desativando || retiraGestor)) {
      throw new AlteracaoDoProprioCadastro();
    }

    // 3. CPF e e-mail em uso por outro.
    const cpf = somenteDigitos(dados.cpf);
    if (await this.profissionais.cpfEmUso(usuario.escolaId, cpf, id)) throw new CpfJaCadastrado();
    await this.garantirEmailLivre(dados.email, atual.usuarioId);

    // 4. Perfis retirados: na desativação, todos; na reativação, nenhum.
    let retirados: PerfilProfissional[] = [];
    if (desativando) retirados = atual.perfis;
    else if (!reativando && dados.status === 'ATIVO') {
      retirados = atual.perfis.filter((perfil) => !dados.perfis.includes(perfil));
    }

    // 5. Polimorfismo: o mesmo método em cada regra, sem if no perfil.
    const contexto: ContextoDeRetirada = {
      escolaId: usuario.escolaId,
      profissionalId: id,
      substituicoes: {
        turmas: dados.substituicoes?.turmas ?? [],
        criancas: dados.substituicoes?.criancas ?? [],
      },
    };
    const regras = this.regras.filter((regra) => retirados.includes(regra.perfil));
    for (const regra of regras) await regra.verificarRetirada(contexto);

    // 6. Tudo numa transação, com as substituições que cada regra exige.
    const substituicoes: Substituicoes = { turmas: [], criancas: [] };
    for (const regra of regras) {
      const daRegra = await regra.aplicarRetirada(contexto);
      substituicoes.turmas.push(...daRegra.turmas);
      substituicoes.criancas.push(...daRegra.criancas);
    }
    const novaSenhaHash = dados.novaSenhaProvisoria
      ? await this.gerarHashDaSenha(dados.novaSenhaProvisoria)
      : undefined;
    await this.profissionais.alterar(
      {
        id,
        usuarioId: atual.usuarioId,
        escolaId: usuario.escolaId,
        nome: dados.nome,
        cpf,
        email: dados.email,
        telefone: dados.telefone,
        perfis: dados.perfis,
        status: dados.status,
        novaSenhaHash,
      },
      substituicoes,
    );

    // 7 e 8. Desativação ou nova senha provisória encerram as sessões.
    if (desativando || novaSenhaHash) await this.encerrarSessoes(atual.usuarioId);
  }
}
