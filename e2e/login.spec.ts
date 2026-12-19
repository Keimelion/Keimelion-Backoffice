import { expect, signIn, test } from './support/test'

test('an admin signs in and lands on the dashboard', async ({ page }) => {
  await signIn(page)

  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await expect(page.getByRole('heading', { name: /^Yesterday/ })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Last 30 days', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'New users — last 30 days' })).toBeVisible()
})
