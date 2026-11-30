import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { Button } from '@/components/ui/button';
import { consultaEu, sair } from '@/auth/autenticacao';
import { itensDoMenu } from '@/menu/itens-do-menu';

// Layout do painel (design.md, seção 6.1): menu lateral fixo de 240px, com o
// nome do usuário, os itens dos seus perfis (RF-01.8) e o botão Sair (RF-01.5).
export function LayoutPainel() {
  const { data: usuario } = useSuspenseQuery(consultaEu);
  const queryClient = useQueryClient();
  const navegar = useNavigate();

  const logout = useMutation({
    mutationFn: sair,
    onSettled: () => {
      queryClient.clear();
      void navegar('/login');
    },
  });

  return (
    <div className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 flex w-60 flex-col border-r bg-card">
        <p className="px-4 py-4 text-lg font-medium">Trilha ABC</p>
        <nav aria-label="Menu principal" className="flex-1 space-y-1 px-2">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `block rounded-lg px-3 py-2 text-base ${
                isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'
              }`
            }
          >
            Início
          </NavLink>
          {itensDoMenu(usuario.perfis).map((item) => (
            <NavLink
              key={item.caminho}
              to={item.caminho}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-base ${
                  isActive ? 'bg-primary/10 text-primary' : 'text-muted-foreground hover:bg-muted'
                }`
              }
            >
              {item.rotulo}
            </NavLink>
          ))}
        </nav>
        <div className="space-y-2 border-t p-4">
          <p className="text-sm text-muted-foreground">{usuario.nome}</p>
          <Button variant="outline" onClick={() => logout.mutate()} disabled={logout.isPending}>
            Sair
          </Button>
        </div>
      </aside>
      <main className="ml-60 p-6">
        <Outlet />
      </main>
    </div>
  );
}
