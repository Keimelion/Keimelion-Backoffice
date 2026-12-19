import type { AdminDailyStatsParsed } from '@keimelion/sdk/schemas'
import type { MessageId } from '@/lib/i18n/messages/en'
import type { TranslateFn } from '@/lib/i18n/use-translate'

export type DailyStatsCounterKey = keyof Omit<AdminDailyStatsParsed, 'date' | 'computedAt'>

interface DailyStatsCounter {
  key: DailyStatsCounterKey
  labelId: MessageId
}

export const DAILY_STATS_COUNTERS: readonly DailyStatsCounter[] = [
  { key: 'newUsers', labelId: 'dashboard.stats.counter.new_users' },
  { key: 'itemsCreated', labelId: 'dashboard.stats.counter.items_created' },
  { key: 'reservationsCreated', labelId: 'dashboard.stats.counter.reservations_created' },
  { key: 'listsCreated', labelId: 'dashboard.stats.counter.lists_created' },
  { key: 'listItemsAdded', labelId: 'dashboard.stats.counter.list_items_added' },
]

export function formatDailyStatsCounter(
  t: TranslateFn,
  stats: AdminDailyStatsParsed | null,
  key: DailyStatsCounterKey,
): string {
  if (stats === null) return t('dashboard.stats.missing_value')
  return t('dashboard.stats.counter_value', { value: stats[key] })
}
