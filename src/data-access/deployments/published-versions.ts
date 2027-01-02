import { EXTENSION_ID, WEB_APP_URL } from '@/lib/app-links'

const REVALIDATE_SECONDS = 300
const TIMEOUT_MILLISECONDS = 5000
const WEB_FOOTER_VERSION_PATTERN = /©[^<"]*\sv(\d+\.\d+\.\d+)/
const EXTENSION_UPDATE_VERSION_PATTERN = /<updatecheck[^>]*\sversion="([\d.]+)"/
const WEB_HOME_URL = `${WEB_APP_URL}/en`
const REQUESTING_CHROME_VERSION = '140.0'
const EXTENSION_UPDATE_URL = `https://clients2.google.com/service/update2/crx?${new URLSearchParams(
  {
    response: 'updatecheck',
    acceptformat: 'crx3',
    prodversion: REQUESTING_CHROME_VERSION,
    x: `id=${EXTENSION_ID}&uc`,
  },
).toString()}`

async function fetchPublishedVersion(url: string, pattern: RegExp): Promise<string | null> {
  try {
    const response = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS },
      signal: AbortSignal.timeout(TIMEOUT_MILLISECONDS),
    })
    if (!response.ok) return null
    return pattern.exec(await response.text())?.[1] ?? null
  } catch {
    return null
  }
}

export async function fetchWebVersion(): Promise<string | null> {
  return fetchPublishedVersion(WEB_HOME_URL, WEB_FOOTER_VERSION_PATTERN)
}

export async function fetchExtensionVersion(): Promise<string | null> {
  return fetchPublishedVersion(EXTENSION_UPDATE_URL, EXTENSION_UPDATE_VERSION_PATTERN)
}
