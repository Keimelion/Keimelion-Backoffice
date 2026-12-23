import type { Page, Route } from '@playwright/test'
import type { AdminListsListResponseInput } from '@keimelion/sdk/schemas'
import { LISTS_LIST_RESPONSE } from './support/api-fixtures'
import { buildPng } from './support/build-png'
import { expect, signIn, test } from './support/test'

const HTTP_OK = 200
const HTTP_NO_CONTENT = 204
const CORS_HEADERS = {
  'access-control-allow-origin': '*',
  'access-control-allow-headers': '*',
  'access-control-allow-methods': 'GET, PATCH, OPTIONS',
}
const COVER_PHOTO = { name: 'cover.png', mimeType: 'image/png', buffer: buildPng(1500, 1000) }

const INSPIRATION_LISTS_RESPONSE: AdminListsListResponseInput = {
  ...LISTS_LIST_RESPONSE,
  items: LISTS_LIST_RESPONSE.items.map((list) => ({
    ...list,
    isInspiration: true,
    language: 'en',
    owner: list.owner === null ? null : { ...list.owner, role: 'creator' },
  })),
}

async function mockInspirationLists(page: Page): Promise<void> {
  const [list] = INSPIRATION_LISTS_RESPONSE.items
  await page.route(
    (url) => url.pathname.startsWith('/v1/admin/lists'),
    async (route: Route) => {
      const method = route.request().method()
      if (method === 'OPTIONS') {
        await route.fulfill({ status: HTTP_NO_CONTENT, headers: CORS_HEADERS })
        return
      }
      const json = method === 'PATCH' ? { list } : INSPIRATION_LISTS_RESPONSE
      await route.fulfill({ status: HTTP_OK, headers: CORS_HEADERS, json })
    },
  )
}

test('an admin crops a cover and uploads it to an inspiration list', async ({ page }) => {
  await signIn(page)
  await mockInspirationLists(page)
  await page.getByRole('link', { name: 'Lists' }).click()
  await page.getByRole('button', { name: 'Update Birthday' }).click()

  const fileChooserOpened = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: 'Add a cover' }).click()
  const fileChooser = await fileChooserOpened
  await fileChooser.setFiles(COVER_PHOTO)
  const cropDialog = page.getByRole('dialog', { name: 'Crop the cover' })
  await expect(cropDialog.getByRole('button', { name: 'Use this photo' })).toBeEnabled()
  await cropDialog.getByRole('button', { name: 'Use this photo' }).click()
  await expect(cropDialog).toHaveCount(0)
  await expect(page.getByRole('img', { name: 'Cover of the list' })).toBeVisible()

  const uploadRequested = page.waitForRequest((request) => request.method() === 'PATCH')
  await page.getByRole('button', { name: 'Save changes' }).click()
  const upload = await uploadRequested
  expect(await upload.headerValue('content-type')).toContain('multipart/form-data')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
