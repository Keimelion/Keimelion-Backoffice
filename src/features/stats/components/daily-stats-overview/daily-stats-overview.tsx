'use client'

import { useMemo, useState } from 'react'
import { ADMIN_STATS_DEFAULT_DAYS } from '@keimelion/sdk/schemas'
import { ForbiddenState } from '@/components/shared/forbidden-state'
import { isAdmin } from '@/data-access/_shared/auth-storage'
import { useCurrentUserRole } from '@/features/auth/hooks/use-current-user-role'
import { DailyStatsChart } from '@/features/stats/components/daily-stats-chart'
import { DailyStatsKpiCards } from '@/features/stats/components/daily-stats-kpi-cards'
import { DailyStatsTable } from '@/features/stats/components/daily-stats-table'
import type { DailyStatsCounterKey } from '@/features/stats/daily-stats-counters'
import { buildDailyStatsOverview } from '@/features/stats/daily-stats-overview'
import { buildDailyStatsSeries } from '@/features/stats/daily-stats-series'
import { useAdminDailyStats } from '@/features/stats/hooks/use-admin-daily-stats'

const DAILY_STATS_DAYS = ADMIN_STATS_DEFAULT_DAYS
const DEFAULT_SELECTED_COUNTER: DailyStatsCounterKey = 'newUsers'

export function DailyStatsOverview(): React.JSX.Element {
  const currentRole = useCurrentUserRole()
  const isCurrentUserAdmin = currentRole !== null && isAdmin(currentRole)

  if (!isCurrentUserAdmin) {
    return <ForbiddenState namespace="dashboard.stats.forbidden" />
  }

  return <DailyStatsContent />
}

function DailyStatsContent(): React.JSX.Element {
  const statsQuery = useAdminDailyStats(DAILY_STATS_DAYS)
  const overview = useMemo(
    () => buildDailyStatsOverview(statsQuery.data ?? [], DAILY_STATS_DAYS, new Date()),
    [statsQuery.data],
  )
  const [selectedKey, setSelectedKey] = useState<DailyStatsCounterKey>(DEFAULT_SELECTED_COUNTER)
  const selectedSeries = useMemo(
    () => buildDailyStatsSeries(overview.history, selectedKey),
    [overview.history, selectedKey],
  )

  return (
    <div className="flex flex-col gap-8">
      {statsQuery.isError ? null : (
        <>
          <DailyStatsKpiCards
            yesterday={overview.yesterday}
            history={overview.history}
            isLoading={statsQuery.isPending}
            selectedKey={selectedKey}
            onSelect={setSelectedKey}
          />
          <DailyStatsChart
            points={selectedSeries}
            selectedKey={selectedKey}
            isLoading={statsQuery.isPending}
          />
        </>
      )}
      <DailyStatsTable
        rows={overview.history}
        isLoading={statsQuery.isPending}
        error={statsQuery.error}
        onRetry={() => {
          void statsQuery.refetch()
        }}
      />
    </div>
  )
}
