'use client'

import { useEffect, useMemo, useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import {
  ClearFiltersButton,
  DataTable,
  DataTableFilters,
  DataTablePagination,
} from '@/components/shared/data-table'
import type { DataTableColumn, FilterDefinition } from '@/components/shared/data-table'
import { IconButton } from '@/components/shared/icon-button'
import { ImageThumbnail } from '@/components/shared/image-thumbnail'
import { useListSearchParams } from '@/components/shared/use-list-search-params'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { listItemsQuerySchema } from '@/features/items/items.input-schemas'
import { useAdminItems } from '@/features/items/hooks/use-admin-items'
import { CreateItemDialog } from '@/features/items/components/create-item-dialog'
import { EditItemDialog } from '@/features/items/components/edit-item-dialog'
import { DeleteItemDialog } from '@/features/items/components/delete-item-dialog'
import { ItemSourcesManager } from '@/features/items/components/item-sources-manager'
import { formatDate } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'
import type { AdminItemDetailParsed } from '@keimelion/sdk/schemas'

const SEARCH_PARAM = 'search'
const SORT_PARAM = 'sort'
const ID_PARAM = 'id'

const CLEARABLE_PARAMS = [SEARCH_PARAM, SORT_PARAM, ID_PARAM]

export function ItemsList(): React.JSX.Element {
  const t = useTranslate()
  const filters = useListSearchParams(listItemsQuerySchema)

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false)
  const [editTarget, setEditTarget] = useState<AdminItemDetailParsed | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminItemDetailParsed | null>(null)
  const [expandedItemIds, setExpandedItemIds] = useState<Set<string>>(() => new Set())

  function toggleExpanded(itemId: string): void {
    setExpandedItemIds((previous) => {
      const next = new Set(previous)
      if (next.has(itemId)) {
        next.delete(itemId)
        return next
      }
      next.add(itemId)
      return next
    })
  }

  const itemsQuery = useAdminItems(filters)
  const items = itemsQuery.data?.items ?? []
  const total = itemsQuery.data?.pagination.total ?? 0

  const visibleItemIds = useMemo(() => new Set(items.map((item) => item.id)), [items])

  useEffect(() => {
    setExpandedItemIds((previous) => {
      let changed = false
      const next = new Set<string>()
      for (const id of previous) {
        if (visibleItemIds.has(id)) {
          next.add(id)
          continue
        }
        changed = true
      }
      return changed ? next : previous
    })
  }, [visibleItemIds])

  const itemsFilters: FilterDefinition[] = [
    {
      type: 'text',
      paramName: SEARCH_PARAM,
      label: t('items.filters.search_label'),
      placeholder: t('items.filters.search_placeholder'),
    },
  ]

  const columns = useMemo<DataTableColumn<AdminItemDetailParsed>[]>(
    () => [
      {
        key: 'image',
        header: t('items.table.column.image'),
        className: 'w-14',
        cell: (item) => (
          <ImageThumbnail
            src={item.image?.urls.sm ?? null}
            fullSrc={item.image?.urls.lg ?? null}
            alt={item.name}
          />
        ),
      },
      {
        key: 'name',
        header: t('items.table.column.name'),
        sortable: true,
        cell: (item) => (
          <div className="flex flex-col gap-0.5">
            <span className="font-medium">{item.name}</span>
            {item.description !== null ? (
              <span className="line-clamp-1 text-xs text-muted-foreground">{item.description}</span>
            ) : null}
          </div>
        ),
      },
      {
        key: 'sources',
        header: t('items.table.column.sources'),
        className: 'w-20',
        cell: (item) => <Badge variant="secondary">{item.sources.length}</Badge>,
      },
      {
        key: 'reservationCount',
        header: t('items.table.column.reservations'),
        className: 'w-24',
        cell: (item) =>
          item.reservationCount > 0 ? (
            <Badge variant="secondary">{item.reservationCount}</Badge>
          ) : (
            <span className="text-xs text-muted-foreground">—</span>
          ),
      },
      {
        key: 'createdAt',
        header: t('items.table.column.created_at'),
        sortable: true,
        cell: (item) => formatDate(item.createdAt),
      },
      {
        key: 'updatedAt',
        header: t('items.table.column.updated_at'),
        sortable: true,
        cell: (item) => formatDate(item.updatedAt),
      },
      {
        key: 'actions',
        header: t('items.table.column.actions'),
        className: 'w-28 text-right',
        cell: (item) => (
          <div className="flex justify-end gap-1">
            <IconButton
              label={t('common.actions.update', { name: item.name })}
              onClick={() => {
                setEditTarget(item)
              }}
            >
              <Pencil />
            </IconButton>
            <IconButton
              label={t('common.actions.delete', { name: item.name })}
              tone="destructive"
              onClick={() => {
                setDeleteTarget(item)
              }}
            >
              <Trash2 />
            </IconButton>
          </div>
        ),
      },
    ],
    [t],
  )

  const renderExpandedRow = useMemo(
    () => (item: AdminItemDetailParsed) => <ItemSourcesManager item={item} />,
    [],
  )

  const isRowExpanded = useMemo(
    () => (item: AdminItemDetailParsed) => expandedItemIds.has(item.id),
    [expandedItemIds],
  )

  return (
    <>
      <DataTable
        columns={columns}
        data={items}
        isLoading={itemsQuery.isLoading}
        error={itemsQuery.error}
        emptyLabel={t('items.table.empty')}
        skeletonRowCount={filters.limit}
        onRetry={() => {
          void itemsQuery.refetch()
        }}
        getRowLabel={(item) => item.name}
        renderExpandedRow={renderExpandedRow}
        isRowExpanded={isRowExpanded}
        onRowClick={(item) => {
          toggleExpanded(item.id)
        }}
        toolbar={
          <div className="flex flex-wrap items-end gap-3">
            <DataTableFilters filters={itemsFilters} />
            <ClearFiltersButton paramNames={CLEARABLE_PARAMS} />
            <div className="ml-auto">
              <Button
                size="sm"
                onClick={() => {
                  setIsCreateOpen(true)
                }}
              >
                <Plus className="mr-2 h-4 w-4" />
                {t('items.admin.create_button')}
              </Button>
            </div>
          </div>
        }
        footer={<DataTablePagination page={filters.page} pageSize={filters.limit} total={total} />}
      />

      <CreateItemDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />

      {editTarget !== null ? (
        <EditItemDialog
          open
          onOpenChange={(open) => {
            if (!open) setEditTarget(null)
          }}
          item={editTarget}
        />
      ) : null}

      {deleteTarget !== null ? (
        <DeleteItemDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          item={deleteTarget}
        />
      ) : null}
    </>
  )
}
