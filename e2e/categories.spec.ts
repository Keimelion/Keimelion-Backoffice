import type { Locator, Page } from '@playwright/test'
import type {
  AdminCategoriesListResponseInput,
  AdminCategoriesReorderRequestInput,
} from '@keimelion/sdk/schemas'
import { expect, signIn, test } from './support/test'

const CORS_HEADERS = { 'access-control-allow-origin': '*' }
const FIXED_TIMESTAMP = '2026-01-15T10:00:00.000Z'
const BOOKS_ID = '11111111-1111-4111-8111-111111111111'
const DRAG_STEPS = 10

type Category = AdminCategoriesListResponseInput['items'][number]

function buildCategory(id: string, name: string, parentId: string | null): Category {
  return {
    id,
    parentId,
    translations: { en: name, fr: name },
    slug: name.toLowerCase(),
    depth: parentId === null ? 0 : 1,
    sortOrder: null,
    createdAt: FIXED_TIMESTAMP,
    updatedAt: FIXED_TIMESTAMP,
  }
}

async function openCategories(page: Page): Promise<AdminCategoriesReorderRequestInput[]> {
  const reorders: AdminCategoriesReorderRequestInput[] = []
  let items = [
    buildCategory(BOOKS_ID, 'Books', null),
    buildCategory('22222222-2222-4222-8222-222222222222', 'Games', null),
    buildCategory('33333333-3333-4333-8333-333333333333', 'Music', null),
    buildCategory('44444444-4444-4444-8444-444444444444', 'Novels', BOOKS_ID),
  ]
  await page.route('**/v1/admin/categories', (route) =>
    route.fulfill({ headers: CORS_HEADERS, json: { items } }),
  )
  await page.route('**/v1/admin/categories/order', async (route) => {
    if (route.request().method() !== 'PUT') {
      await route.fallback()
      return
    }
    const input = route.request().postDataJSON() as AdminCategoriesReorderRequestInput
    reorders.push(input)
    items = items.map((item) => {
      const position = input.categoryIds.indexOf(item.id)
      return position === -1 ? item : { ...item, sortOrder: position }
    })
    await route.fulfill({ status: 204, headers: CORS_HEADERS })
  })
  await signIn(page)
  await page.getByRole('link', { name: 'Categories' }).click()
  await expect(dragHandles(page)).toHaveCount(items.length)
  return reorders
}

function dragHandles(page: Page): Locator {
  return page.getByRole('button', { name: /^Drag / })
}

async function readOrder(page: Page): Promise<string[]> {
  const labels = await dragHandles(page).evaluateAll((handles) =>
    handles.map((handle) => handle.getAttribute('aria-label') ?? ''),
  )
  return labels.map((label) => label.split(' ')[1] ?? '')
}

async function dragOnto(
  page: Page,
  sourceName: string,
  targetName: string,
  verticalRatio: number,
): Promise<void> {
  const source = await page.getByRole('button', { name: `Drag ${sourceName} ` }).boundingBox()
  const target = await page.getByText(targetName, { exact: true }).locator('..').boundingBox()
  if (source === null || target === null) throw new Error('Category row is not visible')
  await page.mouse.move(source.x + source.width / 2, source.y + source.height / 2)
  await page.mouse.down()
  await page.mouse.move(target.x + target.width / 2, target.y + target.height * verticalRatio, {
    steps: DRAG_STEPS,
  })
  await page.mouse.up()
}

test('dropping a category between two siblings changes the order', async ({ page }) => {
  const reorders = await openCategories(page)
  expect(await readOrder(page)).toEqual(['Books', 'Novels', 'Games', 'Music'])

  await dragOnto(page, 'Music', 'Games', 0)

  await expect.poll(() => readOrder(page)).toEqual(['Books', 'Novels', 'Music', 'Games'])
  await dragOnto(page, 'Books', 'Games', 1)

  await expect.poll(() => readOrder(page)).toEqual(['Music', 'Games', 'Books', 'Novels'])
  expect(reorders).toHaveLength(2)
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
})

test('dropping a category on another one still asks to move it inside', async ({ page }) => {
  const reorders = await openCategories(page)

  await dragOnto(page, 'Music', 'Games', 0.5)

  await expect(page.getByText('Move "Music" from the root level to Games?')).toBeVisible()
  expect(reorders).toHaveLength(0)
})

test('the move buttons work with the keyboard and keep the focus', async ({ page }) => {
  await openCategories(page)
  const moveDown = page.getByRole('button', { name: 'Move Books down' })
  await moveDown.focus()

  await page.keyboard.press('Enter')

  await expect.poll(() => readOrder(page)).toEqual(['Games', 'Books', 'Novels', 'Music'])
  await expect(moveDown).toBeFocused()
})
