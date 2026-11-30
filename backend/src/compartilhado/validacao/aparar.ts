import { Transform } from 'class-transformer';

/** RG02: descarta os espaços no início e no fim dos textos. */
export const Aparar = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value));

/** RG02: e-mail sem espaços nas pontas e em minúsculas. */
export const EmailNormalizado = (): PropertyDecorator =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  );
