import { render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { rotas } from './App';

describe('App', () => {
  it('renderiza a página inicial na rota /', () => {
    const router = createMemoryRouter(rotas, { initialEntries: ['/'] });
    render(<RouterProvider router={router} />);
    expect(screen.getByRole('heading', { name: 'TrilhaABC' })).toBeInTheDocument();
  });
});
