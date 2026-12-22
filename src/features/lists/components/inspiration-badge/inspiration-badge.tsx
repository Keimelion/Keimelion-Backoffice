import { Badge } from '@/components/ui/badge'
import { useTranslate } from '@/lib/i18n/use-translate'

const INSPIRATION_BADGE_CLASSES = 'border-transparent bg-amber-500 text-white hover:bg-amber-500/80'

export function InspirationBadge(): React.JSX.Element {
  const t = useTranslate()
  return <Badge className={INSPIRATION_BADGE_CLASSES}>{t('lists.table.inspiration_badge')}</Badge>
}
