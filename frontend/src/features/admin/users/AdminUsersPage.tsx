import { PencilIcon, SearchIcon, ShieldIcon, UsersIcon } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import {
  useAssignRealmRole,
  useKcUserRoles,
  useKcUsers,
  useKcUsersCount,
  useRealmRoles,
  useRemoveRealmRole,
  useUpdateKcUser,
  type KcUser,
} from '@/api/admin-users'
import { useSession } from '@/auth/useSession'
import { EmptyState } from '@/components/shared/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import { Spinner } from '@/components/ui/spinner'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatDate } from '@/lib/format'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 15
/** The store's own roles; Keycloak built-ins are noise for this back-office. */
const MANAGED_ROLES = ['USER', 'ADMIN']
const ALL = 'ALL'

function RolesDialog({ user, trigger }: { user: KcUser; trigger: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const session = useSession()
  const { data: realmRoles } = useRealmRoles()
  const { data: userRoles, isLoading } = useKcUserRoles(open ? user.id : undefined)
  const assign = useAssignRealmRole()
  const remove = useRemoveRealmRole()
  const pending = assign.isPending || remove.isPending
  const isSelf = session.user?.profile.sub === user.id

  const managed = (realmRoles ?? []).filter((r) => MANAGED_ROLES.includes(r.name))
  const assigned = new Set((userRoles ?? []).map((r) => r.name))

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.users.roles')}</DialogTitle>
          <DialogDescription>
            <span className="text-xs font-medium">{user.username}</span>
            {isSelf && <span className="ml-2 text-muted-foreground">{t('admin.users.selfWarning')}</span>}
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Skeleton className="h-16" />
        ) : (
          <div className="flex flex-col gap-2">
            {managed.map((role) => {
              const hasRole = assigned.has(role.name)
              const lockSelf = isSelf && role.name === 'ADMIN'
              return (
                <Label
                  key={role.id}
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-md border border-border p-3',
                    lockSelf && 'cursor-not-allowed opacity-60',
                  )}
                >
                  <Checkbox
                    checked={hasRole}
                    disabled={pending || lockSelf}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        assign.mutate({ userId: user.id, role })
                      } else {
                        remove.mutate({ userId: user.id, role })
                      }
                    }}
                  />
                  <span className="text-sm font-medium">{role.name}</span>
                  {pending && <Spinner className="ml-auto size-3.5" />}
                </Label>
              )
            })}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

