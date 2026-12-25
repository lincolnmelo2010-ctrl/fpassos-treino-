import { test, expect } from '@playwright/test';

// Mobile browser, clean account and the original offline synchronization
// contract. No real user data or AI call.
test.use({
  storageState: { cookies: [], origins: [] },
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  extraHTTPHeaders: { 'x-forwarded-for': '10.111.2.224' },
});

test('FPassos mobile PWA and offline training set survive reconnection without duplicates', async ({ page, context }) => {
  test.setTimeout(90_000);
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page.locator('link[rel="manifest"]')).toHaveAttribute('href', '/manifest.json');
  const manifestResponse = await page.request.get('/manifest.json');
  expect(manifestResponse.ok()).toBeTruthy();
  const manifest = await manifestResponse.json();
  expect(manifest).toMatchObject({ name: 'FPassos Treino', lang: 'pt-BR', display: 'standalone', start_url: '/' });
  expect(manifest.icons).toEqual(expect.arrayContaining([
    expect.objectContaining({ sizes: '192x192', purpose: 'any' }),
    expect.objectContaining({ sizes: '512x512', purpose: 'any' }),
    expect.objectContaining({ sizes: '512x512', purpose: 'maskable' }),
  ]));

  await expect.poll(() => page.evaluate(async () =>
    (await navigator.serviceWorker.getRegistration())?.active?.state ?? null,
  ), { timeout: 30_000 }).toBe('activated');
  const registered = await page.request.post('/api/auth/register', {
    data: { displayName: 'Aluno PWA (teste)', email: `fpassos-pwa-${crypto.randomUUID()}@test.dev`, password: 'supersecret' },
  });
  expect(registered.ok()).toBeTruthy();
  const catalog = await (await page.request.get('/api/exercises')).json() as { name: string; id: string }[];
  const exercise = catalog.find((item) => item.name === 'Barbell bench press');
  expect(exercise).toBeTruthy();
  const started = await page.request.post('/api/sessions', { data: {} });
  expect(started.status()).toBe(201);
  const { id } = (await started.json()) as { id: string };
  const added = await page.request.post(`/api/sessions/${id}/exercises`, {
    data: { exerciseId: exercise!.id, targetSets: 3, targetRepsMin: 8, targetRepsMax: 12, targetRIR: 2, restSec: 90 },
  });
  expect(added.status()).toBe(201);

  await page.goto(`/session/${id}`);
  const confirm = page.getByRole('button', { name: 'Confirmar a série 1' });
  await expect(confirm).toBeVisible();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  // A full navigation primes the original NetworkFirst pages cache.
  await page.reload();
  await expect(confirm).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const cache = await caches.open('pages');
    return !!(await cache.match(location.href));
  })).toBe(true);

  try {
    await context.setOffline(true);
    await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
    await confirm.click();
    await expect(page.getByText('Offline · 1 pendente', { exact: true })).toBeVisible();
    // Playwright's separate API request transport still sees the real server.
    // The offline browser cannot have sent the queued set.
    expect((await (await page.request.get(`/api/sessions/${id}`)).json()).sets).toEqual([]);

    // Opening the cached session after a reload must keep the IndexedDB queue.
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByText('Offline · 1 pendente', { exact: true })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  } finally {
    await context.setOffline(false);
  }
  await expect.poll(async () => {
    const session = await (await page.request.get(`/api/sessions/${id}`)).json();
    return session.sets.map((set: { setNumber: number }) => set.setNumber);
  }, { timeout: 30_000 }).toEqual([1]);
  await expect(page.getByText('Offline · 1 pendente', { exact: true })).toHaveCount(0);
  await page.reload();
  const final = await (await page.request.get(`/api/sessions/${id}`)).json();
  expect(final.sets).toHaveLength(1);
  expect(final.sets[0].exerciseId).toBe(exercise!.id);
});
