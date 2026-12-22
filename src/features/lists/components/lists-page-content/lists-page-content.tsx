'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { useIntl } from 'react-intl'
import { Pencil, Trash2 } from 'lucide-react'
import {
  ClearFiltersButton,
  DataTable,
  DataTableFilters,
  DataTablePagination,
} from '@/components/shared/data-table'
import type { DataTableColumn, FilterDefinition } from '@/components/shared/data-table'
import { IconButton } from '@/components/shared/icon-button'
import { UserRefCell } from '@/components/shared/user-ref-cell'
import { useListSearchParams } from '@/components/shared/use-list-search-params'
import { Badge } from '@/components/ui/badge'
import { isAdmin } from '@/data-access/_shared/auth-storage'
import { listListsQuerySchema } from '@/features/lists/lists.input-schemas'
import { useAdminLists } from '@/features/lists/hooks/use-admin-lists'
import { useCurrentUserRole } from '@/features/auth/hooks/use-current-user-role'
import { useOccasionTypes } from '@/features/occasion-types/hooks/use-occasion-types'
import { DeleteListDialog } from '@/features/lists/components/delete-list-dialog'
import { EditListDialog } from '@/features/lists/components/edit-list-dialog'
import { ListItemsSubTable } from '@/features/lists/components/list-items-sub-table'
import { ForbiddenState } from '@/components/shared/forbidden-state'
import { formatDate } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'
import { LOCALES, LOCALE_FLAGS, LOCALE_NATIVE_NAMES } from '@/lib/i18n/locale'
import type { TranslateFn } from '@/lib/i18n/use-translate'
import type { AdminListDetailParsed, ListLanguageParsed } from '@keimelion/sdk/schemas'
import type { MessageId } from '@/lib/i18n/messages/en'

const SEARCH_PARAM = 'search'
const OCCASION_TYPE_PARAM = 'occasionTypeId'
const OWNER_PARAM = 'ownerUserId'
const SORT_PARAM = 'sort'
const ID_PARAM = 'id'
const PRICE_DECIMALS = 2
const INSPIRATION_BADGE_CLASSES =
  'border-transparent bg-amber-500 text-xs text-white hover:bg-amber-500/80'

const LANGUAGE_BADGE_MESSAGE_IDS: Record<ListLanguageParsed, MessageId> = {
  fr: 'lists.table.language_badge.fr',
  en: 'lists.table.language_badge.en',
}

const INSPIRATION_PARAM = 'isInspiration'
const LANGUAGE_PARAM = 'language'

const CLEARABLE_PARAMS = [
  SEARCH_PARAM,
  OCCASION_TYPE_PARAM,
  OWNER_PARAM,
  INSPIRATION_PARAM,
  LANGUAGE_PARAM,
  SORT_PARAM,
  ID_PARAM,
]

