import { z } from 'zod'
import {
  ADMIN_SHOPS_SORT_FIELDS,
  MAX_CATALOG_SLUG_LENGTH,
  MAX_SHOP_HOSTNAME_LENGTH,
  MAX_SHOP_LOGO_URL_LENGTH,
  MAX_SHOP_NAME_LENGTH,
  MIN_CATALOG_SLUG_LENGTH,
  MIN_SHOP_NAME_LENGTH,
  sortOrderSchema,
} from '@keimelion/sdk/schemas'
import { basePaginationShape, buildSortValues } from '@/lib/list-query-input-schema'

const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

const SLUG_INVALID_MESSAGE =
  'Slug must be lowercase letters and digits separated by hyphens (e.g. my-shop).'
const NAME_REQUIRED_MESSAGE = 'Name is required.'
const NAME_TOO_LONG_MESSAGE = `Name must be ${String(MAX_SHOP_NAME_LENGTH)} characters or fewer.`
const DOMAIN_TOO_LONG_MESSAGE = `Domain must be ${String(MAX_SHOP_HOSTNAME_LENGTH)} characters or fewer.`
const LOGO_URL_INVALID_MESSAGE = 'Logo URL must be a valid URL.'
const LOGO_URL_HTTPS_MESSAGE = 'Logo URL must use HTTPS.'
const LOGO_URL_TOO_LONG_MESSAGE = `Logo URL must be ${String(MAX_SHOP_LOGO_URL_LENGTH)} characters or fewer.`

const SORT_VALUES = buildSortValues(ADMIN_SHOPS_SORT_FIELDS)

const booleanStringSchema = z
  .enum(['true', 'false'])
  .transform((value): boolean => value === 'true')

export const listShopsQuerySchema = z.object({
  ...basePaginationShape,
  search: z.string().trim().min(1).optional(),
  isAffiliated: booleanStringSchema.optional(),
  sort: z.enum(SORT_VALUES).optional(),
})

export type ListShopsQuery = z.infer<typeof listShopsQuerySchema>

const slugSchema = z
  .string()
  .trim()
  .min(MIN_CATALOG_SLUG_LENGTH, { message: SLUG_INVALID_MESSAGE })
  .max(MAX_CATALOG_SLUG_LENGTH, { message: SLUG_INVALID_MESSAGE })
  .regex(SLUG_REGEX, { message: SLUG_INVALID_MESSAGE })

const nameSchema = z
  .string()
  .trim()
  .min(MIN_SHOP_NAME_LENGTH, { message: NAME_REQUIRED_MESSAGE })
  .max(MAX_SHOP_NAME_LENGTH, { message: NAME_TOO_LONG_MESSAGE })

const domainSchema = z
  .string()
  .trim()
  .max(MAX_SHOP_HOSTNAME_LENGTH, { message: DOMAIN_TOO_LONG_MESSAGE })
  .nullable()

const logoUrlSchema = z
  .url({ message: LOGO_URL_INVALID_MESSAGE })
  .max(MAX_SHOP_LOGO_URL_LENGTH, { message: LOGO_URL_TOO_LONG_MESSAGE })
  .refine((value) => value.startsWith('https://'), { message: LOGO_URL_HTTPS_MESSAGE })
  .nullable()

export const createShopInputSchema = z.strictObject({
  slug: slugSchema,
  name: nameSchema,
  domain: domainSchema,
  logoUrl: logoUrlSchema,
  isAffiliated: z.boolean(),
  sortOrder: sortOrderSchema,
})

export type CreateShopInput = z.infer<typeof createShopInputSchema>

export const updateShopInputSchema = createShopInputSchema.partial().omit({ slug: true })

export type UpdateShopInput = z.infer<typeof updateShopInputSchema>
