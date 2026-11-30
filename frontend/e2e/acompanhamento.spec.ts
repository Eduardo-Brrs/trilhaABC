import { expect, test } from '@playwright/test';
import { entrarNoPainel, escolher, semViolacoesDeAcessibilidade } from './ajudantes';
import {
  ATIVIDADE_REALIZADA,
  CRIANCA,
  CUIDADOR,
  GESTOR,
  OBSERVACAO_REALIZADA,
  OUTRA_CRIANCA,
  OUTRO_RESPONSAVEL,
  PROFESSOR,
  TURMA_DO_PROFESSOR,
} from './dados';

// Spec 0012: tela de Acompanhamento.
test('o gestor escolhe uma criança e vê a atividade concluída com o feedback e as observações', async ({
  page,
}) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.getByRole('navigation').getByRole('link', { name: 'Acompanhamento' }).click();
  await escolher(page, 'Criança', `${OUTRA_CRIANCA} – ${TURMA_DO_PROFESSOR}`);
  const linha = page.getByRole('row', { name: new RegExp(ATIVIDADE_REALIZADA) });
  await expect(linha).toContainText('Concluída');
  await expect(linha).toContainText('08:40');
  await expect(linha).toContainText('Calma / Calma');
  await expect(linha).toContainText(OUTRO_RESPONSAVEL.nome);
  await semViolacoesDeAcessibilidade(page);

  await linha.getByRole('button', { name: ATIVIDADE_REALIZADA }).click();
  await expect(page.getByRole('dialog')).toContainText(OBSERVACAO_REALIZADA);
});

test('criança sem atividade concluída mostra "Nenhuma atividade realizada"', async ({ page }) => {
  await entrarNoPainel(page, GESTOR.email);
  await page.goto('/acompanhamento');
  await escolher(page, 'Criança', `${CRIANCA} – ${TURMA_DO_PROFESSOR}`);
  await expect(page.getByText('Nenhuma atividade realizada')).toBeVisible();
  await expect(page.getByText('Nenhum assunto pendente. Tudo em dia!')).toBeVisible();
});

test('o item "Acompanhamento" aparece no menu do gestor, do professor e do cuidador, e não aparece para o responsável', async ({
  page,
}) => {
  for (const email of [GESTOR.email, PROFESSOR.email, CUIDADOR.email]) {
    await entrarNoPainel(page, email);
    await expect(
      page.getByRole('navigation').getByRole('link', { name: 'Acompanhamento' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Sair' }).click();
  }
  await entrarNoPainel(page, OUTRO_RESPONSAVEL.email);
  await expect(
    page.getByRole('navigation').getByRole('link', { name: 'Acompanhamento' }),
  ).toHaveCount(0);
});
