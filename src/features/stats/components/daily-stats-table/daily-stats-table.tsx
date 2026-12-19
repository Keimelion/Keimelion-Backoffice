'use client'

import { useMemo } from 'react'
import { DataTable } from '@/components/shared/data-table'
import type { DataTableColumn } from '@/components/shared/data-table'
import {
  DAILY_STATS_COUNTERS,
  formatDailyStatsCounter,
} from '@/features/stats/daily-stats-counters'
import type { DailyStatsRow } from '@/features/stats/daily-stats-overview'
import { formatIsoDate } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'
import type { TranslateFn } from '@/lib/i18n/use-translate'

const SKELETON_ROW_COUNT = 7

interface DailyStatsTableProps {
  rows: DailyStatsRow[]
  isLoading: boolean
  error: Error | null
  onRetry: () => void
}

export function DailyStatsTable({
  rows,
  isLoading,
  error,
  onRetry,
}: DailyStatsTableProps): React.JSX.Element {
  const t = useTranslate()
  const columns = useMemo<DataTableColumn<DailyStatsRow>[]>(() => buildColumns(t), [t])

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-foreground">
        {t('dashboard.stats.history.title', { days: rows.length })}
      </h2>
      <DataTable
        columns={columns}
        data={rows}
        isLoading={isLoading}
        error={error}
        emptyLabel={t('dashboard.stats.history.empty')}
        skeletonRowCount={SKELETON_ROW_COUNT}
        onRetry={onRetry}
        getRowLabel={(row) => formatIsoDate(row.date)}
        getRowClassName={(row) => (row.stats === null ? 'text-muted-foreground' : undefined)}
      />
    </section>
  )
}

function buildColumns(t: TranslateFn): DataTableColumn<DailyStatsRow>[] {
  const dateColumn: DataTableColumn<DailyStatsRow> = {
    key: 'date',
    header: t('dashboard.stats.history.column.date'),
    className: 'w-32',
    cell: (row) => formatIsoDate(row.date),
  }
  const counterColumns = DAILY_STATS_COUNTERS.map<DataTableColumn<DailyStatsRow>>((counter) => ({
    key: counter.key,
    header: t(counter.labelId),
    className: 'text-right',
    cell: (row) => formatDailyStatsCounter(t, row.stats, counter.key),
  }))
  return [dateColumn, ...counterColumns]
}
