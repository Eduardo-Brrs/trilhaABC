import {
  registerDecorator,
  ValidatorConstraint,
  type ValidationOptions,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { CAMPO_INCORRETO } from './mensagens';

// RG03 do documento de requisitos: de 3 a 120 caracteres, apenas letras
// (inclusive acentuadas), espaços, apóstrofo e hífen, com pelo menos nome e
// sobrenome.
@ValidatorConstraint({ name: 'nomePessoa' })
export class ValidadorNomePessoa implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    if (typeof valor !== 'string') return false;
    const nome = valor.trim();
    if (nome.length < 3 || nome.length > 120) return false;
    if (!/^[\p{L}' -]+$/u.test(nome)) return false;
    return nome.split(/\s+/).filter((parte) => /\p{L}/u.test(parte)).length >= 2;
  }

  defaultMessage(): string {
    return CAMPO_INCORRETO;
  }
}

/** Decorator usado nos DTOs: `@NomePessoa()`. */
export function NomePessoa(opcoes?: ValidationOptions): PropertyDecorator {
  return (alvo: object, propriedade: string | symbol) => {
    registerDecorator({
      target: alvo.constructor,
      propertyName: propriedade as string,
      options: opcoes,
      validator: ValidadorNomePessoa,
    });
  };
}
