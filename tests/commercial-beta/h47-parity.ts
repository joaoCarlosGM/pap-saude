import { expect, type Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { welcome, incompleteDraft } from '../mission04-e/premium-ui';

const clock = new Date('2026-12-08T15:00:00Z');
const modules = ['dashboard', 'registro', 'agenda', 'pacientes', 'protocolos', 'configuracoes'];

export async function capturePresentation(page: Page, origin: string, output: string, surface: string) {
  await page.clock.setFixedTime(clock);
  await page.emulateMedia({ colorScheme: 'light', reducedMotion: 'reduce' });
  await page.goto(origin + '/vitrine/dashboard');
  await welcome(page, true);

  const samples = [];
  for (const width of [390, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of modules) {
      await page.goto(origin + '/vitrine/' + route);
      await welcome(page, false);
      const main = page.locator('main');
      await expect(main.locator('h1').first()).toBeVisible();
      await page.evaluate(() => document.fonts.ready.then(() => undefined));
      const name = route + '-' + width;
      const screenshot = await main.screenshot({
        animations: 'disabled',
        caret: 'hide',
        path: output + '/h47-' + surface + '-' + name + '.png',
      });
      samples.push({ name, screenshot, text: await main.innerText() });
    }
  }

  await page.goto(origin + '/vitrine/registro');
  await welcome(page, false);
  await incompleteDraft(page, 'Pessoa Sintética Paridade');
  await expect(page.locator('[data-meows-status]')).toHaveAttribute('data-meows-status', 'INCOMPLETO');
  await expect(page.locator('[data-meows-score]')).toHaveAttribute('data-meows-score', '—');
  await page.getByRole('button', { name: 'Salvar Registro', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Registro demonstrativo salvo', exact: true })).toBeDisabled();
  return samples;
}

export function comparePresentation(
  local: Awaited<ReturnType<typeof capturePresentation>>,
  commercial: Awaited<ReturnType<typeof capturePresentation>>,
) {
  expect(local.map(sample => sample.name)).toEqual(commercial.map(sample => sample.name));
  const differences = local.map((sample, index) => {
    const target = commercial[index];
    const actual = PNG.sync.read(sample.screenshot);
    const expected = PNG.sync.read(target.screenshot);
    return {
      name: sample.name,
      sameText: sample.text === target.text,
      samePixels: actual.width === expected.width && actual.height === expected.height &&
        actual.data.equals(expected.data),
    };
  }).filter(result => !result.sameText || !result.samePixels);
  expect(differences, 'H47 presentation mismatch by route and viewport').toEqual([]);
}