export function ListsPageContent(): React.JSX.Element {
  const t = useTranslate()
  const intl = useIntl()
  const filters = useListSearchParams(listListsQuerySchema)
  const currentRole = useCurrentUserRole()
  const isCurrentUserAdmin = currentRole !== null && isAdmin(currentRole)

  const occasionTypesQuery = useOccasionTypes({ enabled: isCurrentUserAdmin })
  const occasionTypes = occasionTypesQuery.data ?? []
  const occasionTypeById = useMemo<Map<string, OccasionTypeCell>>(
    () =>
      new Map(
        occasionTypes.map((occasionType) => [
          occasionType.id,
          { id: occasionType.id, label: occasionType.label, emoji: occasionType.emoji },
        ]),
      ),
    [occasionTypes],
  )

  const [editTarget, setEditTarget] = useState<AdminListDetailParsed | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminListDetailParsed | null>(null)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(() => new Set())

  const listsQuery = useAdminLists(filters, { enabled: isCurrentUserAdmin })
  const lists = isCurrentUserAdmin ? (listsQuery.data?.items ?? []) : []
  const total = listsQuery.data?.pagination.total ?? 0

  const visibleIds = useMemo(() => new Set(lists.map((list) => list.id)), [lists])

  useEffect(() => {
    setExpandedIds((previous) => {
      let changed = false
      const next = new Set<string>()
      for (const id of previous) {
        if (visibleIds.has(id)) {
          next.add(id)
          continue
        }
        changed = true
      }
      return changed ? next : previous
    })
  }, [visibleIds])

  function toggleExpanded(listId: string): void {
    setExpandedIds((previous) => {
      const next = new Set(previous)
      if (next.has(listId)) {
        next.delete(listId)
        return next
      }
      next.add(listId)
      return next
    })
  }

  const listsFilters = useMemo<FilterDefinition[]>(
    () => [
      {
        type: 'text',
        paramName: SEARCH_PARAM,
        label: t('lists.filters.search_label'),
        placeholder: t('lists.filters.search_placeholder'),
      },
      {
        type: 'select',
        paramName: OCCASION_TYPE_PARAM,
        label: t('lists.filters.occasion_type_label'),
        placeholder: t('lists.filters.all_option'),
        options: occasionTypes.map((occasionType) =>
          occasionType.emoji !== null && occasionType.emoji.length > 0
            ? { value: occasionType.id, label: occasionType.label, icon: occasionType.emoji }
            : { value: occasionType.id, label: occasionType.label },
        ),
      },
      {
        type: 'text',
        paramName: OWNER_PARAM,
        label: t('lists.filters.owner_label'),
        placeholder: t('lists.filters.owner_placeholder'),
      },
      {
        type: 'select',
        paramName: INSPIRATION_PARAM,
        label: t('lists.filters.inspiration_label'),
        placeholder: t('lists.filters.all_option'),
        options: [
          { value: String(true), label: t('lists.filters.inspiration_published') },
          { value: String(false), label: t('lists.filters.inspiration_not_published') },
        ],
      },
      {
        type: 'select',
        paramName: LANGUAGE_PARAM,
        label: t('lists.filters.language_label'),
        placeholder: t('lists.filters.all_option'),
        options: LOCALES.map((locale) => ({
          value: locale,
          label: LOCALE_NATIVE_NAMES[locale],
          icon: LOCALE_FLAGS[locale],
        })),
      },
    ],
    [t, occasionTypes],
  )

  const formatPrice = useCallback(
    (amount: number, currency: string): string =>
      intl.formatNumber(amount, {
        style: 'currency',
        currency,
        minimumFractionDigits: PRICE_DECIMALS,
        maximumFractionDigits: PRICE_DECIMALS,
      }),
    [intl],
  )

  const columns = useMemo<DataTableColumn<AdminListDetailParsed>[]>(
    () =>
      buildColumns({
        t,
        occasionTypeById,
        isCurrentUserAdmin,
        formatPrice,
        onEdit: setEditTarget,
        onDelete: setDeleteTarget,
      }),
    [t, occasionTypeById, isCurrentUserAdmin, formatPrice],
  )

  const renderExpandedRow = useMemo(
    () => (list: AdminListDetailParsed) => <ListItemsSubTable listId={list.id} />,
    [],
  )

  const isRowExpanded = useMemo(
    () => (list: AdminListDetailParsed) => expandedIds.has(list.id),
    [expandedIds],
  )

  if (!isCurrentUserAdmin) {
    return <ForbiddenState namespace="lists.admin.forbidden" />
  }

  return (
    <>
      <DataTable
        columns={columns}
        data={lists}
        isLoading={listsQuery.isLoading}
        error={listsQuery.error}
        emptyLabel={t('lists.table.empty')}
        skeletonRowCount={filters.limit}
        onRetry={() => {
          void listsQuery.refetch()
        }}
        getRowLabel={(list) => list.title}
        renderExpandedRow={renderExpandedRow}
        isRowExpanded={isRowExpanded}
        onRowClick={(list) => {
          toggleExpanded(list.id)
        }}
        toolbar={
          <div className="flex flex-wrap items-end gap-3">
            <DataTableFilters filters={listsFilters} />
            <ClearFiltersButton paramNames={CLEARABLE_PARAMS} />
          </div>
        }
        footer={<DataTablePagination page={filters.page} pageSize={filters.limit} total={total} />}
      />

      {editTarget !== null ? (
        <EditListDialog
          open
          onOpenChange={(open) => {
            if (!open) setEditTarget(null)
          }}
          list={editTarget}
        />
      ) : null}

      {deleteTarget !== null ? (
        <DeleteListDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          list={deleteTarget}
        />
      ) : null}
    </>
  )
}

interface OccasionTypeCell {
  id: string
  label: string
  emoji: string | null
}

interface BuildColumnsArgs {
  t: TranslateFn
  occasionTypeById: Map<string, OccasionTypeCell>
  isCurrentUserAdmin: boolean
  formatPrice: (amount: number, currency: string) => string
  onEdit: (list: AdminListDetailParsed) => void
  onDelete: (list: AdminListDetailParsed) => void
}

