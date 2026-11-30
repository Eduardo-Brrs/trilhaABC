import { Module } from '@nestjs/common';
import { BcryptHashDeSenha } from './bcrypt-hash-de-senha';
import { HashDeSenha } from './hash-de-senha';

// Quem pede o contrato HashDeSenha recebe a implementação com bcrypt.
@Module({
  providers: [{ provide: HashDeSenha, useClass: BcryptHashDeSenha }],
  exports: [HashDeSenha],
})
export class SegurancaModule {}
