// Caracteres restantes, para campos de texto com mais de 200 caracteres (RG08).
export function Contador({ id, valor, maximo }: { id: string; valor: string; maximo: number }) {
  return (
    <p id={id} className="text-sm text-muted-foreground" aria-live="polite">
      {maximo - valor.length} caracteres restantes
    </p>
  );
}
