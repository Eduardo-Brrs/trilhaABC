import {
  registerDecorator,
  ValidatorConstraint,
  type ValidationOptions,
  type ValidatorConstraintInterface,
} from 'class-validator';
import { CAMPO_INCORRETO } from './mensagens';

/** CPF só com os dígitos, sem a máscara. */
export function somenteDigitos(valor: string): string {
  return valor.replace(/\D/g, '');
}

// RG04 do documento de requisitos: XXX.XXX.XXX-XX ou só os 11 dígitos,
// dígitos verificadores válidos e não todos iguais.
@ValidatorConstraint({ name: 'cpf' })
export class ValidadorCpf implements ValidatorConstraintInterface {
  validate(valor: unknown): boolean {
    if (typeof valor !== 'string') return false;
    if (!/^\d{11}$/.test(valor) && !/^\d{3}\.\d{3}\.\d{3}-\d{2}$/.test(valor)) return false;
    const digitos = somenteDigitos(valor);
    if (/^(\d)\1{10}$/.test(digitos)) return false;
    return (
      this.digitoVerificador(digitos, 9) === Number(digitos[9]) &&
      this.digitoVerificador(digitos, 10) === Number(digitos[10])
    );
  }

  defaultMessage(): string {
    return CAMPO_INCORRETO;
  }

  private digitoVerificador(digitos: string, tamanho: number): number {
    let soma = 0;
    for (let i = 0; i < tamanho; i++) soma += Number(digitos[i]) * (tamanho + 1 - i);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  }
}

/** Decorator usado nos DTOs: `@Cpf()`. */
export function Cpf(opcoes?: ValidationOptions): PropertyDecorator {
  return (alvo: object, propriedade: string | symbol) => {
    registerDecorator({
      target: alvo.constructor,
      propertyName: propriedade as string,
      options: opcoes,
      validator: ValidadorCpf,
    });
  };
}
