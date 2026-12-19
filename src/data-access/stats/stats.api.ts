import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'
import { apiClient } from '@/data-access/_shared/client'

export const STATS_QUERY_KEY = ['stats'] as const

export async function fetchAdminDailyStats(days: number): Promise<AdminDailyStatsParsed[]> {
  const { items } = await apiClient.admin.stats.get({ days })
  return items
}
