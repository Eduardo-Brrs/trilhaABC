import { Module } from '@nestjs/common';
import { InicioController } from './inicio.controller';
import { InicioRepositorio } from './inicio.repositorio';
import { InicioService } from './inicio.service';
import { QUADROS_DO_PERFIL } from './quadros';
import { QuadroCuidador } from './quadros/quadro-cuidador';
import { QuadroGestor } from './quadros/quadro-gestor';
import { QuadroProfessor } from './quadros/quadro-professor';
import { QuadroResponsavel } from './quadros/quadro-responsavel';
import { TypeOrmInicioRepositorio } from './typeorm-inicio.repositorio';

@Module({
  controllers: [InicioController],
  providers: [
    InicioService,
    { provide: InicioRepositorio, useClass: TypeOrmInicioRepositorio },
    // Os quatro quadros entram no service como uma lista, na ordem da tela.
    QuadroGestor,
    QuadroProfessor,
    QuadroCuidador,
    QuadroResponsavel,
    {
      provide: QUADROS_DO_PERFIL,
      useFactory: (...quadros: unknown[]) => quadros,
      inject: [QuadroGestor, QuadroProfessor, QuadroCuidador, QuadroResponsavel],
    },
  ],
})
export class InicioModule {}
