import { type Locator, type Page } from '@playwright/test'
export async function pick(trigger: Locator, value: string) {
  await trigger.click()
  await trigger
    .page()
    .getByRole('option')
    .and(trigger.page().locator('[data-value="' + value + '"]'))
    .click()
}
export async function createLocalProject(page: Page) {
  const dialog = page.locator('.importPhoto')
  await pick(dialog.getByRole('combobox', { name: 'Background' }), '0')
  await dialog.getByRole('button', { name: 'Create project', exact: true }).click()
}
