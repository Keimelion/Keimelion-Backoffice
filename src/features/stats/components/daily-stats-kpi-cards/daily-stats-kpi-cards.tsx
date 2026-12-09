'use client'

import { ArrowDownRight, ArrowRight, ArrowUpRight } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import { DailyStatsSparkline } from '@/features/stats/components/daily-stats-sparkline'
import {
  DAILY_STATS_COUNTERS,
  formatDailyStatsCounter,
} from '@/features/stats/daily-stats-counters'
import type { DailyStatsCounterKey } from '@/features/stats/daily-stats-counters'
import type { DailyStatsRow } from '@/features/stats/daily-stats-overview'
import { buildDailyStatsSeries, computeDailyStatsTrend } from '@/features/stats/daily-stats-series'
import type { DailyStatsTrend } from '@/features/stats/daily-stats-series'
import { formatIsoDate } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'
import { cn } from '@/lib/utils'

interface DailyStatsKpiCardsProps {
  yesterday: DailyStatsRow
  history: DailyStatsRow[]
  isLoading: boolean
  selectedKey: DailyStatsCounterKey
  onSelect: (key: DailyStatsCounterKey) => void
}

export function DailyStatsKpiCards({
  yesterday,
  history,
  isLoading,
  selectedKey,
  onSelect,
}: DailyStatsKpiCardsProps): React.JSX.Element {
  const t = useTranslate()
  const isNotComputed = !isLoading && yesterday.stats === null

  return (
    <section className="flex flex-col gap-3">
      <header className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">
          {t('dashboard.stats.yesterday.title', { date: formatIsoDate(yesterday.date) })}
        </h2>
        {isNotComputed ? (
          <p className="text-sm text-muted-foreground">
            {t('dashboard.stats.yesterday.not_computed')}
          </p>
        ) : null}
      </header>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {DAILY_STATS_COUNTERS.map((counter) => {
          const isSelected = counter.key === selectedKey
          return (
            <button
              key={counter.key}
              type="button"
              aria-pressed={isSelected}
              onClick={() => {
                onSelect(counter.key)
              }}
              className={cn(
                'flex flex-col gap-2 rounded-lg border bg-card p-4 text-left text-card-foreground shadow-sm transition-colors',
                'hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                isSelected && 'border-chart-series ring-1 ring-chart-series',
              )}
            >
              <span className="text-sm text-muted-foreground">{t(counter.labelId)}</span>
              {isLoading ? (
                <DailyStatsKpiSkeleton />
              ) : (
                <>
                  <span className="text-3xl font-semibold text-foreground tabular-nums">
                    {formatDailyStatsCounter(t, yesterday.stats, counter.key)}
                  </span>
                  <DailyStatsKpiTrend trend={computeDailyStatsTrend(history, counter.key)} />
                  <DailyStatsSparkline points={buildDailyStatsSeries(history, counter.key)} />
                </>
              )}
            </button>
          )
        })}
      </div>
    </section>
  )
}

function DailyStatsKpiSkeleton(): React.JSX.Element {
  return (
    <>
      <Skeleton className="h-9 w-16" />
      <Skeleton className="h-4 w-32" />
      <Skeleton className="h-10 w-full" />
    </>
  )
}

interface DailyStatsKpiTrendProps {
  trend: DailyStatsTrend | null
}

function DailyStatsKpiTrend({ trend }: DailyStatsKpiTrendProps): React.JSX.Element {
  const t = useTranslate()

  if (trend === null) {
    return (
      <span className="text-xs text-muted-foreground">
        {t('dashboard.stats.trend.unavailable')}
      </span>
    )
  }

  const label = t('dashboard.stats.trend.vs_baseline', {
    direction: trend.direction,
    ratio: trend.ratio,
  })

  if (trend.direction === 'up') {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-chart-trend-up">
        <ArrowUpRight className="size-3.5" aria-hidden="true" />
        {label}
      </span>
    )
  }

  if (trend.direction === 'down') {
    return (
      <span className="flex items-center gap-1 text-xs font-medium text-chart-trend-down">
        <ArrowDownRight className="size-3.5" aria-hidden="true" />
        {label}
      </span>
    )
  }

  return (
    <span className="flex items-center gap-1 text-xs font-medium text-muted-foreground">
      <ArrowRight className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  )
}
