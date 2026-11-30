import { Module } from '@nestjs/common';
import { ConteudoTurmaController } from './conteudo-turma.controller';
import { ConteudoTurmaRepositorio } from './conteudo-turma.repositorio';
import { ConteudoTurmaService } from './conteudo-turma.service';
import { TypeOrmConteudoTurmaRepositorio } from './typeorm-conteudo-turma.repositorio';

@Module({
  controllers: [ConteudoTurmaController],
  providers: [
    ConteudoTurmaService,
    { provide: ConteudoTurmaRepositorio, useClass: TypeOrmConteudoTurmaRepositorio },
  ],
  exports: [ConteudoTurmaRepositorio],
})
export class ConteudosModule {}
