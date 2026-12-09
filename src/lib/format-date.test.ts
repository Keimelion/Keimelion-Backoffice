import { describe, expect, it } from 'vitest'
import { formatDate, formatIsoDate, formatIsoDayMonth } from './format-date'

describe('formatDate', () => {
  it('formats a known ISO string as dd/MM/yyyy', () => {
    expect(formatDate(new Date('2024-03-15T00:00:00.000Z'))).toBe('15/03/2024')
  })

  it('handles UTC midnight input without off-by-one day error', () => {
    expect(formatDate(new Date('2024-01-01T00:00:00.000Z'))).toBe('01/01/2024')
  })
})

describe('formatIsoDate', () => {
  it('formats a YYYY-MM-DD calendar day as dd/MM/yyyy without shifting it to the local zone', () => {
    expect(formatIsoDate('2026-12-08')).toBe('08/12/2026')
  })
})

describe('formatIsoDayMonth', () => {
  it('formats a YYYY-MM-DD calendar day as dd/MM in UTC', () => {
    expect(formatIsoDayMonth('2026-01-01')).toBe('01/01')
  })
})
