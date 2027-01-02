'use client'

import { useQuery } from '@tanstack/react-query'
import type { UseQueryResult } from '@tanstack/react-query'
import { fetchDeployedVersions } from '@/data-access/deployments/deployments.api'
import type { DeployedVersionsResponse } from '@/data-access/deployments/deployments.api'

export const DEPLOYED_VERSIONS_QUERY_KEY = ['deployments', 'versions'] as const

export function useDeployedVersions(): UseQueryResult<DeployedVersionsResponse> {
  return useQuery({
    queryKey: DEPLOYED_VERSIONS_QUERY_KEY,
    queryFn: fetchDeployedVersions,
  })
}
