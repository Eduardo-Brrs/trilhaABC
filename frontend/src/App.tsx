import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createBrowserRouter, RouterProvider, type RouteObject } from 'react-router';
import { Inicio } from '@/paginas/Inicio';

// Rotas em data mode (ADR 0018). Os dados das telas vêm do TanStack Query
// (ADR 0012); os loaders servem só para conferir login e perfil.
export const rotas: RouteObject[] = [{ path: '/', element: <Inicio /> }];

const router = createBrowserRouter(rotas);
const queryClient = new QueryClient();

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
