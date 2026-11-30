import { Inject, Injectable } from '@nestjs/common';
import { SessaoRepositorio } from '../auth/sessao.repositorio';
import type { UsuarioAutenticado } from '../auth/usuario-autenticado';
import type { Pagina } from '../compartilhado/pagina';
import { HashDeSenha } from '../compartilhado/seguranca/hash-de-senha';
import { somenteDigitos } from '../compartilhado/validacao/validador-cpf';
import { CadastroDeUsuarioService } from './cadastro-de-usuario.service';
import { CpfDeResponsavelJaCadastrado } from './excecoes/cpf-de-responsavel-ja-cadastrado';
import { ResponsavelNaoEncontrado } from './excecoes/responsavel-nao-encontrado';
import { REGRAS_DE_DESATIVACAO } from './regras-de-desativacao';
import type { RegraDeDesativacao } from './regras-de-desativacao/regra-de-desativacao';
import {
  ResponsavelRepositorio,
  type FiltrosDeResponsaveis,
  type ResponsavelCompleto,
} from './responsavel.repositorio';
import type {
  Acesso,
  ItemPendente,
  MotivoDesativacaoResponsavel,
  Parentesco,
  StatusUsuario,
} from './tipos';
import { UsuarioRepositorio } from './usuario.repositorio';

export interface DadosDeCadastroDeResponsavel {
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  telefone: string;
  senhaProvisoria: string;
}

export interface DadosDeAlteracaoDeResponsavel extends Omit<
  DadosDeCadastroDeResponsavel,
  'senhaProvisoria'
> {
  status: StatusUsuario;
  motivoDesativacao?: MotivoDesativacaoResponsavel;
  confirmarAlteracaoDeGuarda?: boolean;
  novaSenhaProvisoria?: string;
}

export interface ResponsavelDaLista {
  id: number;
  nome: string;
  cpf: string;
  parentesco: Parentesco;
  email: string;
  criancas: string[];
  acesso: Acesso;
}

// Cadastro de responsável (RF-04). Segunda subclasse de
// CadastroDeUsuarioService: reaproveita e-mail único, hash, sessões, CPF
// oculto e acesso, e acrescenta as regras de desativação por motivo.
@Injectable()
export class ResponsavelService extends CadastroDeUsuarioService {
  constructor(
    usuarios: UsuarioRepositorio,
    sessoes: SessaoRepositorio,
    hash: HashDeSenha,
    private readonly responsaveis: ResponsavelRepositorio,
    @Inject(REGRAS_DE_DESATIVACAO) private readonly regras: RegraDeDesativacao[],
  ) {
    super(usuarios, sessoes, hash);
  }

  async listar(
    usuario: UsuarioAutenticado,
    filtros: FiltrosDeResponsaveis,
    pagina: number,
  ): Promise<Pagina<ResponsavelDaLista>> {
    const cpf = filtros.cpf ? somenteDigitos(filtros.cpf) : undefined;
    const resultado = await this.responsaveis.listar(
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
        parentesco: linha.parentesco,
        email: linha.email,
        criancas: linha.criancas,
        acesso: this.calcularAcesso(linha.status, linha.deveTrocarSenha),
      })),
    };
  }

  async buscar(usuario: UsuarioAutenticado, id: number): Promise<ResponsavelCompleto> {
    const responsavel = await this.responsaveis.buscarPorId(usuario.escolaId, id);
    if (!responsavel) throw new ResponsavelNaoEncontrado();
    return responsavel;
  }

  listarOpcoes(usuario: UsuarioAutenticado): Promise<ItemPendente[]> {
    return this.responsaveis.listarOpcoes(usuario.escolaId);
  }

  /** RF-04.1 e RF-04.2. */
  async cadastrar(
    usuario: UsuarioAutenticado,
    dados: DadosDeCadastroDeResponsavel,
  ): Promise<number> {
    const cpf = somenteDigitos(dados.cpf);
    if (await this.responsaveis.cpfEmUso(usuario.escolaId, cpf)) {
      throw new CpfDeResponsavelJaCadastrado();
    }
    await this.garantirEmailLivre(dados.email);
    return this.responsaveis.cadastrar({
      escolaId: usuario.escolaId,
      nome: dados.nome,
      cpf,
      parentesco: dados.parentesco,
      email: dados.email,
      telefone: dados.telefone,
      senhaHash: await this.gerarHashDaSenha(dados.senhaProvisoria),
    });
  }

  /** RF-04.4 a RF-04.7. */
  async alterar(
    usuario: UsuarioAutenticado,
    id: number,
    dados: DadosDeAlteracaoDeResponsavel,
  ): Promise<void> {
    // 1 a 2. Responsável da escola, CPF e e-mail em uso.
    const atual = await this.buscar(usuario, id);
    const cpf = somenteDigitos(dados.cpf);
    if (await this.responsaveis.cpfEmUso(usuario.escolaId, cpf, id)) {
      throw new CpfDeResponsavelJaCadastrado();
    }
    await this.garantirEmailLivre(dados.email, atual.usuarioId);

    // 3. Na desativação, a regra do motivo decide (polimorfismo).
    const desativando = atual.status === 'ATIVO' && dados.status === 'DESATIVADO';
    let criancasADesativar: ItemPendente[] = [];
    if (desativando) {
      const motivo = dados.motivoDesativacao!;
      const regra = this.regras.find((r) => r.atende(motivo))!;
      criancasADesativar = regra.verificar({
        criancasSemOutroResponsavel: await this.responsaveis.criancasSoComEsteResponsavel(id),
        confirmado: dados.confirmarAlteracaoDeGuarda === true,
      });
    }

    // 4. Tudo numa transação. Na reativação, o motivo é apagado.
    const novaSenhaHash = dados.novaSenhaProvisoria
      ? await this.gerarHashDaSenha(dados.novaSenhaProvisoria)
      : undefined;
    await this.responsaveis.alterar(
      {
        id,
        usuarioId: atual.usuarioId,
        escolaId: usuario.escolaId,
        nome: dados.nome,
        cpf,
        parentesco: dados.parentesco,
        email: dados.email,
        telefone: dados.telefone,
        status: dados.status,
        motivoDesativacao:
          dados.status === 'DESATIVADO'
            ? (dados.motivoDesativacao ?? atual.motivoDesativacao)
            : null,
        novaSenhaHash,
      },
      criancasADesativar.map((crianca) => crianca.id),
    );

    // 5 e 6. Desativação ou nova senha provisória encerram as sessões.
    if (desativando || novaSenhaHash) await this.encerrarSessoes(atual.usuarioId);
  }
}
