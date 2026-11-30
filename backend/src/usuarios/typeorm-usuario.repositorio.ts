import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import type { Perfil } from '../auth/perfil';
import { ProfissionalPerfil } from './profissional-perfil.entity';
import { Profissional } from './profissional.entity';
import { Responsavel } from './responsavel.entity';
import { Usuario } from './usuario.entity';
import { UsuarioRepositorio, type PerfisDoUsuario } from './usuario.repositorio';

@Injectable()
export class TypeOrmUsuarioRepositorio extends UsuarioRepositorio {
  constructor(
    @InjectRepository(Usuario) private readonly usuarios: Repository<Usuario>,
    @InjectRepository(Profissional) private readonly profissionais: Repository<Profissional>,
    @InjectRepository(ProfissionalPerfil)
    private readonly perfisProfissional: Repository<ProfissionalPerfil>,
    @InjectRepository(Responsavel) private readonly responsaveis: Repository<Responsavel>,
  ) {
    super();
  }

  buscarPorEmail(email: string): Promise<Usuario | null> {
    return this.usuarios.findOneBy({ email });
  }

  buscarPorId(id: number): Promise<Usuario | null> {
    return this.usuarios.findOneBy({ id });
  }

  emailEmUso(email: string, excetoUsuarioId?: number): Promise<boolean> {
    return this.usuarios.existsBy(
      excetoUsuarioId === undefined ? { email } : { email, id: Not(excetoUsuarioId) },
    );
  }

  async buscarPerfis(usuarioId: number): Promise<PerfisDoUsuario> {
    const profissional = await this.profissionais.findOneBy({ usuarioId });
    const responsavel = await this.responsaveis.findOneBy({ usuarioId });
    const perfis: Perfil[] = [];
    if (profissional) {
      const linhas = await this.perfisProfissional.findBy({ profissionalId: profissional.id });
      perfis.push(...linhas.map((linha) => linha.perfil));
    }
    if (responsavel) perfis.push('RESPONSAVEL');
    return {
      perfis,
      profissionalId: profissional?.id ?? null,
      responsavelId: responsavel?.id ?? null,
    };
  }

  async registrarTentativas(
    id: number,
    tentativas: number,
    bloqueadoAte: Date | null,
  ): Promise<void> {
    await this.usuarios.update({ id }, { tentativasFalhas: tentativas, bloqueadoAte });
  }

  async alterarSenha(id: number, senhaHash: string): Promise<void> {
    await this.usuarios.update({ id }, { senhaHash, deveTrocarSenha: false });
  }
}
