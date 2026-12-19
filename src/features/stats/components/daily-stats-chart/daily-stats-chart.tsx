'use client'

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { TooltipProps } from 'recharts'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { DAILY_STATS_COUNTERS } from '@/features/stats/daily-stats-counters'
import type { DailyStatsCounterKey } from '@/features/stats/daily-stats-counters'
import type { DailyStatsPoint } from '@/features/stats/daily-stats-series'
import { formatIsoDate, formatIsoDayMonth } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'

const VALUE_SERIES_KEY = 'value'
const BAR_CORNER_RADIUS = 4
const BAR_RADIUS: [number, number, number, number] = [BAR_CORNER_RADIUS, BAR_CORNER_RADIUS, 0, 0]
const BAR_MAX_SIZE = 24
const AXIS_TICK_MARGIN = 8
const Y_AXIS_WIDTH = 40
const X_AXIS_MIN_TICK_GAP = 16

const SERIES_COLOR = 'var(--chart-series)'
const GRID_COLOR = 'var(--border)'
const CURSOR_COLOR = 'var(--muted)'

interface DailyStatsChartProps {
  points: DailyStatsPoint[]
  selectedKey: DailyStatsCounterKey
  isLoading: boolean
}

export function DailyStatsChart({
  points,
  selectedKey,
  isLoading,
}: DailyStatsChartProps): React.JSX.Element {
  const t = useTranslate()
  const counter = DAILY_STATS_COUNTERS.find((candidate) => candidate.key === selectedKey)
  const counterLabel = counter === undefined ? '' : t(counter.labelId)

  return (
    <Card>
      <CardHeader>
        <h2 className="text-lg font-semibold text-foreground">
          {t('dashboard.stats.chart.title', { counter: counterLabel, days: points.length })}
        </h2>
        <CardDescription>{t('dashboard.stats.chart.description')}</CardDescription>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-72 w-full" />
        ) : (
          <div className="h-72 w-full text-xs [&_.recharts-cartesian-axis-tick_text]:fill-muted-foreground [&_.recharts-surface]:outline-none">
            <ResponsiveContainer>
              <BarChart data={points} accessibilityLayer>
                <CartesianGrid vertical={false} stroke={GRID_COLOR} />
                <XAxis
                  dataKey="date"
                  tickLine={false}
                  axisLine={false}
                  tickMargin={AXIS_TICK_MARGIN}
                  minTickGap={X_AXIS_MIN_TICK_GAP}
                  tickFormatter={formatIsoDayMonth}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  width={Y_AXIS_WIDTH}
                  allowDecimals={false}
                />
                <Tooltip
                  filterNull={false}
                  cursor={{ fill: CURSOR_COLOR }}
                  content={<DailyStatsChartTooltip counterLabel={counterLabel} />}
                />
                <Bar
                  dataKey={VALUE_SERIES_KEY}
                  fill={SERIES_COLOR}
                  radius={BAR_RADIUS}
                  maxBarSize={BAR_MAX_SIZE}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

interface DailyStatsChartTooltipProps extends TooltipProps<number, string> {
  counterLabel: string
}

function DailyStatsChartTooltip({
  active,
  payload,
  counterLabel,
}: DailyStatsChartTooltipProps): React.JSX.Element | null {
  const t = useTranslate()
  const point = payload?.[0]?.payload as DailyStatsPoint | undefined
  if (active !== true || point === undefined) return null

  return (
    <div className="grid gap-1 rounded-lg border bg-background px-3 py-2 text-xs shadow-xl">
      <span className="font-medium text-foreground">{formatIsoDate(point.date)}</span>
      <span className="flex items-center gap-2 text-muted-foreground">
        <span className="size-2.5 rounded-[2px] bg-chart-series" aria-hidden="true" />
        {counterLabel}
        <span className="ml-auto font-medium text-foreground tabular-nums">
          {point.value === null
            ? t('dashboard.stats.chart.not_computed')
            : t('dashboard.stats.counter_value', { value: point.value })}
        </span>
      </span>
    </div>
  )
}
