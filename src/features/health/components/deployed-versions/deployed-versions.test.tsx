import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DeployedVersionsResponse } from '@/data-access/deployments/deployments.api'
import { mockUseQueryResult, renderWithIntl } from '@/test/test-utils'
import { DeployedVersions } from './deployed-versions'

vi.mock('@/features/health/hooks/use-api-version', () => ({
  useApiVersion: vi.fn(),
}))

vi.mock('@/features/health/hooks/use-deployed-versions', () => ({
  useDeployedVersions: vi.fn(),
}))

vi.mock('@/lib/app-version', () => ({
  APP_VERSION: 'v0.2.0+a1b2c3d',
}))

vi.mock('@/lib/app-links', () => ({
  API_HEALTH_URL: 'https://api.example.com/health',
  WEB_APP_URL: 'https://web.example.com',
  EXTENSION_STORE_URL: 'https://store.example.com/extension',
}))

import { useApiVersion } from '@/features/health/hooks/use-api-version'
import { useDeployedVersions } from '@/features/health/hooks/use-deployed-versions'

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(useApiVersion).mockReturnValue(mockUseQueryResult({ data: '0.2.0' }))
  vi.mocked(useDeployedVersions).mockReturnValue(
    mockUseQueryResult<DeployedVersionsResponse>({ data: { web: '1.5.0', extension: '1.1.1' } }),
  )
})

describe('DeployedVersions', () => {
  it.each([
    ['API v0.2.0', 'https://api.example.com/health'],
    ['Web v1.5.0', 'https://web.example.com'],
    ['Extension v1.1.1', 'https://store.example.com/extension'],
  ])('links %s to %s', (name, href) => {
    renderWithIntl(<DeployedVersions />)
    expect(screen.getByRole('link', { name })).toHaveAttribute('href', href)
  })

  it('shows the Backoffice version without a link', () => {
    renderWithIntl(<DeployedVersions />)
    expect(screen.getByText('Backoffice v0.2.0+a1b2c3d')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /Backoffice/ })).not.toBeInTheDocument()
  })

  it('keeps the links with a placeholder while the versions are loading', () => {
    vi.mocked(useApiVersion).mockReturnValue(mockUseQueryResult<string>({ isLoading: true }))
    vi.mocked(useDeployedVersions).mockReturnValue(
      mockUseQueryResult<DeployedVersionsResponse>({ isLoading: true }),
    )
    renderWithIntl(<DeployedVersions />)
    expect(screen.getByRole('link', { name: 'API —' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Web —' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Extension —' })).toBeInTheDocument()
  })

  it('shows a placeholder only for the version that could not be read', () => {
    vi.mocked(useDeployedVersions).mockReturnValue(
      mockUseQueryResult<DeployedVersionsResponse>({ data: { web: null, extension: '1.1.1' } }),
    )
    renderWithIntl(<DeployedVersions />)
    expect(screen.getByRole('link', { name: 'Web —' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Extension v1.1.1' })).toBeInTheDocument()
  })
})
