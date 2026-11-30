import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Escola } from './escola.entity';
import { EscolaRepositorio } from './escola.repositorio';

@Injectable()
export class TypeOrmEscolaRepositorio extends EscolaRepositorio {
  constructor(@InjectRepository(Escola) private readonly escolas: Repository<Escola>) {
    super();
  }

  buscarPorId(id: number): Promise<Escola | null> {
    return this.escolas.findOneBy({ id });
  }
}
