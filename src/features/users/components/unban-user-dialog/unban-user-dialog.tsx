'use client'

import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'
import { TranslatedConfirmDialog } from '@/components/shared/translated-confirm-dialog'
import { useUnbanAdminUser } from '@/features/users/hooks/use-users'
import { translate } from '@/lib/i18n/translate'
import { notifySuccess } from '@/lib/notify'

const NO_REASON_LABEL = '—'

interface UnbanUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserDetailParsed
}

export function UnbanUserDialog({
  open,
  onOpenChange,
  user,
}: UnbanUserDialogProps): React.JSX.Element {
  const mutation = useUnbanAdminUser()

  async function handleConfirm(): Promise<void> {
    await mutation.mutateAsync(user.id)
    notifySuccess({ title: translate('users.mutation.unbanned_toast', { email: user.email }) })
    onOpenChange(false)
  }

  return (
    <TranslatedConfirmDialog
      open={open}
      onOpenChange={onOpenChange}
      namespace="users.unban_dialog"
      values={{ email: user.email, reason: user.banReason ?? NO_REASON_LABEL }}
      onConfirm={handleConfirm}
    />
  )
}
