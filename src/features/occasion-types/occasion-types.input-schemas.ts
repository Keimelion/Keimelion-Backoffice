import { z } from 'zod'
import {
  MAX_OCCASION_TYPE_EMOJI_LENGTH,
  MAX_OCCASION_TYPE_SLUG_LENGTH,
  MIN_OCCASION_TYPE_SLUG_LENGTH,
  sortOrderSchema,
} from '@keimelion/sdk/schemas'
import { DEFAULT_LOCALE, LOCALES } from '@/lib/i18n/locale'

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const SLUG_INVALID_MESSAGE =
  'Slug must be lowercase letters and digits separated by hyphens (e.g. my-occasion).'
const DEFAULT_LOCALE_REQUIRED_MESSAGE = 'The English label is required.'

const defaultLocaleSchema = z.string().min(1, { message: DEFAULT_LOCALE_REQUIRED_MESSAGE })
const optionalLocaleSchema = z.string().nullable().optional()

const translationsEntries = LOCALES.map((locale) =>
  locale === DEFAULT_LOCALE
    ? ([locale, defaultLocaleSchema] as const)
    : ([locale, optionalLocaleSchema] as const),
)

const translationsShape = Object.fromEntries(translationsEntries) as {
  en: typeof defaultLocaleSchema
  fr: typeof optionalLocaleSchema
}

export const createOccasionTypeInputSchema = z.object({
  slug: z
    .string()
    .min(MIN_OCCASION_TYPE_SLUG_LENGTH, { message: SLUG_INVALID_MESSAGE })
    .max(MAX_OCCASION_TYPE_SLUG_LENGTH, { message: SLUG_INVALID_MESSAGE })
    .regex(SLUG_REGEX, { message: SLUG_INVALID_MESSAGE }),
  emoji: z.string().trim().max(MAX_OCCASION_TYPE_EMOJI_LENGTH).nullable().optional(),
  sortOrder: sortOrderSchema,
  isActive: z.boolean(),
  translations: z.object(translationsShape),
})

export type CreateOccasionTypeInput = z.infer<typeof createOccasionTypeInputSchema>

export type UpdateOccasionTypeInput = Partial<Omit<CreateOccasionTypeInput, 'slug'>>
