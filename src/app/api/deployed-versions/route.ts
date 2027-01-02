import { NextResponse } from 'next/server'
import type { DeployedVersionsResponse } from '@/data-access/deployments/deployments.api'
import {
  fetchExtensionVersion,
  fetchWebVersion,
} from '@/data-access/deployments/published-versions'

export const dynamic = 'force-dynamic'

export async function GET(): Promise<NextResponse<DeployedVersionsResponse>> {
  const [web, extension] = await Promise.all([fetchWebVersion(), fetchExtensionVersion()])
  return NextResponse.json({ web, extension })
}
