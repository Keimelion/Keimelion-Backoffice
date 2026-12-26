import type {
  AdminListDetailParsed,
  ListLanguageParsed,
  AdminListsListItemsResponseParsed,
  AdminListsListResponseParsed,
  AdminListsUpdateRequestInput,
} from '@keimelion/sdk/schemas'
import { apiClient } from '@/data-access/_shared/client'
import { emptyToUndefined } from '@/data-access/_shared/query-params'
import type { Currency } from '@/lib/i18n/currency'
import { useCurrencyStore } from '@/lib/i18n/currency-store'

export const LISTS_QUERY_KEY = ['lists'] as const

const IMAGE_FIELD = 'image'
const CLEARED_FIELD_VALUE = ''

export interface ListAdminListsParams {
  page?: number | undefined
  limit?: number | undefined
  id?: string | undefined
  search?: string | undefined
  occasionTypeId?: string | undefined
  ownerUserId?: string | undefined
  isInspiration?: boolean | undefined
  language?: ListLanguageParsed | undefined
  sort?: string | undefined
}

export interface ListAdminListItemsParams {
  page: number
  limit: number
}

export async function listAdminLists(
  input: ListAdminListsParams,
): Promise<AdminListsListResponseParsed> {
  return apiClient.admin.lists.list({
    page: input.page,
    limit: input.limit,
    sort: input.sort,
    currency: getDisplayCurrency(),
    ownerUserId: input.ownerUserId,
    'id[eq]': input.id,
    'title[ilike]': emptyToUndefined(input.search),
    'occasionTypeId[eq]': input.occasionTypeId,
    'isInspiration[eq]': input.isInspiration,
    'language[eq]': input.language,
  })
}

export async function fetchAdminList(id: string): Promise<AdminListDetailParsed> {
  const { list } = await apiClient.admin.lists.get(id, { currency: getDisplayCurrency() })
  return list
}

export async function updateList(
  id: string,
  input: AdminListsUpdateRequestInput,
  coverImage: File | null,
): Promise<AdminListDetailParsed> {
  const body = coverImage === null ? input : buildUpdateListFormData(input, coverImage)
  const { list } = await apiClient.admin.lists.update(id, body)
  return list
}

export async function deleteList(id: string): Promise<void> {
  await apiClient.admin.lists.delete(id)
}

export async function listAdminListItems(
  listId: string,
  pagination: ListAdminListItemsParams,
): Promise<AdminListsListItemsResponseParsed> {
  return apiClient.admin.lists.listItems(listId, {
    page: pagination.page,
    limit: pagination.limit,
    currency: getDisplayCurrency(),
  })
}

function getDisplayCurrency(): Currency {
  return useCurrencyStore.getState().currency
}

function buildUpdateListFormData(input: AdminListsUpdateRequestInput, coverImage: File): FormData {
  const formData = new FormData()
  Object.entries(input).forEach(([field, value]) => {
    if (value === undefined) return
    formData.set(field, toFormDataValue(value))
  })
  formData.set(IMAGE_FIELD, coverImage)
  return formData
}

function toFormDataValue(value: unknown): string {
  if (value === null) return CLEARED_FIELD_VALUE
  return typeof value === 'string' ? value : JSON.stringify(value)
}
