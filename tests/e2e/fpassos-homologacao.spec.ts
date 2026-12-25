import { test, expect, type Page } from '@playwright/test';

// No language cookie: the real default must be pt-BR. Synthetic accounts only.
// The Playwright server is configured with LLM_PROVIDER=demo; no paid calls.
test.use({
  storageState: { cookies: [], origins: [] },
  extraHTTPHeaders: { 'x-forwarded-for': '10.111.2.223' },
});

async function register(page: Page) {
  const response = await page.request.post('/api/auth/register', {
    data: {
      displayName: 'Aluno FPassos (teste)',
      email: `fpassos-homolog-${crypto.randomUUID()}@test.dev`,
      password: 'supersecret',
    },
  });
  expect(response.ok()).toBeTruthy();
}

test('Portuguese training template, logged set, history and language switch preserve the data', async ({ page }) => {
  test.setTimeout(60_000);
  await register(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'FPassos Treino' })).toBeVisible();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('main img[src="/icons/fpassos/felipe.webp"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.goto('/programs/new');
  await expect(page.getByLabel('Fase', { exact: true })).toHaveValue('Hipertrofia');
  await page.getByRole('button', { name: 'Criar programa', exact: true }).click();
  await expect(page.getByText('Informe o nome.', { exact: true })).toBeVisible();

  await page.goto('/programs/new/template');
  const templates = page.getByRole('button', { name: 'Usar este modelo' });
  await expect(templates).toHaveCount(11);
  const created = page.waitForResponse((r) =>
    r.url().endsWith('/api/programs/from-template') && r.request().method() === 'POST',
  );
  await templates.first().click();
  const createdResponse = await created;
  expect(createdResponse.status()).toBe(201);
  const { id } = (await createdResponse.json()) as { id: string };
  await page.waitForURL(`/programs/${id}`);
  const program = await (await page.request.get(`/api/programs/${id}`)).json();
  expect(program.workouts[0].name).toBe('Dia 1 — Desenvolvimento');
  expect(program.workouts[0].exercises.length).toBeGreaterThan(0);

  const startResponse = await page.request.post('/api/sessions', {
    data: { workoutId: program.workouts[0].id },
  });
  expect(startResponse.status()).toBe(201);
  const { id: sessionId } = (await startResponse.json()) as { id: string };
  await page.goto(`/session/${sessionId}`);
  const logged = page.waitForResponse((r) =>
    r.url().endsWith(`/api/sessions/${sessionId}/sets`) && r.request().method() === 'POST',
  );
  await page.getByRole('button', { name: 'Confirmar a série 1' }).click();
  expect((await logged).status()).toBe(201);
  await page.getByRole('button', { name: 'Concluir', exact: true }).click();
  await page.getByRole('button', { name: 'Concluir a sessão', exact: true }).click();
  await expect(page).toHaveURL('/');

  const saved = await (await page.request.get(`/api/sessions/${sessionId}`)).json();
  expect(saved.finishedAt).toBeTruthy();
  expect(saved.sets).toHaveLength(1);
  await page.goto(`/history/${sessionId}`);
  await expect(page.getByRole('heading', { name: 'Dia 1 — Desenvolvimento' })).toBeVisible();

  await page.getByRole('button', { name: 'Mudar idioma' }).click();
  await page.getByRole('menuitem', { name: 'Inglês', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page.getByRole('navigation')).toContainText('History');
  await page.getByRole('button', { name: 'Change language' }).click();
  await page.getByRole('menuitem', { name: 'Portuguese', exact: true }).click();
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.getByRole('navigation')).toContainText('Histórico');
  expect(await (await page.request.get(`/api/sessions/${sessionId}`)).json()).toEqual(saved);
});

test('Portuguese demo coach answers through the original generation, chat and today routes', async ({ page }) => {
  test.setTimeout(60_000);
  await register(page);
  const debrief = await page.request.post('/api/coach');
  expect(debrief.ok()).toBeTruthy();
  expect((await debrief.json()).response).toContain('Resumo semanal');
  const chat = await page.request.post('/api/coach/chat', {
    data: { message: 'Como melhorar meu treino de supino?' },
  });
  expect(chat.ok()).toBeTruthy();
  expect(await chat.text()).toContain('supino');
  expect(chat.headers()['x-conversation-id']).toBeTruthy();

  const generated = await page.request.post('/api/programs/generate', {
    data: { goal: 'Treino de hipertrofia três vezes por semana' },
  });
  expect(generated.ok()).toBeTruthy();
  const { program } = await generated.json();
  expect(program.phase).toBe('Hipertrofia');
  expect(program.workouts.length).toBeGreaterThan(0);

  const today = await page.request.post('/api/coach/today', {
    data: { minutes: 45, focus: 'FULL_BODY' },
  });
  expect(today.ok()).toBeTruthy();
  expect((await today.json()).workout.name).toBe('Corpo inteiro - 45 min');
  // Drafting does not save a program or start a training session.
  expect(await (await page.request.get('/api/programs')).json()).toEqual([]);
  expect(await (await page.request.get('/api/sessions')).json()).toEqual([]);
});
