'use client'

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LOCALES, LOCALE_FLAGS, LOCALE_NATIVE_NAMES } from '@/lib/i18n/locale'
import type { Locale } from '@/lib/i18n/locale'

interface LocaleSelectProps {
  value: Locale | null
  onChange: (locale: Locale) => void
  placeholder: string
  disabled?: boolean
  name?: string
  id?: string
  ref?: React.Ref<HTMLButtonElement>
  'aria-invalid'?: boolean
  'aria-required'?: boolean
  'aria-describedby'?: string
}

const NO_VALUE = ''

export function LocaleSelect({
  value,
  onChange,
  placeholder,
  disabled = false,
  name,
  ...triggerProps
}: LocaleSelectProps): React.JSX.Element {
  return (
    <Select
      value={value ?? NO_VALUE}
      onValueChange={(next) => {
        const locale = LOCALES.find((candidate) => candidate === next)
        if (locale !== undefined) onChange(locale)
      }}
      disabled={disabled}
      {...(name === undefined ? {} : { name })}
    >
      <SelectTrigger {...triggerProps}>
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent>
        {LOCALES.map((locale) => (
          <SelectItem key={locale} value={locale}>
            {LOCALE_FLAGS[locale]} {LOCALE_NATIVE_NAMES[locale]}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
