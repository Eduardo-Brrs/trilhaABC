import {
  registerDecorator,
  ValidatorConstraint,
  type ValidationOptions,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { CAMPO_INCORRETO } from './mensagens';

// Senha: de 8 a 72 caracteres, com pelo menos uma letra e um número
// (documento de requisitos, RF01, nota 7). Implementa a interface do
// class-validator, que exige o método validate (Spec 0003).
@ValidatorConstraint({ name: 'senha' })
export class ValidadorSenha implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    if (typeof valor !== 'string') return false;
    return valor.length >= 8 && valor.length <= 72 && /\p{L}/u.test(valor) && /[0-9]/.test(valor);
  }

  defaultMessage(): string {
    return CAMPO_INCORRETO;
  }
}

/** Decorator usado nos DTOs: `@Senha()`. */
export function Senha(opcoes?: ValidationOptions): PropertyDecorator {
  return (alvo: object, propriedade: string | symbol) => {
    registerDecorator({
      target: alvo.constructor,
      propertyName: propriedade as string,
      options: opcoes,
      validator: ValidadorSenha,
    });
  };
}
