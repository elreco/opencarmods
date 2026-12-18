import { type Locator } from '@playwright/test'
export async function pick(trigger: Locator, value: string) {
  await trigger.click()
  await trigger
    .page()
    .getByRole('option')
    .and(trigger.page().locator('[data-value="' + value + '"]'))
    .click()
}
