'use client'

import { useState } from 'react'
import { Pencil, Plus, Trash2, UserCheck, UserX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  ClearFiltersButton,
  DataTable,
  DataTableFilters,
  DataTablePagination,
} from '@/components/shared/data-table'
import type { DataTableColumn, FilterDefinition } from '@/components/shared/data-table'
import { IconButton } from '@/components/shared/icon-button'
import { useListSearchParams } from '@/components/shared/use-list-search-params'
import { UserAvatar } from '@/components/shared/user-avatar'
import { getStoredUser, isAdmin, isAllowedBackofficeRole } from '@/data-access/_shared/auth-storage'
import { listUsersQuerySchema } from '@/features/users/users.input-schemas'
import { formatDate } from '@/lib/format-date'
import { useTranslate } from '@/lib/i18n/use-translate'
import { useUsers } from '@/features/users/hooks/use-users'
import { useCurrentUserRole } from '@/features/auth/hooks/use-current-user-role'
import { RoleBadge } from '@/features/users/components/role-badge'
import { ROLE_PARAM, RoleFilter } from '@/features/users/components/role-filter'
import { UserStatusBadge } from '@/features/users/components/user-status-badge'
import { ResendInvitationButton } from '@/features/users/components/resend-invitation-button'
import { VerifyEmailButton } from '@/features/users/components/verify-email-button'
import { BanUserDialog } from '@/features/users/components/ban-user-dialog'
import { UnbanUserDialog } from '@/features/users/components/unban-user-dialog'
import { CreateUserDialog } from '@/features/users/components/create-user-dialog'
import { EditUserDialog } from '@/features/users/components/edit-user-dialog'
import { DeleteUserDialog } from '@/features/users/components/delete-user-dialog'
import { USER_STATUS_VALUES, UserRoles, UserStatuses } from '@keimelion/sdk/enums'
import type { UserRole } from '@keimelion/sdk/enums'
import type { AdminUserDetailParsed } from '@keimelion/sdk/schemas'

const STATUS_PARAM = 'status'

