import { Suspense } from 'react'
import { TranslatedPageHeader } from '@/components/shared/translated-page-header'
import { DailyStatsOverview } from '@/features/stats/components/daily-stats-overview'

export default function DashboardPage(): React.JSX.Element {
  return (
    <>
      <TranslatedPageHeader namespace="dashboard" />
      <Suspense>
        <DailyStatsOverview />
      </Suspense>
    </>
  )
}
