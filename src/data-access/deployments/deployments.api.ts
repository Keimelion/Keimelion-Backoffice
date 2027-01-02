import { z } from 'zod'

const DEPLOYED_VERSIONS_PATH = '/api/deployed-versions'

const deployedVersionsSchema = z.object({
  web: z.string().nullable(),
  extension: z.string().nullable(),
})

export type DeployedVersionsResponse = z.infer<typeof deployedVersionsSchema>

export async function fetchDeployedVersions(): Promise<DeployedVersionsResponse> {
  const response = await fetch(DEPLOYED_VERSIONS_PATH)
  return deployedVersionsSchema.parse(await response.json())
}
