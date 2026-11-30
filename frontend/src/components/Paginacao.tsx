import { Button } from '@/components/ui/button';

const POR_PAGINA = 20;

interface Props {
  pagina: number;
  total: number;
  aoMudar: (pagina: number) => void;
}

// Navegação entre páginas de 20 registros (RG09).
export function Paginacao({ pagina, total, aoMudar }: Props) {
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
  if (paginas === 1) return null;
  return (
    <nav aria-label="Paginação" className="flex items-center gap-3">
      <Button variant="outline" disabled={pagina <= 1} onClick={() => aoMudar(pagina - 1)}>
        Anterior
      </Button>
      <span className="text-sm text-muted-foreground">
        Página {pagina} de {paginas}
      </span>
      <Button variant="outline" disabled={pagina >= paginas} onClick={() => aoMudar(pagina + 1)}>
        Próxima
      </Button>
    </nav>
  );
}
