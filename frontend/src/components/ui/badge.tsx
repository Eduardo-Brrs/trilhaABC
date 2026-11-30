import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from 'cn';
import { Slot } from 'radix-ui';

// Badge de status do design.md (seção 7): fundo da cor a 12%, borda a 35% e
// texto na versão "texto", que passa no contraste AA.
const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        sucesso: 'border-success/35 bg-success/12 text-success-foreground',
        aviso: 'border-warning/35 bg-warning/12 text-warning-foreground',
        erro: 'border-destructive/35 bg-destructive/12 text-destructive-foreground',
        inativo: 'border-transparent bg-muted text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'inativo',
    },
  },
);

function Badge({
  className,
  variant = 'inativo',
  asChild = false,
  ...props
}: React.ComponentProps<'span'> & VariantProps<typeof badgeVariants> & { asChild?: boolean }) {
  const Comp = asChild ? Slot.Root : 'span';

  return (
    <Comp
      data-slot="badge"
      data-variant={variant}
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
