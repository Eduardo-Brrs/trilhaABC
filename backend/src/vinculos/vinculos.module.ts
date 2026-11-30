import { Module } from '@nestjs/common';
import { CriancasModule } from '../criancas/criancas.module';
import { TypeOrmVinculoRepositorio } from './typeorm-vinculo.repositorio';
import { VinculoController } from './vinculo.controller';
import { VinculoRepositorio } from './vinculo.repositorio';
import { VinculoService } from './vinculo.service';

@Module({
  imports: [CriancasModule],
  controllers: [VinculoController],
  providers: [VinculoService, { provide: VinculoRepositorio, useClass: TypeOrmVinculoRepositorio }],
})
export class VinculosModule {}
