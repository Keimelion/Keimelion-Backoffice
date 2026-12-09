'use client'

import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useUrlParams } from '@/components/shared/use-url-params'
import { useTranslate } from '@/lib/i18n/use-translate'

interface ClearFiltersButtonProps {
  paramNames: string[]
}

export function ClearFiltersButton({
  paramNames,
}: ClearFiltersButtonProps): React.JSX.Element | null {
  const { searchParams, clearParams } = useUrlParams()
  const t = useTranslate()
  const hasActive = paramNames.some((name) => searchParams.has(name))

  if (!hasActive) return null

  return (
    <>
      <div className="mb-1.5 h-6 w-px self-end bg-border" />
      <Button
        variant="ghost"
        size="sm"
        className="mb-0.5 h-9 gap-1 px-2 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground"
        onClick={() => {
          clearParams(paramNames)
        }}
      >
        <X className="h-3.5 w-3.5" />
        {t('common.actions.clear_filters')}
      </Button>
    </>
  )
}
