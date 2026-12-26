'use client'

import { Send } from 'lucide-react'
import { ApiError } from '@keimelion/sdk/client'
import { ErrorCode } from '@keimelion/sdk/enums'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'
import { IconButton } from '@/components/shared/icon-button'
import { useResendInvitation } from '@/features/users/hooks/use-users'
import { translate } from '@/lib/i18n/translate'
import { useTranslate } from '@/lib/i18n/use-translate'
import { notifyError, notifySuccess } from '@/lib/notify'

interface ResendInvitationButtonProps {
  user: AdminUserDetailParsed
}

export function ResendInvitationButton({ user }: ResendInvitationButtonProps): React.JSX.Element {
  const t = useTranslate()
  const mutation = useResendInvitation()

  function handleClick(): void {
    mutation.mutate(user.id, {
      onSuccess: (updatedUser) => {
        notifySuccess({
          title: translate('users.mutation.invitation_resent_toast', { email: updatedUser.email }),
        })
      },
      onError: notifyResendError,
    })
  }

  return (
    <IconButton
      label={t('users.actions.resend_invitation', { name: user.username ?? user.email })}
      disabled={mutation.isPending}
      onClick={handleClick}
    >
      <Send />
    </IconButton>
  )
}

function notifyResendError(error: Error): void {
  if (error instanceof ApiError && error.code === ErrorCode.STAFF_INVITATION_NOT_PENDING) {
    notifyError({ title: error.message })
    return
  }
  notifyError(error)
}
