import type { DailyStatsPoint } from '@/features/stats/daily-stats-series'

const VIEWBOX_SIZE = 100
const VERTICAL_PADDING = 10
const PLOT_HEIGHT = VIEWBOX_SIZE - VERTICAL_PADDING * 2
const SINGLE_POINT_X = VIEWBOX_SIZE / 2

interface PlottedPoint {
  x: number
  y: number
}

interface DailyStatsSparklineProps {
  points: DailyStatsPoint[]
}

export function DailyStatsSparkline({ points }: DailyStatsSparklineProps): React.JSX.Element {
  const plotted = plotPoints(points)
  const segments = splitIntoSegments(plotted)
  const latest = plotted.at(-1) ?? null

  return (
    <div className="relative h-10 w-full" aria-hidden="true">
      <svg
        className="size-full overflow-visible"
        viewBox={`0 0 ${String(VIEWBOX_SIZE)} ${String(VIEWBOX_SIZE)}`}
        preserveAspectRatio="none"
      >
        {segments.map((segment) => (
          <polyline
            key={segment.map((point) => point.x).join('-')}
            className="fill-none stroke-muted-foreground"
            points={segment.map((point) => `${String(point.x)},${String(point.y)}`).join(' ')}
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
          />
        ))}
      </svg>
      {latest === null ? null : (
        <span
          className="absolute size-2 -translate-1/2 rounded-full bg-chart-series ring-2 ring-card"
          style={{ left: `${String(latest.x)}%`, top: `${String(latest.y)}%` }}
        />
      )}
    </div>
  )
}

function plotPoints(points: DailyStatsPoint[]): (PlottedPoint | null)[] {
  const values = points.flatMap((point) => (point.value === null ? [] : [point.value]))
  const maxValue = Math.max(0, ...values)
  const lastIndex = points.length - 1

  return points.map((point, index) => {
    if (point.value === null) return null
    const x = lastIndex === 0 ? SINGLE_POINT_X : (index / lastIndex) * VIEWBOX_SIZE
    const height = maxValue === 0 ? 0 : (point.value / maxValue) * PLOT_HEIGHT
    return { x, y: VIEWBOX_SIZE - VERTICAL_PADDING - height }
  })
}

function splitIntoSegments(points: (PlottedPoint | null)[]): PlottedPoint[][] {
  return points
    .reduce<PlottedPoint[][]>(
      (segments, point) => {
        if (point === null) return [...segments, []]
        const current = segments.at(-1) ?? []
        return [...segments.slice(0, -1), [...current, point]]
      },
      [[]],
    )
    .filter((segment) => segment.length > 0)
}
