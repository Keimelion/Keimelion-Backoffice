'use client'

import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import type { UseFormSetError } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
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
import { Textarea } from '@/components/ui/textarea'
import { banUserFormSchema, type BanUserFormValues } from '@/features/users/users.input-schemas'
import { useTranslate } from '@/lib/i18n/use-translate'

interface BanUserFormProps {
  email: string
  onSubmit: (values: BanUserFormValues, setError: UseFormSetError<BanUserFormValues>) => void
  onDirtyChange: (isDirty: boolean) => void
  isPending: boolean
}

export function BanUserForm({
  email,
  onSubmit,
  onDirtyChange,
  isPending,
}: BanUserFormProps): React.JSX.Element {
  const t = useTranslate()
  const form = useForm<BanUserFormValues>({
    resolver: zodResolver(banUserFormSchema),
    mode: 'onChange',
    defaultValues: { reason: '' },
  })
  const { isDirty, isValid, errors } = form.formState

  useEffect(() => {
    onDirtyChange(isDirty)
  }, [isDirty, onDirtyChange])

  return (
    <Form {...form}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void form.handleSubmit((values) => {
            onSubmit(values, form.setError)
          })(event)
        }}
        noValidate
      >
        <p className="text-sm text-muted-foreground">{t('users.ban.description', { email })}</p>

        <FormField
          control={form.control}
          name="reason"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>{t('users.ban.reason_label')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={t('users.ban.reason_placeholder')}
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormDescription>{t('users.ban.reason_help')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {errors.root ? (
          <p className="text-sm font-medium text-destructive">{errors.root.message}</p>
        ) : null}

        <div className="flex justify-end pt-2">
          <Button type="submit" variant="destructive" disabled={!isValid || isPending}>
            {isPending ? t('users.ban.submit_pending') : t('users.ban.submit')}
          </Button>
        </div>
      </form>
    </Form>
  )
}