export function UsersPageContent(): React.JSX.Element {
  const t = useTranslate()
  const filters = useListSearchParams(listUsersQuerySchema)
  const currentRole = useCurrentUserRole()
  const isCurrentUserAdmin = currentRole !== null && isAdmin(currentRole)
  const isCurrentUserStaff = currentRole !== null && isAllowedBackofficeRole(currentRole)
  const currentUserId = getStoredUser()?.id ?? null

  const [isCreateOpen, setIsCreateOpen] = useState<boolean>(false)
  const [editTarget, setEditTarget] = useState<AdminUserDetailParsed | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<AdminUserDetailParsed | null>(null)

  const [banTarget, setBanTarget] = useState<AdminUserDetailParsed | null>(null)
  const [unbanTarget, setUnbanTarget] = useState<AdminUserDetailParsed | null>(null)

  const usersQuery = useUsers({
    page: filters.page,
    limit: filters.limit,
    id: filters.id,
    email: filters.email,
    username: filters.username,
    role: filters.role,
    status: filters.status,
    sort: filters.sort,
  })

  const data = usersQuery.data?.items ?? []
  const total = usersQuery.data?.pagination.total ?? 0

  const emptyLabel = t('users.table.empty')

  const usersFilters: FilterDefinition[] = [
    {
      type: 'text',
      paramName: 'email',
      label: t('users.filters.email_label'),
      placeholder: t('users.filters.email_placeholder'),
    },
    {
      type: 'text',
      paramName: 'username',
      label: t('users.filters.username_label'),
      placeholder: t('users.filters.username_placeholder'),
    },
    {
      type: 'multi-select',
      paramName: STATUS_PARAM,
      label: t('users.filters.status_label'),
      placeholder: t('users.filters.status_all'),
      options: USER_STATUS_VALUES.map((status) => ({
        value: status,
        label: t(`users.status.${status}`),
      })),
    },
  ]

  const usersColumns: DataTableColumn<AdminUserDetailParsed>[] = [
    {
      key: 'avatar',
      header: '',
      className: 'w-10',
      cell: (user) => (
        <UserAvatar src={user.avatar?.urls.sm ?? null} name={user.username ?? user.email} />
      ),
    },
    {
      key: 'email',
      header: t('users.table.column.email'),
      sortable: true,
      cell: (user) => <span className="font-medium">{user.email}</span>,
    },
    {
      key: 'username',
      header: t('users.table.column.username'),
      sortable: true,
      cell: (user) => <span className="text-muted-foreground">{user.username ?? '—'}</span>,
    },
    {
      key: 'role',
      header: t('users.table.column.role'),
      cell: (user) => <RoleBadge role={user.role} />,
    },
    {
      key: 'status',
      header: t('users.table.column.status'),
      cell: (user) => <UserStatusBadge status={user.status} />,
    },
    {
      key: 'createdAt',
      header: t('users.table.column.created'),
      sortable: true,
      cell: (user) => formatDate(user.createdAt),
    },
    {
      key: 'lastActiveAt',
      header: t('users.table.column.last_active'),
      sortable: true,
      cell: (user) => (user.lastActiveAt !== null ? formatDate(user.lastActiveAt) : '—'),
    },
    ...(isCurrentUserStaff
      ? [
          {
            key: 'actions',
            header: t('users.table.column.actions'),
            className: 'w-44 text-right',
            cell: (user: AdminUserDetailParsed) => {
              const identifier = user.username ?? user.email
              const isSelf = user.id === currentUserId
              return (
                <div className="flex justify-end gap-0.5">
                  {isCurrentUserAdmin && user.status === UserStatuses.INVITED ? (
                    <ResendInvitationButton user={user} />
                  ) : null}
                  {isCurrentUserAdmin && user.emailVerifiedAt === null ? (
                    <VerifyEmailButton user={user} />
                  ) : null}
                  {canBan(user) ? (
                    <IconButton
                      label={t('users.actions.ban', { name: identifier })}
                      tone="destructive"
                      onClick={() => {
                        setBanTarget(user)
                      }}
                    >
                      <UserX />
                    </IconButton>
                  ) : null}
                  {canUnban(user) && !isSelf ? (
                    <IconButton
                      label={t('users.actions.unban', { name: identifier })}
                      onClick={() => {
                        setUnbanTarget(user)
                      }}
                    >
                      <UserCheck />
                    </IconButton>
                  ) : null}
                  {isCurrentUserAdmin ? (
                    <>
                      <IconButton
                        label={
                          isSelf
                            ? t('users.actions.edit_own_tooltip')
                            : t('common.actions.update', { name: identifier })
                        }
                        disabled={isSelf}
                        onClick={() => {
                          setEditTarget(user)
                        }}
                      >
                        <Pencil />
                      </IconButton>
                      <IconButton
                        label={
                          isSelf
                            ? t('users.actions.delete_own_tooltip')
                            : t('common.actions.delete', { name: identifier })
                        }
                        tone="destructive"
                        disabled={isSelf}
                        onClick={() => {
                          setDeleteTarget(user)
                        }}
                      >
                        <Trash2 />
                      </IconButton>
                    </>
                  ) : null}
                </div>
              )
            },
          } satisfies DataTableColumn<AdminUserDetailParsed>,
        ]
      : []),
  ]

  const usersClearableParams = [...usersFilters.map((filter) => filter.paramName), ROLE_PARAM, 'id']

  return (
    <>
      <DataTable
        columns={usersColumns}
        data={data}
        isLoading={usersQuery.isLoading}
        error={usersQuery.error}
        emptyLabel={emptyLabel}
        skeletonRowCount={filters.limit}
        onRetry={() => {
          void usersQuery.refetch()
        }}
        getRowClassName={resolveRowClassName}
        toolbar={
          <div className="flex flex-wrap items-end gap-3">
            <DataTableFilters filters={usersFilters} />
            <div className="mb-1.5 h-6 w-px self-end bg-border" />
            <RoleFilter />
            <ClearFiltersButton paramNames={usersClearableParams} />
            {isCurrentUserAdmin ? (
              <div className="ml-auto">
                <Button
                  size="sm"
                  onClick={() => {
                    setIsCreateOpen(true)
                  }}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  {t('users.actions.create_button')}
                </Button>
              </div>
            ) : null}
          </div>
        }
        footer={<DataTablePagination page={filters.page} pageSize={filters.limit} total={total} />}
      />

      {isCurrentUserAdmin ? (
        <CreateUserDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} />
      ) : null}

      {editTarget !== null ? (
        <EditUserDialog
          open
          onOpenChange={(open) => {
            if (!open) setEditTarget(null)
          }}
          user={editTarget}
        />
      ) : null}

      {deleteTarget !== null ? (
        <DeleteUserDialog
          open
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null)
          }}
          user={deleteTarget}
        />
      ) : null}

      {banTarget !== null ? (
        <BanUserDialog
          open
          onOpenChange={(open) => {
            if (!open) setBanTarget(null)
          }}
          user={banTarget}
        />
      ) : null}

      {unbanTarget !== null ? (
        <UnbanUserDialog
          open
          onOpenChange={(open) => {
            if (!open) setUnbanTarget(null)
          }}
          user={unbanTarget}
        />
      ) : null}
    </>
  )
}

const BANNABLE_ROLES: readonly UserRole[] = [UserRoles.USER, UserRoles.CREATOR]

function canBan(user: AdminUserDetailParsed): boolean {
  return BANNABLE_ROLES.includes(user.role) && user.bannedAt === null && user.deletedAt === null
}

function canUnban(user: AdminUserDetailParsed): boolean {
  return user.bannedAt !== null && user.deletedAt === null
}

function resolveRowClassName(user: AdminUserDetailParsed): string | undefined {
  if (user.deletedAt !== null) return 'opacity-50'
  return undefined
}
