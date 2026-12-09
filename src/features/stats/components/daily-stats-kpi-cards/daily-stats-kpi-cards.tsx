'use client'

import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  DAILY_STATS_COUNTERS,
  formatDailyStatsCounter,
} from '@/features/stats/daily-stats-counters'
import type { DailyStatsRow } from '@/features/stats/daily-stats-overview'
import { formatIsoDate } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'

interface DailyStatsKpiCardsProps {
  row: DailyStatsRow
  isLoading: boolean
}

export function DailyStatsKpiCards({ row, isLoading }: DailyStatsKpiCardsProps): React.JSX.Element {
  const t = useTranslate()
  const isNotComputed = !isLoading && row.stats === null

  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">
          {t('dashboard.stats.yesterday.title', { date: formatIsoDate(row.date) })}
        </h2>
        {isNotComputed ? (
          <p className="text-sm text-muted-foreground">
            {t('dashboard.stats.yesterday.not_computed')}
          </p>
        ) : null}
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {DAILY_STATS_COUNTERS.map((counter) => (
          <Card key={counter.key}>
            <CardHeader className="pb-2">
              <CardDescription>{t(counter.labelId)}</CardDescription>
            </CardHeader>
            <CardContent>
              <DailyStatsKpiValue
                isLoading={isLoading}
                value={formatDailyStatsCounter(t, row.stats, counter.key)}
              />
            </CardContent>
          </Card>
        ))}
      </div>
    </section>
  )
}

interface DailyStatsKpiValueProps {
  isLoading: boolean
  value: string
}

function DailyStatsKpiValue({ isLoading, value }: DailyStatsKpiValueProps): React.JSX.Element {
  if (isLoading) return <Skeleton className="h-9 w-16" />
  return <p className="text-3xl font-semibold text-foreground">{value}</p>
}
