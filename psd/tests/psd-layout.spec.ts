import { expect, test } from '@playwright/test';
import { existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const samplePath = resolve('fixtures/sample.psd');

test.beforeAll(() => {
  if (!existsSync(samplePath)) {
    const result = spawnSync('npm', ['run', 'create-sample'], { stdio: 'inherit' });
    if (result.status !== 0) {
      throw new Error('Failed to create sample PSD fixture');
    }
  }
});

test('uploads sample PSD, parses layers, previews scoped JSON, and downloads JSON', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  await page.goto('/');
  await page.locator('input[type="file"]').setInputFiles(samplePath);
  await expect(page.getByText('sample.psd')).toBeVisible();

  await page.getByRole('button', { name: '분석하기' }).click();

  const layerTree = page.locator('.layer-tree');
  await expect(page.getByText('900px')).toBeVisible();
  await expect(page.getByText('520px')).toBeVisible();
  await expect(layerTree.locator('.tree-row').filter({ hasText: 'Hero Banner' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Build pages from PSD structure/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Start Export/ })).toBeVisible();
  await expect(page.locator('.json-preview')).toContainText('"width": 900');
  await expect(page.locator('.json-preview')).toContainText('"visible": false');
  await expect(page.locator('.json-preview')).toContainText('"textContent": "Start Export"');

  await layerTree.locator('.tree-row').filter({ hasText: 'CTA Button Group' }).click();
  await expect(page.getByText('선택 레이어 상세')).toBeVisible();
  await expect(page.locator('.details-panel')).toContainText('Hero Banner / CTA Button Group');

  await page.getByRole('button', { name: '선택 부분' }).click();
  await expect(page.getByText(/선택 범위: Hero Banner \/ CTA Button Group/)).toBeVisible();
  await expect(page.locator('.json-preview')).toContainText('"mode": "selected"');
  await expect(page.locator('.json-preview')).toContainText('"btn_primary_text"');
  await expect(page.locator('.json-preview')).not.toContainText('"Hidden Old Menu"');

  const download = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: '선택 다운로드' }).click(),
  ]).then(([downloadResult]) => downloadResult);
  expect(download.suggestedFilename()).toBe('sample.CTA-Button-Group.layout.json');

  expect(consoleErrors).toEqual([]);
});
