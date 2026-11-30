import { QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { queryClient, rotas } from './App';

describe('App', () => {
  it('renderiza a tela de login na rota /login', () => {
    const router = createMemoryRouter(rotas, { initialEntries: ['/login'] });
    render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    );
    expect(screen.getByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.getByLabelText('E-mail *')).toBeInTheDocument();
    expect(screen.queryByText('Esqueci minha senha')).not.toBeInTheDocument();
  });
});
