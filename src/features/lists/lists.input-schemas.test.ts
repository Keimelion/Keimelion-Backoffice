import { describe, expect, it } from 'vitest'
import { MAX_LIST_DESCRIPTION_LENGTH, MAX_LIST_PERSONAL_NOTE_LENGTH } from '@keimelion/sdk/schemas'
import { listListsQuerySchema, updateListInputSchema } from '@/features/lists/lists.input-schemas'

describe('listListsQuerySchema', () => {
  it('applies defaults for page and limit', () => {
    const result = listListsQuerySchema.safeParse({})
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data.page).toBe(1)
    expect(result.data.limit).toBe(20)
  })

  it('accepts a valid sort', () => {
    const result = listListsQuerySchema.safeParse({ sort: 'createdAt:desc' })
    expect(result.success).toBe(true)
  })

  it('rejects a sort on a non-sortable field', () => {
    const result = listListsQuerySchema.safeParse({ sort: 'slug:asc' })
    expect(result.success).toBe(false)
  })

  it('drops the removed listStatus filter from a stale URL', () => {
    const result = listListsQuerySchema.safeParse({ listStatus: 'deleted' })
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data).not.toHaveProperty('listStatus')
  })

  it('rejects a sort on the removed listStatus field', () => {
    const result = listListsQuerySchema.safeParse({ sort: 'listStatus:asc' })
    expect(result.success).toBe(false)
  })

  it('parses isInspiration=true from the URL', () => {
    const result = listListsQuerySchema.safeParse({ isInspiration: 'true' })
    expect(result.success).toBe(true)
    if (!result.success) return
    expect(result.data.isInspiration).toBe(true)
  })

  it.each(['false', 'yes'])('rejects isInspiration=%s', (raw) => {
    expect(listListsQuerySchema.safeParse({ isInspiration: raw }).success).toBe(false)
  })

  it('accepts fr and en as the language filter only', () => {
    expect(listListsQuerySchema.safeParse({ language: 'en' }).success).toBe(true)
    expect(listListsQuerySchema.safeParse({ language: 'EN' }).success).toBe(false)
  })

  it('rejects a non-UUID ownerUserId', () => {
    const result = listListsQuerySchema.safeParse({ ownerUserId: 'not-a-uuid' })
    expect(result.success).toBe(false)
  })
})

describe('updateListInputSchema', () => {
  it('accepts a partial update', () => {
    const result = updateListInputSchema.safeParse({ title: 'Renamed' })
    expect(result.success).toBe(true)
  })

  it('accepts a personal note and an inspiration flag', () => {
    const result = updateListInputSchema.safeParse({ personalNote: 'Hi', isInspiration: true })
    expect(result.success).toBe(true)
  })

  it('rejects a personal note longer than the SDK maximum', () => {
    const result = updateListInputSchema.safeParse({
      personalNote: 'a'.repeat(MAX_LIST_PERSONAL_NOTE_LENGTH + 1),
    })
    expect(result.success).toBe(false)
  })

  it('rejects a description longer than the SDK maximum', () => {
    const description = 'a'.repeat(MAX_LIST_DESCRIPTION_LENGTH)
    expect(updateListInputSchema.safeParse({ description }).success).toBe(true)
    expect(updateListInputSchema.safeParse({ description: `${description}a` }).success).toBe(false)
  })

  it('accepts fr and en languages but refuses null', () => {
    expect(updateListInputSchema.safeParse({ language: 'fr' }).success).toBe(true)
    expect(updateListInputSchema.safeParse({ language: 'en' }).success).toBe(true)
    expect(updateListInputSchema.safeParse({ language: null }).success).toBe(false)
    expect(updateListInputSchema.safeParse({ language: 'de' }).success).toBe(false)
  })

  it('rejects an unknown field (strict)', () => {
    const result = updateListInputSchema.safeParse({ title: 'x', unknown: 'y' })
    expect(result.success).toBe(false)
  })

  it('rejects a title that is too long', () => {
    const result = updateListInputSchema.safeParse({ title: 'x'.repeat(201) })
    expect(result.success).toBe(false)
  })

  it('accepts a null occasionTypeId', () => {
    const result = updateListInputSchema.safeParse({ occasionTypeId: null })
    expect(result.success).toBe(true)
  })

  it('accepts a tags array', () => {
    const result = updateListInputSchema.safeParse({ tags: ['family', 'birthday'] })
    expect(result.success).toBe(true)
  })

  it('rejects more than the max number of tags', () => {
    const result = updateListInputSchema.safeParse({
      tags: Array.from({ length: 21 }, (_, index) => `tag-${String(index)}`),
    })
    expect(result.success).toBe(false)
  })
})
