'use client'

import { useMemo } from 'react'
import { ADMIN_STATS_DEFAULT_DAYS } from '@keimelion/sdk/schemas'
import { ForbiddenState } from '@/components/shared/forbidden-state'
import { isAdmin } from '@/data-access/_shared/auth-storage'
import { useCurrentUserRole } from '@/features/auth/hooks/use-current-user-role'
import { DailyStatsKpiCards } from '@/features/stats/components/daily-stats-kpi-cards'
import { DailyStatsTable } from '@/features/stats/components/daily-stats-table'
import { buildDailyStatsOverview } from '@/features/stats/daily-stats-overview'
import { useAdminDailyStats } from '@/features/stats/hooks/use-admin-daily-stats'

const DAILY_STATS_DAYS = ADMIN_STATS_DEFAULT_DAYS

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

  return (
    <div className="flex flex-col gap-8">
      {statsQuery.isError ? null : (
        <DailyStatsKpiCards row={overview.yesterday} isLoading={statsQuery.isPending} />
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
