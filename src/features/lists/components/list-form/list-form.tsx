'use client'

import { useEffect, useMemo, useRef } from 'react'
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
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import {
  MAX_LIST_PERSONAL_NOTE_LENGTH,
  MAX_TAG_NAME_LENGTH,
  MAX_TAGS_PER_RESOURCE,
  listLanguageSchema,
} from '@keimelion/sdk/schemas'
import type { ListLanguageParsed } from '@keimelion/sdk/schemas'
import {
  editListFormResolverSchema,
  type EditListFormValues,
} from '@/features/lists/lists.input-schemas'
import { TagsPicker } from '@/features/items/components/item-form/tags-picker'
import { OccasionTypePicker } from '@/features/occasion-types/components/occasion-type-picker'
import { haveSameUnorderedValues } from '@/lib/have-same-unordered-values'
import { useTranslate } from '@/lib/i18n/use-translate'
import type { MessageId } from '@/lib/i18n/messages/en'
import type { AdminListDetailParsed } from '@keimelion/sdk/schemas'

export type ListFormEditValues = EditListFormValues

const INSPIRATION_SECTION_TITLE_ID = 'list-form-inspiration-section-title'

const LANGUAGE_MESSAGE_IDS: Record<ListLanguageParsed, MessageId> = {
  fr: 'lists.form.language_option.fr',
  en: 'lists.form.language_option.en',
}

interface ListFormProps {
  mode: 'edit'
  list: AdminListDetailParsed
  onSubmit: (values: ListFormEditValues, setError: UseFormSetError<ListFormEditValues>) => void
  onDirtyChange: (isDirty: boolean) => void
  isPending: boolean
  canPublishToInspiration: boolean
}

function buildDefaultValues(list: AdminListDetailParsed): ListFormEditValues {
  return {
    title: list.title,
    description: list.description,
    occasionTypeId: list.occasionTypeId,
    personalNote: list.personalNote,
    isInspiration: list.isInspiration,
    language: list.language,
    tags: list.tags.map((tag) => tag.name),
  }
}

function computeHasChanges(list: AdminListDetailParsed, values: ListFormEditValues): boolean {
  if (values.title !== list.title) return true
  if (values.description !== list.description) return true
  if (values.occasionTypeId !== list.occasionTypeId) return true
  if (values.personalNote !== list.personalNote) return true
  if (values.isInspiration !== list.isInspiration) return true
  if (values.language !== list.language) return true
  const originalTagNames = list.tags.map((tag) => tag.name)
  const submittedTagNames = values.tags ?? []
  return !haveSameUnorderedValues(originalTagNames, submittedTagNames)
}

