import {
  registerDecorator,
  ValidatorConstraint,
  type ValidationOptions,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { CAMPO_INCORRETO } from './mensagens';

// DDDs brasileiros válidos (lista da Anatel).
const DDDS = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43,
  44, 45, 46, 47, 48, 49, 51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77,
  79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91, 92, 93, 94, 95, 96, 97, 98, 99,
]);

// RG05 do documento de requisitos: (XX) XXXX-XXXX para fixo ou
// (XX) 9XXXX-XXXX para celular, com DDD brasileiro válido.
@ValidatorConstraint({ name: 'telefone' })
export class ValidadorTelefone implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    if (typeof valor !== 'string') return false;
    const partes = /^\((\d{2})\) (9\d{4}|\d{4})-\d{4}$/.exec(valor);
    return partes !== null && DDDS.has(Number(partes[1]));
  }

  defaultMessage(): string {
    return CAMPO_INCORRETO;
  }
}

/** Decorator usado nos DTOs: `@Telefone()`. */
export function Telefone(opcoes?: ValidationOptions): PropertyDecorator {
  return (alvo: object, propriedade: string | symbol) => {
    registerDecorator({
      target: alvo.constructor,
      propertyName: propriedade as string,
      options: opcoes,
      validator: ValidadorTelefone,
    });
  };
}
