import type { ReactNode } from 'react';
import { Label } from '@/components/ui/label';

// Label sempre visível acima do campo (design.md, seção 6.1).
export function Campo({
  id,
  rotulo,
  children,
}: {
  id: string;
  rotulo: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{rotulo}</Label>
      {children}
    </div>
  );
}
