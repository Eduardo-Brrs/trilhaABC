import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { HashDeSenha } from './hash-de-senha';

// Custo 10, o mesmo do seed (Spec 0002).
const CUSTO = 10;

@Injectable()
export class BcryptHashDeSenha extends HashDeSenha {
  gerar(senha: string): Promise<string> {
    return bcrypt.hash(senha, CUSTO);
  }

  comparar(senha: string, hash: string): Promise<boolean> {
    return bcrypt.compare(senha, hash);
  }
}