function buildColumns({
  t,
  occasionTypeById,
  isCurrentUserAdmin,
  formatPrice,
  onEdit,
  onDelete,
}: BuildColumnsArgs): DataTableColumn<AdminListDetailParsed>[] {
  const baseColumns: DataTableColumn<AdminListDetailParsed>[] = [
    {
      key: 'title',
      header: t('lists.table.column.title'),
      sortable: true,
      cell: (list) => (
        <div className="flex flex-col gap-0.5">
          <span className="flex items-center gap-2 font-medium">
            {list.title}
            {list.isInspiration ? (
              <Badge className={INSPIRATION_BADGE_CLASSES}>
                {t('lists.table.inspiration_badge')}
              </Badge>
            ) : null}
            {list.isInspiration && list.language !== null ? (
              <Badge variant="outline" className="text-xs">
                {t(LANGUAGE_BADGE_MESSAGE_IDS[list.language])}
              </Badge>
            ) : null}
          </span>
          <span className="text-xs text-muted-foreground">{list.slug}</span>
        </div>
      ),
    },
    {
      key: 'owner',
      header: t('lists.table.column.owner'),
      cell: (list) => <UserRefCell user={list.owner} fallback={t('lists.table.owner_none')} />,
    },
    {
      key: 'occasionType',
      header: t('lists.table.column.occasion_type'),
      cell: (list) => {
        if (list.occasionTypeId === null) {
          return <span className="text-xs text-muted-foreground">—</span>
        }
        const occasionType = occasionTypeById.get(list.occasionTypeId) ?? null
        if (occasionType === null) {
          return <span className="text-xs text-muted-foreground">—</span>
        }
        return (
          <span className="flex items-center gap-1.5 text-sm">
            {occasionType.emoji !== null && occasionType.emoji.length > 0 ? (
              <span aria-hidden="true" className="text-base leading-none">
                {occasionType.emoji}
              </span>
            ) : null}
            <span>{occasionType.label}</span>
          </span>
        )
      },
    },
    {
      key: 'tags',
      header: t('lists.table.column.tags'),
      cell: (list) => (
        <div className="flex flex-wrap gap-1">
          {list.tags.length === 0 ? (
            <span className="text-xs text-muted-foreground">—</span>
          ) : (
            list.tags.map((tag) => (
              <Badge key={tag.id} variant="secondary" className="text-xs">
                {tag.name}
              </Badge>
            ))
          )}
        </div>
      ),
    },
    {
      key: 'itemCount',
      header: t('lists.table.column.item_count'),
      className: 'w-20',
      cell: (list) => <Badge variant="secondary">{list.itemCount}</Badge>,
    },
    {
      key: 'totalEstimatedPrice',
      header: t('lists.table.column.total_estimated_price'),
      className: 'w-32',
      cell: (list) => {
        if (list.totalEstimatedPrice === null) {
          return (
            <span className="text-xs text-muted-foreground">{t('lists.table.price_none')}</span>
          )
        }
        const amount = Number(list.totalEstimatedPrice)
        if (!Number.isFinite(amount)) {
          return (
            <span className="text-xs text-muted-foreground">{t('lists.table.price_none')}</span>
          )
        }
        return <span className="text-sm">{formatPrice(amount, list.displayCurrency)}</span>
      },
    },
    {
      key: 'createdAt',
      header: t('lists.table.column.created_at'),
      sortable: true,
      cell: (list) => formatDate(list.createdAt),
    },
    {
      key: 'updatedAt',
      header: t('lists.table.column.updated_at'),
      sortable: true,
      cell: (list) => formatDate(list.updatedAt),
    },
  ]

  if (!isCurrentUserAdmin) return baseColumns

  const actionsColumn: DataTableColumn<AdminListDetailParsed> = {
    key: 'actions',
    header: t('lists.table.column.actions'),
    className: 'w-32 text-right',
    cell: (list) => (
      <div className="flex justify-end gap-1">
        <IconButton
          label={t('common.actions.update', { name: list.title })}
          onClick={() => {
            onEdit(list)
          }}
        >
          <Pencil />
        </IconButton>
        <IconButton
          label={t('common.actions.delete', { name: list.title })}
          tone="destructive"
          onClick={() => {
            onDelete(list)
          }}
        >
          <Trash2 />
        </IconButton>
      </div>
    ),
  }

  return [...baseColumns, actionsColumn]
}
