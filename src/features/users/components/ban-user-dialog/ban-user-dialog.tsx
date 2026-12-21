'use client'

import { useState } from 'react'
import type { UseFormSetError } from 'react-hook-form'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'
import { FormDialog } from '@/components/shared/form-dialog'
import { TranslatedConfirmDialog } from '@/components/shared/translated-confirm-dialog'
import { BanUserForm } from '@/features/users/components/ban-user-form'
import { useBanAdminUser } from '@/features/users/hooks/use-users'
import type { BanUserFormValues } from '@/features/users/users.input-schemas'
import { translate } from '@/lib/i18n/translate'
import { useTranslate } from '@/lib/i18n/use-translate'
import { notifySuccess } from '@/lib/notify'

interface PendingBan {
  values: BanUserFormValues
  setError: UseFormSetError<BanUserFormValues>
}

interface BanUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserDetailParsed
}

export function BanUserDialog({ open, onOpenChange, user }: BanUserDialogProps): React.JSX.Element {
  const t = useTranslate()
  const [isFormDirty, setIsFormDirty] = useState<boolean>(false)
  const [pendingBan, setPendingBan] = useState<PendingBan | null>(null)
  const mutation = useBanAdminUser()

  function handleSubmit(
    values: BanUserFormValues,
    setError: UseFormSetError<BanUserFormValues>,
  ): void {
    setPendingBan({ values, setError })
  }

  async function handleConfirm(): Promise<void> {
    if (pendingBan === null) return
    try {
      await mutation.mutateAsync({ id: user.id, input: pendingBan.values })
      notifySuccess({ title: translate('users.mutation.banned_toast', { email: user.email }) })
      onOpenChange(false)
    } catch (error) {
      pendingBan.setError('root', {
        message: error instanceof Error ? error.message : translate('query.error.default'),
      })
    }
  }

  return (
    <>
      <FormDialog
        open={open}
        onOpenChange={onOpenChange}
        title={t('users.ban.dialog_title')}
        isFormDirty={isFormDirty}
      >
        <BanUserForm
          email={user.email}
          onSubmit={handleSubmit}
          onDirtyChange={setIsFormDirty}
          isPending={mutation.isPending}
        />
      </FormDialog>

      <TranslatedConfirmDialog
        open={pendingBan !== null}
        onOpenChange={(isConfirmOpen) => {
          if (!isConfirmOpen) setPendingBan(null)
        }}
        namespace="users.ban_dialog"
        values={{ email: user.email }}
        onConfirm={handleConfirm}
        destructive
      />
    </>
  )
}
