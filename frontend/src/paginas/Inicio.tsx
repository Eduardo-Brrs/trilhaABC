import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';
import { quadrosDoInicio } from '@/api/inicio';
import { Button } from '@/components/ui/button';

// Mensagem do RF23 do documento de requisitos (RF-11.6).
const SEM_PENDENCIAS = 'Nenhuma pendência no momento';

// Tela inicial por perfil (RF-11, protótipo do RF23): um quadro para cada
// perfil do usuário, com os avisos e os atalhos.
export function Inicio() {
  const quadros = useQuery({ queryKey: ['inicio'], queryFn: quadrosDoInicio });

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-medium">Início</h1>
      <div className="grid grid-cols-2 gap-6">
        {quadros.data?.map((quadro) => (
          <section
            key={quadro.perfil}
            aria-labelledby={`quadro-${quadro.perfil}`}
            className="space-y-4 rounded-xl border bg-card p-4"
          >
            <h2 id={`quadro-${quadro.perfil}`} className="text-lg font-medium">
              {quadro.titulo}
            </h2>
            {quadro.avisos.length === 0 ? (
              <p className="text-muted-foreground">{SEM_PENDENCIAS}</p>
            ) : (
              <ul className="space-y-2">
                {quadro.avisos.map((aviso) => (
                  <li key={aviso.texto}>
                    <Link
                      to={aviso.caminho}
                      className="text-primary underline-offset-4 hover:underline"
                    >
                      {aviso.texto}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              {quadro.atalhos.map((atalho) => (
                <Button key={atalho.caminho} variant="outline" asChild>
                  <Link to={atalho.caminho}>{atalho.rotulo}</Link>
                </Button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
