import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { fetchExtensionVersion, fetchWebVersion } from './published-versions'

const WEB_HTML = '<footer><p class="text-xs">© 2027 Keimêlion · v1.5.0</p></footer>'
const EXTENSION_XML =
  '<?xml version="1.0"?><gupdate protocol="2.0"><app status="ok"><updatecheck size="1" status="ok" version="1.1.1"/></app></gupdate>'
const HTTP_SERVER_ERROR = 500

const fetchMock = vi.fn<typeof fetch>()

beforeEach(() => {
  fetchMock.mockReset()
  vi.stubGlobal('fetch', fetchMock)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('published versions', () => {
  it('reads the web version from the site footer', async () => {
    fetchMock.mockResolvedValue(new Response(WEB_HTML))
    await expect(fetchWebVersion()).resolves.toBe('1.5.0')
  })

  it('reads the extension version from the Chrome Web Store update manifest', async () => {
    fetchMock.mockResolvedValue(new Response(EXTENSION_XML))
    await expect(fetchExtensionVersion()).resolves.toBe('1.1.1')
  })

  it('returns null when the page carries no version', async () => {
    fetchMock.mockResolvedValue(new Response('<footer></footer>'))
    await expect(fetchWebVersion()).resolves.toBeNull()
  })

  it('returns null on an error status', async () => {
    fetchMock.mockResolvedValue(new Response(WEB_HTML, { status: HTTP_SERVER_ERROR }))
    await expect(fetchWebVersion()).resolves.toBeNull()
  })

  it('returns null when the request fails', async () => {
    fetchMock.mockRejectedValue(new Error('Network error'))
    await expect(fetchExtensionVersion()).resolves.toBeNull()
  })
})
