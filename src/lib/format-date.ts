const DATE_FORMAT_LOCALE = 'en-GB'
const DATE_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}

export function formatDate(date: Date): string {
  return date.toLocaleDateString(DATE_FORMAT_LOCALE, DATE_FORMAT_OPTIONS)
}

export function formatIsoDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(DATE_FORMAT_LOCALE, {
    ...DATE_FORMAT_OPTIONS,
    timeZone: 'UTC',
  })
}

export function formatIsoDayMonth(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString(DATE_FORMAT_LOCALE, {
    day: '2-digit',
    month: '2-digit',
    timeZone: 'UTC',
  })
}