function EditUserDialog({ user, trigger }: { user: KcUser; trigger: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [form, setForm] = useState({ firstName: '', lastName: '', email: '' })
  const update = useUpdateKcUser()

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setForm({
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            email: user.email ?? '',
          })
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.users.edit')}</DialogTitle>
          <DialogDescription>{user.username}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-3">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ku-first">{t('account.firstName')}</Label>
            <Input
              id="ku-first"
              value={form.firstName}
              onChange={(e) => setForm((f) => ({ ...f, firstName: e.target.value }))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ku-last">{t('account.lastName')}</Label>
            <Input
              id="ku-last"
              value={form.lastName}
              onChange={(e) => setForm((f) => ({ ...f, lastName: e.target.value }))}
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ku-email">{t('account.email')}</Label>
            <Input
              id="ku-email"
              type="email"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={update.isPending || form.email.trim() === ''}
              onClick={() =>
                update.mutate({ user, patch: form }, { onSuccess: () => setOpen(false) })
              }
            >
              {update.isPending && <Spinner className="size-4" />}
              {t('common.save')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function UserRolesBadges({ userId }: { userId: string }) {
  const { data: roles } = useKcUserRoles(userId)
  const managed = (roles ?? []).filter((r) => MANAGED_ROLES.includes(r.name))
  if (managed.length === 0) return <span className="text-xs text-muted-foreground">—</span>
  return (
    <span className="flex flex-wrap justify-center gap-1">
      {managed.map((r) => (
        <Badge
          key={r.id}
          variant="outline"
          className={cn(
            'text-[11px]',
            r.name === 'ADMIN' ? 'border-transparent bg-foreground text-background' : 'border-transparent bg-muted text-muted-foreground',
          )}
        >
          {r.name}
        </Badge>
      ))}
    </span>
  )
}

export function AdminUsersPage() {
  const { t } = useTranslation()
  const session = useSession()
  const [searchTerm, setSearchTerm] = useState('')
  const [search, setSearch] = useState('')
  const [enabledFilter, setEnabledFilter] = useState<boolean | undefined>(undefined)
  const [page, setPage] = useState(0)

  const { data: users, isLoading, isPlaceholderData } = useKcUsers({
    search: search || undefined,
    enabled: enabledFilter,
    first: page * PAGE_SIZE,
    max: PAGE_SIZE,
  })
  const { data: total } = useKcUsersCount(search || undefined)
  const update = useUpdateKcUser()

  const totalPages = total !== undefined ? Math.max(Math.ceil(total / PAGE_SIZE), 1) : undefined

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-baseline gap-3">
        <h1 className="text-2xl font-bold">{t('admin.users.title')}</h1>
        {total !== undefined && (
          <span className="text-sm text-muted-foreground tabular">
            {t('admin.users.total', { count: total })}
          </span>
        )}
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(searchTerm.trim())
            setPage(0)
          }}
          className="flex flex-col gap-1.5"
          role="search"
        >
          <Label htmlFor="users-search" className="text-xs text-muted-foreground">
            {t('admin.users.search')}
          </Label>
          <div className="relative">
            <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="users-search"
              type="search"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={t('admin.users.searchPlaceholder')}
              className="w-72 pl-9"
            />
          </div>
        </form>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="users-enabled" className="text-xs text-muted-foreground">
            {t('admin.users.statusFilter')}
          </Label>
          <Select
            value={enabledFilter === undefined ? ALL : String(enabledFilter)}
            onValueChange={(v) => {
              setEnabledFilter(v === ALL ? undefined : v === 'true')
              setPage(0)
            }}
          >
            <SelectTrigger id="users-enabled" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL}>{t('common.all')}</SelectItem>
              <SelectItem value="true">{t('admin.users.active')}</SelectItem>
              <SelectItem value="false">{t('admin.users.disabled')}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !users || users.length === 0 ? (
        <EmptyState icon={UsersIcon} title={t('admin.users.empty')} />
      ) : (
        <div className={cn('overflow-x-auto rounded-lg border border-border', isPlaceholderData && 'opacity-60')}>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('account.username')}</TableHead>
                <TableHead>{t('account.email')}</TableHead>
                <TableHead>{t('admin.users.name')}</TableHead>
                <TableHead className="text-center">{t('admin.users.roles')}</TableHead>
                <TableHead className="text-center">{t('admin.users.created')}</TableHead>
                <TableHead className="text-center">{t('admin.users.active')}</TableHead>
                <TableHead className="text-right">{t('common.actions')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {users.map((user) => {
                const isSelf = session.user?.profile.sub === user.id
                return (
                  <TableRow key={user.id}>
                    <TableCell>
                      <span className="font-medium">{user.username}</span>
                      {isSelf && (
                        <span className="ml-2 rounded-md bg-info/10 px-1.5 py-0.5 text-[11px] font-medium text-info">
                          {t('admin.users.you')}
                        </span>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.email ?? '—'}
                    </TableCell>
                    <TableCell className="text-sm">
                      {[user.firstName, user.lastName].filter(Boolean).join(' ') || '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      <UserRolesBadges userId={user.id} />
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground tabular">
                      {user.createdTimestamp
                        ? formatDate(new Date(user.createdTimestamp).toISOString())
                        : '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      <Switch
                        checked={user.enabled}
                        disabled={isSelf || update.isPending}
                        aria-label={t('admin.users.active')}
                        onCheckedChange={(enabled) => update.mutate({ user, patch: { enabled } })}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <RolesDialog
                          user={user}
                          trigger={
                            <Button variant="ghost" size="sm" className="h-7 gap-1 text-xs">
                              <ShieldIcon className="size-3" />
                              {t('admin.users.roles')}
                            </Button>
                          }
                        />
                        <EditUserDialog
                          user={user}
                          trigger={
                            <Button variant="ghost" size="icon-sm" aria-label={t('common.edit')}>
                              <PencilIcon className="size-3.5" />
                            </Button>
                          }
                        />
                      </div>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {totalPages !== undefined && totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 py-2">
          <Button variant="outline" size="sm" disabled={page <= 0} onClick={() => setPage(page - 1)}>
            {t('common.previous')}
          </Button>
          <span className="text-sm text-muted-foreground tabular">
            {t('common.pageOf', { page: page + 1, total: totalPages })}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page + 1 >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            {t('common.next')}
          </Button>
        </div>
      )}
    </div>
  )
}
