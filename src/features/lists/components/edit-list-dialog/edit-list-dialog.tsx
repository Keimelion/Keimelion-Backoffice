'use client'

import { useState } from 'react'
import type { UseFormSetError } from 'react-hook-form'
import { ErrorCode, HttpStatus, UserRoles } from '@keimelion/sdk/enums'
import { FormDialog } from '@/components/shared/form-dialog'
import { ListForm } from '@/features/lists/components/list-form'
import type { ListFormEditValues } from '@/features/lists/components/list-form'
import { useUpdateList } from '@/features/lists/hooks/use-admin-lists'
import { REMOVED_COVER } from '@/features/lists/lists.input-schemas'
import type { UpdateListInput } from '@/features/lists/lists.input-schemas'
import { applyApiValidationIssues } from '@/lib/apply-api-validation-issues'
import { collapseTagsIssuePaths } from '@/lib/collapse-tags-issue-paths'
import { haveSameUnorderedValues } from '@/lib/have-same-unordered-values'
import { translate } from '@/lib/i18n/translate'
import { notifySuccess } from '@/lib/notify'
import { pickChangedFields } from '@/lib/pick-changed-fields'
import { resolveImageUploadErrorMessageId } from '@/lib/resolve-image-upload-error'
import { useTranslate } from '@/lib/i18n/use-translate'
import type { MessageId } from '@/lib/i18n/messages/en'
import { ApiError } from '@keimelion/sdk/client'
import type { AdminListDetailParsed } from '@keimelion/sdk/schemas'

const UPDATE_LIST_ISSUE_PATHS = [
  'title',
  'description',
  'occasionTypeId',
  'personalNote',
  'isInspiration',
  'language',
  'tags',
] as const

interface EditListDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  list: AdminListDetailParsed
}

const EDITABLE_LIST_FIELDS = [
  'title',
  'description',
  'occasionTypeId',
  'personalNote',
  'isInspiration',
] as const satisfies readonly (keyof ListFormEditValues)[]

export function EditListDialog({
  open,
  onOpenChange,
  list,
}: EditListDialogProps): React.JSX.Element {
  const t = useTranslate()
  const [isFormDirty, setIsFormDirty] = useState<boolean>(false)
  const mutation = useUpdateList()
  const canPublishToInspiration = list.owner?.role === UserRoles.CREATOR

  function handleSubmit(
    values: ListFormEditValues,
    setError: UseFormSetError<ListFormEditValues>,
  ): void {
    const originalScalarFields: Pick<ListFormEditValues, (typeof EDITABLE_LIST_FIELDS)[number]> = {
      title: list.title,
      description: list.description,
      occasionTypeId: list.occasionTypeId,
      personalNote: list.personalNote,
      isInspiration: list.isInspiration,
    }
    const patch: UpdateListInput = pickChangedFields(
      originalScalarFields,
      values,
      EDITABLE_LIST_FIELDS,
    )
    const originalTagNames = list.tags.map((tag) => tag.name)
    const submittedTagNames = values.tags ?? []
    if (!haveSameUnorderedValues(originalTagNames, submittedTagNames)) {
      patch.tags = submittedTagNames
    }
    const submittedLanguage = values.language ?? null
    if (submittedLanguage !== null && submittedLanguage !== list.language) {
      patch.language = submittedLanguage
    }

    const { coverChange } = values
    if (coverChange === REMOVED_COVER) patch.clearCoverImage = true
    const coverImage = coverChange === REMOVED_COVER ? null : coverChange

    mutation.mutate(
      { id: list.id, input: patch, coverImage },
      {
        onSuccess: (updated) => {
          notifySuccess({
            title: translate('lists.mutation.updated_toast', { title: updated.title }),
          })
          onOpenChange(false)
        },
        onError: (error) => {
          const inspirationRefusalMessageId = findInspirationRefusalMessageId(error)
          if (inspirationRefusalMessageId !== null) {
            setError(canPublishToInspiration ? 'isInspiration' : 'root', {
              message: t(inspirationRefusalMessageId),
            })
            return
          }
          const imageErrorMessageId = resolveImageUploadErrorMessageId(error)
          if (imageErrorMessageId !== null) {
            setError('coverChange', { message: t(imageErrorMessageId) })
            return
          }
          if (error instanceof ApiError && error.status === HttpStatus.CONFLICT) {
            setError('title', { message: t('lists.form.error.conflict') })
            return
          }
          if (error instanceof ApiError && error.code === ErrorCode.TAG_INVALID_NAME) {
            setError('tags', { message: t('lists.form.error.tag_invalid_name') })
            return
          }
          if (error instanceof ApiError && error.code === ErrorCode.UNPROCESSABLE_ENTITY) {
            const appliedCount = applyApiValidationIssues(
              collapseTagsIssuePaths(error.issues),
              setError as (path: string, errorValue: { message: string }) => void,
              UPDATE_LIST_ISSUE_PATHS,
            )
            if (appliedCount > 0) return
          }
          setError('root', { message: error.message })
        },
      },
    )
  }

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={t('lists.admin.edit_dialog_title')}
      isFormDirty={isFormDirty}
      size="wide"
    >
      <ListForm
        mode="edit"
        list={list}
        onSubmit={handleSubmit}
        onDirtyChange={setIsFormDirty}
        isPending={mutation.isPending}
        canPublishToInspiration={canPublishToInspiration}
      />
    </FormDialog>
  )
}

function findInspirationRefusalMessageId(error: Error): MessageId | null {
  if (!(error instanceof ApiError)) return null
  if (error.code === ErrorCode.INSPIRATION_CREATOR_ONLY) {
    return 'lists.form.error.inspiration_creator_only'
  }
  if (error.code === ErrorCode.INSPIRATION_LIST_HAS_RESERVATIONS) {
    return 'lists.form.error.inspiration_list_has_reservations'
  }
  return null
}
