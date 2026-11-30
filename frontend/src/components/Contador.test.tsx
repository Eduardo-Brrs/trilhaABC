import { render, screen } from '@testing-library/react';
import { Contador } from './Contador';

describe('Contador', () => {
  it('mostra quantos caracteres ainda cabem no campo (RG08)', () => {
    render(<Contador id="c" valor="abcde" maximo={300} />);
    expect(screen.getByText('295 caracteres restantes')).toBeInTheDocument();
  });
});
