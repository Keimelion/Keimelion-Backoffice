'use client'

import { useMutation } from '@tanstack/react-query'
import type { UseMutationResult } from '@tanstack/react-query'
import type { UserDetailParsed } from '@keimelion/sdk/schemas'
import { updateStoredUser } from '@/data-access/_shared/auth-storage'
import { updateMe } from '@/data-access/users/profile.api'
import { CURRENT_USER_QUERY_KEY } from '@/features/auth/hooks/use-current-user'
import { cropPhoto } from '@/features/profile/crop-photo'
import type { PhotoCrop } from '@/features/profile/crop-photo'
import { translate } from '@/lib/i18n/translate'
import { notifySuccess } from '@/lib/notify'
import { queryClient } from '@/lib/query-client'

export function useSavePhoto(): UseMutationResult<UserDetailParsed, Error, PhotoCrop | null> {
  return useMutation<UserDetailParsed, Error, PhotoCrop | null>({
    meta: { silent: true },
    mutationFn: async (crop) => {
      if (crop === null) return updateMe({ clearAvatar: true }, null)
      return updateMe({}, await cropPhoto(crop))
    },
    onSuccess: (user, crop) => {
      updateStoredUser(user)
      queryClient.setQueryData(CURRENT_USER_QUERY_KEY, user)
      notifySuccess({
        title: translate(crop === null ? 'profile.photo.removed' : 'profile.photo.saved'),
      })
    },
  })
}
