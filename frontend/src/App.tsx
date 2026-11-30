import { QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { createBrowserRouter, redirect, RouterProvider, type RouteObject } from 'react-router';
import { ErroNaoAutenticado } from '@/api/cliente';
import { consultaEu, type UsuarioLogado } from '@/auth/autenticacao';
import { LayoutPainel } from '@/layout/LayoutPainel';
import { Inicio } from '@/paginas/Inicio';
import { Login } from '@/paginas/Login';
import { TrocarSenha } from '@/paginas/TrocarSenha';

// Um 401 em qualquer consulta leva ao login (Spec 0003).
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (erro) => {
      if (erro instanceof ErroNaoAutenticado) {
        queryClient.clear();
        void roteador?.navigate('/login');
      }
    },
  }),
});

async function usuarioDaSessao(): Promise<UsuarioLogado | null> {
  try {
    return await queryClient.ensureQueryData(consultaEu);
  } catch (erro) {
    if (erro instanceof ErroNaoAutenticado) return null;
    throw erro;
  }
}

// Loaders só conferem a sessão e redirecionam (ADR 0018). Os dados das
// telas vêm do TanStack Query (ADR 0012).
async function exigirSessao() {
  const usuario = await usuarioDaSessao();
  if (!usuario) return redirect('/login');
  if (usuario.deveTrocarSenha) return redirect('/trocar-senha');
  return null;
}

async function exigirTrocaDeSenha() {
  const usuario = await usuarioDaSessao();
  if (!usuario) return redirect('/login');
  if (!usuario.deveTrocarSenha) return redirect('/');
  return null;
}

export const rotas: RouteObject[] = [
  { path: '/login', element: <Login /> },
  { path: '/trocar-senha', element: <TrocarSenha />, loader: exigirTrocaDeSenha },
  {
    element: <LayoutPainel />,
    loader: exigirSessao,
    children: [{ index: true, element: <Inicio /> }],
  },
];

// Criado quando o App monta (e não ao importar o módulo), para os testes
// poderem importar as rotas sem iniciar a navegação do navegador.
let roteador: ReturnType<typeof createBrowserRouter> | null = null;

export function App() {
  const [router] = useState(() => (roteador = createBrowserRouter(rotas)));
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
