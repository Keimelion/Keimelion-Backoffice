import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { renderWithIntl } from '@/test/test-utils'
import { LocaleSelect } from './locale-select'

const PLACEHOLDER = 'Not set'

describe('LocaleSelect', () => {
  it('shows the placeholder when no locale is set', () => {
    renderWithIntl(<LocaleSelect value={null} onChange={vi.fn()} placeholder={PLACEHOLDER} />)
    expect(screen.getByRole('combobox')).toHaveTextContent(PLACEHOLDER)
  })

  it('shows the flag and native name of the selected locale', () => {
    renderWithIntl(<LocaleSelect value="fr" onChange={vi.fn()} placeholder={PLACEHOLDER} />)
    expect(screen.getByRole('combobox')).toHaveTextContent('🇫🇷 Français')
  })

  it('offers every locale with its flag and native name, without an empty option', async () => {
    renderWithIntl(<LocaleSelect value="fr" onChange={vi.fn()} placeholder={PLACEHOLDER} />)
    await userEvent.click(screen.getByRole('combobox'))
    const options = await screen.findAllByRole('option')
    expect(options.map((option) => option.textContent)).toEqual(['🇫🇷 Français', '🇬🇧 English'])
  })

  it('calls onChange with the picked locale', async () => {
    const onChange = vi.fn()
    renderWithIntl(<LocaleSelect value={null} onChange={onChange} placeholder={PLACEHOLDER} />)
    await userEvent.click(screen.getByRole('combobox'))
    await userEvent.click(await screen.findByRole('option', { name: '🇬🇧 English' }))
    expect(onChange).toHaveBeenCalledWith('en')
  })

  it('is disabled when asked', () => {
    renderWithIntl(
      <LocaleSelect value={null} onChange={vi.fn()} placeholder={PLACEHOLDER} disabled />,
    )
    expect(screen.getByRole('combobox')).toBeDisabled()
  })
})
