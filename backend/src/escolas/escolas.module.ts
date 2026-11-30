import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Escola } from './escola.entity';
import { EscolaRepositorio } from './escola.repositorio';
import { TypeOrmEscolaRepositorio } from './typeorm-escola.repositorio';

@Module({
  imports: [TypeOrmModule.forFeature([Escola])],
  providers: [{ provide: EscolaRepositorio, useClass: TypeOrmEscolaRepositorio }],
  exports: [EscolaRepositorio],
})
export class EscolasModule {}
