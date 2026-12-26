'use client'

import { useState } from 'react'
import type { UseFormSetError } from 'react-hook-form'
import { UserRoles } from '@keimelion/sdk/enums'
import { FormDialog } from '@/components/shared/form-dialog'
import { TranslatedConfirmDialog } from '@/components/shared/translated-confirm-dialog'
import { UserForm } from '@/features/users/components/user-form'
import type { UserFormEditValues } from '@/features/users/components/user-form'
import { useUpdateAdminUser } from '@/features/users/hooks/use-users'
import { translate } from '@/lib/i18n/translate'
import { notifySuccess } from '@/lib/notify'
import { useTranslate } from '@/lib/i18n/use-translate'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'

interface EditUserDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  user: AdminUserDetailParsed
}

interface PendingSubmission {
  values: UserFormEditValues
  setError: UseFormSetError<UserFormEditValues>
}

export function EditUserDialog({
  open,
  onOpenChange,
  user,
}: EditUserDialogProps): React.JSX.Element {
  const t = useTranslate()
  const [isFormDirty, setIsFormDirty] = useState<boolean>(false)
  const [pendingDemotion, setPendingDemotion] = useState<PendingSubmission | null>(null)
  const mutation = useUpdateAdminUser()

  function submitUpdate({ values, setError }: PendingSubmission): void {
    mutation.mutate(
      { id: user.id, input: values },
      {
        onSuccess: () => {
          notifySuccess({ title: translate('users.mutation.updated_toast') })
          onOpenChange(false)
        },
        onError: (error) => {
          setError('root', { message: error.message })
        },
      },
    )
  }

  function handleSubmit(
    values: UserFormEditValues,
    setError: UseFormSetError<UserFormEditValues>,
  ): void {
    const isCreatorDemotion =
      user.role === UserRoles.CREATOR &&
      values.role !== undefined &&
      values.role !== UserRoles.CREATOR
    if (isCreatorDemotion) {
      setPendingDemotion({ values, setError })
      return
    }
    submitUpdate({ values, setError })
  }

  return (
    <>
      <FormDialog
        open={open}
        onOpenChange={onOpenChange}
        title={t('users.edit.dialog_title')}
        isFormDirty={isFormDirty}
      >
        <UserForm
          mode="edit"
          user={user}
          onSubmit={handleSubmit}
          onDirtyChange={setIsFormDirty}
          isPending={mutation.isPending}
        />
      </FormDialog>

      <TranslatedConfirmDialog
        open={pendingDemotion !== null}
        onOpenChange={(isOpen) => {
          if (!isOpen) setPendingDemotion(null)
        }}
        namespace="users.creator_demotion_dialog"
        values={{ email: user.email }}
        onConfirm={() => {
          if (pendingDemotion !== null) submitUpdate(pendingDemotion)
        }}
        destructive
      />
    </>
  )
}
