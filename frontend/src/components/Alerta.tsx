import type { ReactNode } from 'react';

// Alerta de erro (design.md, seção 2): fundo e borda da cor de erro com
// transparência e texto na versão "texto", que passa no contraste AA.
export function Alerta({ children }: { children: ReactNode }) {
  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/35 bg-destructive/12 p-3 text-base text-destructive-foreground"
    >
      {children}
    </div>
  );
}
