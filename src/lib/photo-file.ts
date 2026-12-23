import type { MessageId } from '@/lib/i18n/messages/en'

const ACCEPTED_PHOTO_TYPES: readonly string[] = ['image/jpeg', 'image/png', 'image/webp']
const MAX_PHOTO_BYTES = 10 * 1024 * 1024

export const PHOTO_ACCEPT = ACCEPTED_PHOTO_TYPES.join(',')

export function resolvePhotoFileErrorId(photo: File): MessageId | null {
  if (!ACCEPTED_PHOTO_TYPES.includes(photo.type)) return 'common.image_upload.error.invalid_type'
  if (photo.size > MAX_PHOTO_BYTES) return 'common.image_upload.error.too_large'
  return null
}
