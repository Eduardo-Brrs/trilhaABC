import { ProfissionaisFalsos, profissional } from '../../../test/falsos/profissionais-falsos';
import { CriancasSemCuidador } from '../excecoes/criancas-sem-cuidador';
import { ProfessorComTurmasAtivas } from '../excecoes/professor-com-turmas-ativas';
import { SubstitutoInvalido } from '../excecoes/substituto-invalido';
import { UltimoGestorAtivo } from '../excecoes/ultimo-gestor-ativo';
import type { Substituicoes } from '../tipos';
import { RegraCuidador } from './regra-cuidador';
import { RegraDePerfil, type ContextoDeRetirada } from './regra-de-perfil';
import { RegraGestor } from './regra-gestor';
import { RegraProfessor } from './regra-professor';

function contexto(substituicoes: Partial<Substituicoes> = {}): ContextoDeRetirada {
  return {
    escolaId: 1,
    profissionalId: 1,
    substituicoes: { turmas: [], criancas: [], ...substituicoes },
  };
}

describe('Regras por perfil', () => {
  it('RegraGestor lança UltimoGestorAtivo quando não há outro gestor ativo e passa quando há', async () => {
    const sozinho = new RegraGestor(new ProfissionaisFalsos([profissional(1, ['GESTOR'])]));
    await expect(sozinho.verificarRetirada(contexto())).rejects.toThrow(UltimoGestorAtivo);

    const comOutro = new RegraGestor(
      new ProfissionaisFalsos([profissional(1, ['GESTOR']), profissional(2, ['GESTOR'])]),
    );
    await expect(comOutro.verificarRetirada(contexto())).resolves.toBeUndefined();
  });

  it('RegraProfessor lança ProfessorComTurmasAtivas com a lista das turmas sem substituição e passa com todas substituídas', async () => {
    const repo = new ProfissionaisFalsos([
      profissional(1, ['PROFESSOR']),
      profissional(2, ['PROFESSOR']),
    ]);
    repo.turmasPorProfessor.set(1, [
      { id: 10, nome: 'Pré II A' },
      { id: 11, nome: '1º ano B' },
    ]);
    const regra = new RegraProfessor(repo);

    const erro = await regra
      .verificarRetirada(contexto({ turmas: [{ turmaId: 10, professorId: 2 }] }))
      .catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(ProfessorComTurmasAtivas);
    expect((erro as ProfessorComTurmasAtivas).turmas).toEqual([{ id: 11, nome: '1º ano B' }]);

    const completo = contexto({
      turmas: [
        { turmaId: 10, professorId: 2 },
        { turmaId: 11, professorId: 2 },
      ],
    });
    await expect(regra.verificarRetirada(completo)).resolves.toBeUndefined();
    expect((await regra.aplicarRetirada(completo)).turmas).toHaveLength(2);
  });

  it('RegraCuidador lança CriancasSemCuidador só para as crianças sem outro cuidador ativo', async () => {
    const repo = new ProfissionaisFalsos([
      profissional(1, ['CUIDADOR']),
      profissional(3, ['CUIDADOR']),
    ]);
    // O repositório já devolve só as crianças sem outro cuidador ativo.
    repo.criancasPorCuidador.set(1, [{ id: 20, nome: 'Lucas Silva' }]);
    const regra = new RegraCuidador(repo);

    const erro = await regra.verificarRetirada(contexto()).catch((e: unknown) => e);
    expect(erro).toBeInstanceOf(CriancasSemCuidador);
    expect((erro as CriancasSemCuidador).criancas).toEqual([{ id: 20, nome: 'Lucas Silva' }]);

    const completo = contexto({ criancas: [{ criancaId: 20, cuidadorId: 3 }] });
    await expect(regra.verificarRetirada(completo)).resolves.toBeUndefined();
    expect(await regra.aplicarRetirada(completo)).toEqual({
      turmas: [],
      criancas: [{ criancaId: 20, cuidadorId: 3 }],
    });
  });

  it('as regras lançam SubstitutoInvalido para substituto desativado, de outra escola, sem o perfil ou igual ao profissional alterado', async () => {
    const repo = new ProfissionaisFalsos([
      profissional(1, ['PROFESSOR']),
      profissional(2, ['PROFESSOR'], { status: 'DESATIVADO' }),
      profissional(3, ['PROFESSOR'], { escolaId: 2 }),
      profissional(4, ['CUIDADOR']),
    ]);
    repo.turmasPorProfessor.set(1, [{ id: 10, nome: 'Pré II A' }]);
    const regra = new RegraProfessor(repo);
    for (const substituto of [2, 3, 4, 1]) {
      await expect(
        regra.verificarRetirada(contexto({ turmas: [{ turmaId: 10, professorId: substituto }] })),
      ).rejects.toThrow(SubstitutoInvalido);
    }
  });

  it('as três regras herdam de RegraDePerfil', () => {
    const repo = new ProfissionaisFalsos();
    for (const regra of [
      new RegraGestor(repo),
      new RegraProfessor(repo),
      new RegraCuidador(repo),
    ]) {
      expect(regra).toBeInstanceOf(RegraDePerfil);
    }
  });
});
