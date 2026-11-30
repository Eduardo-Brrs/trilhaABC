import type { ReactNode } from 'react';

// Mensagem de sucesso (RG10), com as cores de sucesso do design.md.
export function AvisoDeSucesso({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="rounded-lg border border-success/35 bg-success/12 p-3 text-base text-success-foreground"
    >
      {children}
    </div>
  );
}
