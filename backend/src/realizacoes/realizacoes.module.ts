import { Module } from '@nestjs/common';
import { AtividadesModule } from '../atividades/atividades.module';
import { CriancasModule } from '../criancas/criancas.module';
import { RealizacaoController } from './realizacao.controller';
import { RealizacaoRepositorio } from './realizacao.repositorio';
import { RealizacaoService } from './realizacao.service';
import { TypeOrmRealizacaoRepositorio } from './typeorm-realizacao.repositorio';

@Module({
  imports: [CriancasModule, AtividadesModule],
  controllers: [RealizacaoController],
  providers: [
    RealizacaoService,
    { provide: RealizacaoRepositorio, useClass: TypeOrmRealizacaoRepositorio },
  ],
})
export class RealizacoesModule {}
