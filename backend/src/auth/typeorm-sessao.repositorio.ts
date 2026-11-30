import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Not, Repository } from 'typeorm';
import { Sessao } from './sessao.entity';
import { SessaoRepositorio } from './sessao.repositorio';

@Injectable()
export class TypeOrmSessaoRepositorio extends SessaoRepositorio {
  constructor(@InjectRepository(Sessao) private readonly sessoes: Repository<Sessao>) {
    super();
  }

  criar(usuarioId: number): Promise<Sessao> {
    return this.sessoes.save(this.sessoes.create({ usuarioId }));
  }

  buscarPorId(id: number): Promise<Sessao | null> {
    return this.sessoes.findOneBy({ id });
  }

  async registrarUso(id: number, agora: Date): Promise<void> {
    await this.sessoes.update({ id }, { ultimoUsoEm: agora });
  }

  async revogar(id: number, agora: Date): Promise<void> {
    await this.sessoes.update({ id, revogadaEm: IsNull() }, { revogadaEm: agora });
  }

  async revogarTodasDoUsuario(usuarioId: number, agora: Date, exceto?: number): Promise<void> {
    await this.sessoes.update(
      exceto === undefined
        ? { usuarioId, revogadaEm: IsNull() }
        : { usuarioId, revogadaEm: IsNull(), id: Not(exceto) },
      { revogadaEm: agora },
    );
  }
}
