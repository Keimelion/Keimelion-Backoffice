const PRODUCTION_WEB_APP_URL = 'https://keimelion.app'
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? ''

export const EXTENSION_ID = 'ofpjhochmmgoifpjnmhigcnodpnddcbi'
export const WEB_APP_URL = process.env.NEXT_PUBLIC_WEB_APP_URL ?? PRODUCTION_WEB_APP_URL
export const EXTENSION_STORE_URL = `https://chromewebstore.google.com/detail/${EXTENSION_ID}`
export const API_HEALTH_URL = `${API_BASE_URL}/health`
