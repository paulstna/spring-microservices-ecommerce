import { PackageIcon, PencilIcon, PlusIcon, PowerIcon, PowerOffIcon, SearchIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router-dom'
import { useActivateProduct, useAdminProducts, useDeactivateProduct } from '@/api/products'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { formatCurrency } from '@/lib/format'
import { categoryLabel } from '@/lib/labels'
import { cn } from '@/lib/utils'

const ALL = 'ALL'

export function AdminProductsPage() {
  const { t } = useTranslation()
  const [q, setQ] = useState('')
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<boolean | undefined>(undefined)
  const [page, setPage] = useState(0)
  const { data, isLoading, isPlaceholderData } = useAdminProducts({
    q: search || undefined,
    active,
    page,
    size: 15,
    sort: 'createdAt,desc',
  })
  const activate = useActivateProduct()
  const deactivate = useDeactivateProduct()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.products.title')}</h1>
        <Button asChild>
          <Link to="/admin/products/new">
            <PlusIcon className="size-4" />
            {t('admin.products.new')}
          </Link>
        </Button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(q.trim())
            setPage(0)
          }}
          className="relative"
          role="search"
        >
          <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t('common.search')}
            className="w-64 pl-9"
          />
        </form>
        <Select
          value={active === undefined ? ALL : String(active)}
          onValueChange={(v) => {
            setActive(v === ALL ? undefined : v === 'true')
            setPage(0)
          }}
        >
          <SelectTrigger className="w-40">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={ALL}>{t('common.all')}</SelectItem>
            <SelectItem value="true">{t('admin.products.onlyActive')}</SelectItem>
            <SelectItem value="false">{t('admin.products.onlyInactive')}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !data || data.content.length === 0 ? (
        <EmptyState icon={PackageIcon} title={t('catalog.noResults')} />
      ) : (
        <>
          <div className={cn('overflow-x-auto rounded-lg border border-border', isPlaceholderData && 'opacity-60')}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.products.name')}</TableHead>
                  <TableHead>{t('admin.products.category')}</TableHead>
                  <TableHead>{t('admin.products.sku')}</TableHead>
                  <TableHead className="text-right">{t('admin.products.price')}</TableHead>
                  <TableHead className="text-center">{t('admin.products.rating')}</TableHead>
                  <TableHead className="text-center">{t('admin.products.active')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.content.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell className="max-w-64">
                      <span className="line-clamp-1 font-medium">{product.name}</span>
                      {product.featured && (
                        <Badge variant="secondary" className="mt-1 text-[11px]">
                          {t('product.featuredBadge')}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {categoryLabel(t, product.category)}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-muted-foreground">
                      {product.sku ?? '—'}
                    </TableCell>
                    <TableCell className="text-right font-medium tabular">
                      {formatCurrency(product.price)}
                    </TableCell>
                    <TableCell className="text-center text-sm text-muted-foreground tabular">
                      {product.averageRating != null && (product.reviewCount ?? 0) > 0
                        ? `${product.averageRating.toFixed(1)} (${product.reviewCount})`
                        : '—'}
                    </TableCell>
                    <TableCell className="text-center">
                      <Badge
                        variant="outline"
                        className={
                          product.active
                            ? 'border-transparent bg-ok/10 text-ok'
                            : 'border-transparent bg-muted text-muted-foreground'
                        }
                      >
                        {product.active ? t('admin.products.active') : t('admin.products.inactive')}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <Button asChild variant="ghost" size="icon-sm" aria-label={t('common.edit')}>
                          <Link to={`/admin/products/${product.id}/edit`}>
                            <PencilIcon className="size-3.5" />
                          </Link>
                        </Button>
                        {product.active ? (
                          <ConfirmDialog
                            trigger={
                              <Button
                                variant="ghost"
                                size="icon-sm"
                                className="text-destructive"
                                aria-label={t('admin.products.deactivate')}
                              >
                                <PowerOffIcon className="size-3.5" />
                              </Button>
                            }
                            title={t('admin.products.deactivateConfirmTitle')}
                            body={t('admin.products.deactivateConfirmBody')}
                            destructive
                            confirmLabel={t('admin.products.deactivate')}
                            onConfirm={() => deactivate.mutate(product.id)}
                          />
                        ) : (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="text-ok"
                            aria-label={t('admin.products.activate')}
                            onClick={() => activate.mutate(product.id)}
                          >
                            <PowerIcon className="size-3.5" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <PaginationControls page={data} onPageChange={setPage} />
        </>
      )}
    </div>
  )
}
