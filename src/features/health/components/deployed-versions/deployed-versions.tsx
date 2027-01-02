'use client'

import { useApiVersion } from '@/features/health/hooks/use-api-version'
import { useDeployedVersions } from '@/features/health/hooks/use-deployed-versions'
import { API_HEALTH_URL, EXTENSION_STORE_URL, WEB_APP_URL } from '@/lib/app-links'
import { APP_VERSION } from '@/lib/app-version'
import { formatAppVersion } from '@/lib/format-app-version'
import type { MessageId } from '@/lib/i18n/messages/en'
import { useTranslate } from '@/lib/i18n/use-translate'

interface LinkedVersion {
  labelId: MessageId
  href: string
  version: string | null
}

export function DeployedVersions(): React.JSX.Element {
  const t = useTranslate()
  const { data: apiVersion } = useApiVersion()
  const { data: deployedVersions } = useDeployedVersions()

  const linkedVersions: readonly LinkedVersion[] = [
    { labelId: 'sidebar.versions.api', href: API_HEALTH_URL, version: apiVersion ?? null },
    {
      labelId: 'sidebar.versions.web',
      href: WEB_APP_URL,
      version: deployedVersions?.web ?? null,
    },
    {
      labelId: 'sidebar.versions.extension',
      href: EXTENSION_STORE_URL,
      version: deployedVersions?.extension ?? null,
    },
  ]

  return (
    <ul className="flex flex-wrap gap-x-3 gap-y-1 px-3 text-xs text-muted-foreground">
      <li>{t('sidebar.versions.backoffice', { version: APP_VERSION })}</li>
      {linkedVersions.map(({ labelId, href, version }) => (
        <li key={labelId}>
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="underline-offset-2 hover:text-foreground hover:underline"
          >
            {t(labelId, {
              version:
                version === null ? t('sidebar.versions.unknown') : formatAppVersion(version, null),
            })}
          </a>
        </li>
      ))}
    </ul>
  )
}
