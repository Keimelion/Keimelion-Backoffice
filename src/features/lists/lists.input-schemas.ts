import { z } from 'zod'
import {
  LIST_SORT_FIELDS,
  MAX_LIST_DESCRIPTION_LENGTH,
  MAX_LIST_PERSONAL_NOTE_LENGTH,
  MAX_LIST_TITLE_LENGTH,
  MAX_TAGS_PER_RESOURCE,
  listLanguageSchema,
} from '@keimelion/sdk/schemas'
import { translate } from '@/lib/i18n/translate'
import { basePaginationShape, buildSortValues } from '@/lib/list-query-input-schema'
import { resourceTagNameSchema } from '@/features/tags/tags.input-schemas'

const TITLE_MIN_LENGTH = 1

const TITLE_REQUIRED_MESSAGE = 'Title is required.'
const TITLE_TOO_LONG_MESSAGE = `Title must be ${String(MAX_LIST_TITLE_LENGTH)} characters or fewer.`
const DESCRIPTION_TOO_LONG_MESSAGE = `Description must be ${String(MAX_LIST_DESCRIPTION_LENGTH)} characters or fewer.`
const OCCASION_TYPE_INVALID_MESSAGE = 'Occasion type must be a valid identifier.'
const TAGS_MAX_MESSAGE = `A list can have at most ${String(MAX_TAGS_PER_RESOURCE)} tags.`

const SORT_VALUES = buildSortValues(LIST_SORT_FIELDS)

export const INSPIRATION_PUBLISHED_VALUE = 'true'

export const listListsQuerySchema = z.object({
  ...basePaginationShape,
  id: z.uuid().optional(),
  search: z.string().trim().min(1).optional(),
  occasionTypeId: z.uuid().optional(),
  ownerUserId: z.uuid().optional(),
  isInspiration: z
    .literal(INSPIRATION_PUBLISHED_VALUE)
    .transform(() => true)
    .optional(),
  language: listLanguageSchema.optional(),
  sort: z.enum(SORT_VALUES).optional(),
})

export type ListListsQuery = z.infer<typeof listListsQuerySchema>

const titleSchema = z
  .string()
  .trim()
  .min(TITLE_MIN_LENGTH, { message: TITLE_REQUIRED_MESSAGE })
  .max(MAX_LIST_TITLE_LENGTH, { message: TITLE_TOO_LONG_MESSAGE })

const descriptionSchema = z
  .string()
  .trim()
  .max(MAX_LIST_DESCRIPTION_LENGTH, { message: DESCRIPTION_TOO_LONG_MESSAGE })
  .nullable()

const occasionTypeIdSchema = z.uuid({ message: OCCASION_TYPE_INVALID_MESSAGE }).nullable()

const personalNoteSchema = z
  .string()
  .trim()
  .max(MAX_LIST_PERSONAL_NOTE_LENGTH, {
    error: () =>
      translate('lists.form.personal_note_too_long', { max: MAX_LIST_PERSONAL_NOTE_LENGTH }),
  })
  .nullable()

const tagsSchema = z
  .array(resourceTagNameSchema)
  .max(MAX_TAGS_PER_RESOURCE, { message: TAGS_MAX_MESSAGE })

const editableListFieldsShape = {
  title: titleSchema.optional(),
  description: descriptionSchema.optional(),
  occasionTypeId: occasionTypeIdSchema.optional(),
  personalNote: personalNoteSchema.optional(),
  isInspiration: z.boolean().optional(),
  tags: tagsSchema.optional(),
}

export const updateListInputSchema = z.strictObject({
  ...editableListFieldsShape,
  language: listLanguageSchema.optional(),
  clearCoverImage: z.boolean().optional(),
})

export type UpdateListInput = z.infer<typeof updateListInputSchema>

export const REMOVED_COVER = 'removed'

export const editListFormResolverSchema = z.object({
  ...editableListFieldsShape,
  language: listLanguageSchema.nullable().optional(),
  coverChange: z.union([z.file(), z.literal(REMOVED_COVER)]).nullable(),
})

export type EditListFormValues = z.infer<typeof editListFormResolverSchema>

export type ListCoverChange = EditListFormValues['coverChange']

export const listItemsPaginationQuerySchema = z.object({ ...basePaginationShape })

export type ListItemsPaginationQuery = z.infer<typeof listItemsPaginationQuerySchema>