export function ListForm(props: ListFormProps): React.JSX.Element {
  const { list, onDirtyChange, isPending, onSubmit, canPublishToInspiration } = props
  const t = useTranslate()

  const defaultValues = useMemo(() => buildDefaultValues(list), [list])

  const form = useForm<ListFormEditValues>({
    resolver: zodResolver(editListFormResolverSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues,
  })

  const values = form.watch()
  const isFormValid = editListFormResolverSchema.safeParse(values).success
  const hasChanges = useMemo(() => computeHasChanges(list, values), [list, values])
  const canSubmit = isFormValid && hasChanges && !isPending

  useEffect(() => {
    onDirtyChange(hasChanges)
  }, [hasChanges, onDirtyChange])

  const inspirationSectionRef = useRef<HTMLElement>(null)
  const inspirationErrorMessage = form.formState.errors.isInspiration?.message ?? null

  useEffect(() => {
    if (inspirationErrorMessage === null) return
    inspirationSectionRef.current?.scrollIntoView({ block: 'nearest' })
  }, [inspirationErrorMessage])

  return (
    <Form {...form}>
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void form.handleSubmit((submittedValues) => {
            onSubmit(submittedValues, form.setError)
          })(event)
        }}
        noValidate
      >
        {canPublishToInspiration ? (
          <section
            ref={inspirationSectionRef}
            aria-labelledby={INSPIRATION_SECTION_TITLE_ID}
            className="flex flex-col gap-3 rounded-md border border-border bg-muted/20 p-4"
          >
            <header className="flex flex-col gap-1">
              <h3
                id={INSPIRATION_SECTION_TITLE_ID}
                className="text-sm font-semibold text-foreground"
              >
                {t('lists.form.inspiration_section.title')}
              </h3>
              <p className="text-xs text-muted-foreground">
                {t('lists.form.inspiration_section.description')}
              </p>
            </header>
            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="isInspiration"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex flex-row items-center gap-3">
                      <FormControl>
                        <Switch
                          checked={field.value ?? false}
                          onCheckedChange={field.onChange}
                          disabled={isPending}
                        />
                      </FormControl>
                      <FormLabel className="mb-0">{t('lists.form.is_inspiration_label')}</FormLabel>
                    </div>
                    <FormDescription>{t('lists.form.is_inspiration_help')}</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="language"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('lists.form.language_label')}</FormLabel>
                    <Select
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      disabled={isPending}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder={t('lists.form.language_placeholder')} />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        {listLanguageSchema.options.map((language) => (
                          <SelectItem key={language} value={language}>
                            {t(LANGUAGE_MESSAGE_IDS[language])}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
          </section>
        ) : null}

        <FormField
          control={form.control}
          name="title"
          render={({ field }) => (
            <FormItem>
              <FormLabel required>{t('lists.form.title_label')}</FormLabel>
              <FormControl>
                <Input
                  placeholder={t('lists.form.title_placeholder')}
                  disabled={isPending}
                  value={typeof field.value === 'string' ? field.value : ''}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="description"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('lists.form.description_label')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={t('lists.form.description_placeholder')}
                  disabled={isPending}
                  value={typeof field.value === 'string' ? field.value : ''}
                  onChange={(event) => {
                    const next = event.target.value
                    field.onChange(next.length > 0 ? next : null)
                  }}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  rows={3}
                />
              </FormControl>
              <FormDescription>{t('lists.form.description_help')}</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="personalNote"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('lists.form.personal_note_label')}</FormLabel>
              <FormControl>
                <Textarea
                  placeholder={t('lists.form.personal_note_placeholder')}
                  disabled={isPending}
                  value={field.value ?? ''}
                  onChange={(event) => {
                    const next = event.target.value
                    field.onChange(next.length > 0 ? next : null)
                  }}
                  onBlur={field.onBlur}
                  name={field.name}
                  ref={field.ref}
                  rows={2}
                />
              </FormControl>
              <FormDescription className="text-right">
                {t('lists.form.personal_note_counter', {
                  count: field.value?.length ?? 0,
                  max: MAX_LIST_PERSONAL_NOTE_LENGTH,
                })}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="occasionTypeId"
          render={({ field }) => (
            <FormItem className="flex flex-col">
              <FormLabel>{t('lists.form.occasion_type_label')}</FormLabel>
              <FormControl>
                <OccasionTypePicker
                  value={typeof field.value === 'string' ? field.value : null}
                  onChange={(next) => {
                    field.onChange(next)
                  }}
                  disabled={isPending}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="tags"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('lists.form.tags_label')}</FormLabel>
              <FormControl>
                <TagsPicker
                  value={field.value ?? []}
                  onChange={(nextTags) => {
                    field.onChange(nextTags)
                  }}
                  disabled={isPending}
                  max={MAX_TAGS_PER_RESOURCE}
                  maxNameLength={MAX_TAG_NAME_LENGTH}
                />
              </FormControl>
              <FormDescription>
                {t('lists.form.tags_help', { max: MAX_TAGS_PER_RESOURCE })}
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />

        {form.formState.errors.root ? (
          <p className="text-sm font-medium text-destructive">
            {form.formState.errors.root.message}
          </p>
        ) : null}

        <div className="flex justify-end pt-2">
          <Button type="submit" disabled={!canSubmit}>
            {isPending ? t('lists.form.submit_pending') : t('lists.form.submit_edit')}
          </Button>
        </div>
      </form>
    </Form>
  )
}
