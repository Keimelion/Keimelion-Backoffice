'use client'

import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'
import { fetchAdminDailyStats, STATS_QUERY_KEY } from '@/data-access/stats/stats.api'

export function buildAdminDailyStatsKey(days: number): readonly ['stats', 'daily', number] {
  return [...STATS_QUERY_KEY, 'daily', days] as const
}

export function useAdminDailyStats(days: number): UseQueryResult<AdminDailyStatsParsed[]> {
  return useQuery({
    queryKey: buildAdminDailyStatsKey(days),
    queryFn: () => fetchAdminDailyStats(days),
  })
}
