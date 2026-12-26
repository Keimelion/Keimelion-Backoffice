'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import type { Resolver, UseFormSetError } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { USER_ROLE_VALUES, UserRoles } from '@keimelion/sdk/enums'
import type { UserRole } from '@keimelion/sdk/enums'
import { UserAvatar } from '@/components/shared/user-avatar'
import { Button } from '@/components/ui/button'
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  createAdminUserInputSchema,
  editUserFormResolverSchema,
  updateAdminUserInputSchema,
  type CreateAdminUserInput,
  type UpdateAdminUserInput,
} from '@/features/users/users.input-schemas'
import { useTranslate } from '@/lib/i18n/use-translate'
import { RoleBadge } from '@/features/users/components/role-badge'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'

const DEFAULT_CREATE_ROLE = UserRoles.USER

export type UserFormCreateValues = CreateAdminUserInput
export type UserFormEditValues = UpdateAdminUserInput

interface UserFormValues extends Omit<UserFormCreateValues, 'role'> {
  role: UserRole
  clearAvatar?: boolean
}

type UserFormProps =
  | {
      mode: 'create'
      onSubmit: (
        values: UserFormCreateValues,
        setError: UseFormSetError<UserFormCreateValues>,
      ) => void
      onDirtyChange: (isDirty: boolean) => void
      isPending: boolean
    }
  | {
      mode: 'edit'
      user: AdminUserDetailParsed
      onSubmit: (values: UserFormEditValues, setError: UseFormSetError<UserFormEditValues>) => void
      onDirtyChange: (isDirty: boolean) => void
      isPending: boolean
    }

function buildDefaultValues(props: UserFormProps): UserFormValues {
  if (props.mode === 'edit') {
    return {
      email: props.user.email,
      username: props.user.username,
      role: props.user.role,
      clearAvatar: false,
    }
  }
  return { email: '', username: null, role: DEFAULT_CREATE_ROLE }
}

export function UserForm(props: UserFormProps): React.JSX.Element {
  const { mode, onDirtyChange, isPending } = props
  const t = useTranslate()
  const isEdit = mode === 'edit'

  const form = useForm<UserFormValues>({
    resolver: (isEdit
      ? zodResolver(editUserFormResolverSchema)
      : zodResolver(createAdminUserInputSchema)) as Resolver<UserFormValues>,
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: buildDefaultValues(props),
  })

  const values = form.watch()
  const isFormValid = isEdit
    ? updateAdminUserInputSchema.safeParse({ role: values.role }).success
    : createAdminUserInputSchema.safeParse(values).success
  const { isDirty, dirtyFields } = form.formState
  const canSubmit = isFormValid && isDirty && !isPending

  useEffect(() => {
    onDirtyChange(isDirty)
  }, [isDirty, onDirtyChange])

  const editUser = props.mode === 'edit' ? props.user : null

  return (
    <Form {...form}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void form.handleSubmit((submittedValues) => {
            if (props.mode === 'edit') {
              props.onSubmit(
                {
                  ...(submittedValues.role !== props.user.role && { role: submittedValues.role }),
                  ...(submittedValues.clearAvatar && { clearAvatar: true }),
                },
                form.setError,
              )
              return
            }
            const createInput = createAdminUserInputSchema.safeParse(submittedValues)
            if (!createInput.success) return
            props.onSubmit(createInput.data, form.setError)
          })(event)
        }}
        noValidate
      >
        {editUser !== null ? (
          <div className="flex items-center gap-3 rounded-md border border-border bg-muted/20 p-3">
            <UserAvatar
              src={values.clearAvatar ? null : (editUser.avatar?.urls.md ?? null)}
              name={editUser.username ?? editUser.email}
              size="md"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="truncate text-sm font-medium">
                {editUser.username ?? editUser.email}
              </span>
              {editUser.username !== null ? (
                <span className="truncate text-xs text-muted-foreground">{editUser.email}</span>
              ) : null}
            </div>
            {editUser.avatar === null ? null : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={isPending}
                onClick={() => {
                  form.setValue('clearAvatar', !values.clearAvatar, { shouldDirty: true })
                }}
              >
                {values.clearAvatar ? t('users.form.keep_photo') : t('users.form.remove_photo')}
              </Button>
            )}
          </div>
        ) : null}

        {isEdit ? null : (
          <>
            <FormField
              control={form.control}
              name="email"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('users.form.email_label')}</FormLabel>
                  <FormControl>
                    <Input
                      type="email"
                      placeholder={t('users.form.email_placeholder')}
                      disabled={isPending}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem>
                  <FormLabel required>{t('users.form.username_label')}</FormLabel>
                  <FormControl>
                    <Input
                      placeholder={t('users.form.username_placeholder')}
                      disabled={isPending}
                      value={field.value ?? ''}
                      onChange={(event) => {
                        const next = event.target.value
                        field.onChange(next.length > 0 ? next : null)
                      }}
                    />
                  </FormControl>
                  <FormDescription>{t('users.form.username_help')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </>
        )}

        <FormField
          control={form.control}
          name="role"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('users.form.role_label')}</FormLabel>
              <Select value={field.value} onValueChange={field.onChange} disabled={isPending}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {USER_ROLE_VALUES.map((role) => (
                    <SelectItem key={role} value={role}>
                      <RoleBadge role={role} />
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {isEdit ? null : (
                <FormDescription>{t('users.form.role_help_create')}</FormDescription>
              )}
              <FormMessage />
            </FormItem>
          )}
        />

        {values.clearAvatar ? (
          <p role="status" className="text-sm text-muted-foreground">
            {t('users.form.remove_photo_notice')}
          </p>
        ) : null}

        {isEdit && dirtyFields.role ? (
          <p className="text-sm font-medium text-amber-600 dark:text-amber-400">
            {t('users.form.role_change_warning')}
          </p>
        ) : null}

        {form.formState.errors.root ? (
          <p className="text-sm font-medium text-destructive">
            {form.formState.errors.root.message}
          </p>
        ) : null}

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={!canSubmit}>
            {isPending
              ? t('users.form.submit_pending')
              : isEdit
                ? t('users.form.submit_edit')
                : t('users.form.submit_create')}
          </Button>
        </div>
      </form>
    </Form>
  )
}
