'use client'

import { MailCheck } from 'lucide-react'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'
import { IconButton } from '@/components/shared/icon-button'
import { useVerifyAdminUserEmail } from '@/features/users/hooks/use-users'
import { translate } from '@/lib/i18n/translate'
import { useTranslate } from '@/lib/i18n/use-translate'
import { notifyError, notifySuccess } from '@/lib/notify'

interface VerifyEmailButtonProps {
  user: AdminUserDetailParsed
}

export function VerifyEmailButton({ user }: VerifyEmailButtonProps): React.JSX.Element {
  const t = useTranslate()
  const mutation = useVerifyAdminUserEmail()

  function handleClick(): void {
    mutation.mutate(user.id, {
      onSuccess: (updatedUser) => {
        notifySuccess({
          title: translate('users.mutation.email_verified_toast', { email: updatedUser.email }),
        })
      },
      onError: notifyError,
    })
  }

  return (
    <IconButton
      label={t('users.actions.verify_email', { name: user.username ?? user.email })}
      disabled={mutation.isPending}
      onClick={handleClick}
    >
      <MailCheck />
    </IconButton>
  )
}
