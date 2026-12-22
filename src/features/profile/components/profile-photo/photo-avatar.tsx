import type { UserDetailParsed } from '@keimelion/sdk/schemas'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { cn } from '@/lib/utils'

interface PhotoAvatarProps {
  user: UserDetailParsed
  className: string
}

export function PhotoAvatar({ user, className }: PhotoAvatarProps): React.JSX.Element {
  const initial = (user.username ?? user.email).charAt(0).toUpperCase()
  return (
    <Avatar className={cn('border border-border', className)}>
      {user.avatar === null ? null : (
        <AvatarImage
          src={user.avatar.urls.sm}
          alt=""
          referrerPolicy="no-referrer"
          className="object-cover"
        />
      )}
      <AvatarFallback className="font-semibold">
        <span
          aria-hidden="true"
          className="group-hover/photo:opacity-0 group-focus-visible/photo:opacity-0 group-data-dragging/photo:opacity-0"
        >
          {initial}
        </span>
      </AvatarFallback>
    </Avatar>
  )
}
