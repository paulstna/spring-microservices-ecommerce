import { BoxesIcon, PlusIcon, SearchIcon, Trash2Icon } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useSearchParams } from 'react-router-dom'
import {
  useAddStock,
  useCreateInventory,
  useDeleteInventory,
  useInventoryOverview,
} from '@/api/inventory'
import { useAdminProducts } from '@/api/products'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { PaginationControls } from '@/components/shared/PaginationControls'
import { StatusBadge, availabilityOf } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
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
import { cn } from '@/lib/utils'

const LOW_STOCK_THRESHOLD = 5

function QuantityField({
  value,
  onChange,
}: {
  value: string
  onChange: (v: string) => void
}) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor="stock-quantity">{t('admin.inventory.quantity')}</Label>
      <Input
        id="stock-quantity"
        type="number"
        min={1}
        className="font-mono"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  )
}

/**
 * Creating inventory only makes sense for products that don't have a record
 * yet, so the picker offers exactly those, by name.
 */
function CreateInventoryDialog({ trigger }: { trigger: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [productId, setProductId] = useState('')
  const [quantity, setQuantity] = useState('1')
  const createInventory = useCreateInventory()

  // both lists are small in this catalog; 100 covers them comfortably
  const { data: products } = useAdminProducts({ page: 0, size: 100 })
  const { data: inventory } = useInventoryOverview({ page: 0, size: 100 })

  const withoutInventory = useMemo(() => {
    const tracked = new Set(inventory?.content.map((i) => i.productId))
    return (products?.content ?? []).filter((p) => !tracked.has(p.id))
  }, [products, inventory])

  const quantityValid = Number.isInteger(Number(quantity)) && Number(quantity) >= 1
  const valid = productId !== '' && quantityValid

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) {
          setProductId('')
          setQuantity('1')
        }
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.inventory.createInventory')}</DialogTitle>
          <DialogDescription>{t('admin.inventory.createInventoryBody')}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inv-product">{t('admin.inventory.product')}</Label>
            <Select value={productId || undefined} onValueChange={setProductId}>
              <SelectTrigger id="inv-product" className="w-full">
                <SelectValue placeholder={t('admin.inventory.selectProduct')} />
              </SelectTrigger>
              {/* pinned to the trigger width so long names can't overflow the dialog */}
              <SelectContent className="max-h-64 max-w-(--radix-select-trigger-width)">
                {withoutInventory.length === 0 ? (
                  <p className="px-3 py-2 text-sm text-muted-foreground">
                    {t('admin.inventory.allTracked')}
                  </p>
                ) : (
                  withoutInventory.map((p) => (
                    <SelectItem key={p.id} value={p.id} textValue={p.name}>
                      <span className="truncate">{p.name}</span>
                    </SelectItem>
                  ))
                )}
              </SelectContent>
            </Select>
          </div>
          <QuantityField value={quantity} onChange={setQuantity} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={!valid || createInventory.isPending}
              onClick={() =>
                createInventory.mutate(
                  { productId, quantity: Number(quantity) },
                  { onSuccess: () => setOpen(false) },
                )
              }
            >
              {createInventory.isPending && <Spinner className="size-4" />}
              {t('common.confirm')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AddStockDialog({ productId, trigger }: { productId: string; trigger: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [quantity, setQuantity] = useState('1')
  const addStock = useAddStock()
  const quantityValid = Number.isInteger(Number(quantity)) && Number(quantity) >= 1

  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        setOpen(o)
        if (o) setQuantity('1')
      }}
    >
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('admin.inventory.addStock')}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-4">
          <QuantityField value={quantity} onChange={setQuantity} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              disabled={!quantityValid || addStock.isPending}
              onClick={() =>
                addStock.mutate(
                  { productId, quantity: Number(quantity) },
                  { onSuccess: () => setOpen(false) },
                )
              }
            >
              {addStock.isPending && <Spinner className="size-4" />}
              {t('common.confirm')}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

export function AdminInventoryPage() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const lowStockOnly = searchParams.get('lowStock') === 'true'
  const [searchTerm, setSearchTerm] = useState('')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const { data, isLoading, isPlaceholderData } = useInventoryOverview({
    q: search || undefined,
    lowStock: lowStockOnly ? LOW_STOCK_THRESHOLD : undefined,
    page,
    size: 15,
  })
  const deleteInventory = useDeleteInventory()

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">{t('admin.inventory.title')}</h1>
        <CreateInventoryDialog
          trigger={
            <Button>
              <PlusIcon className="size-4" />
              {t('admin.inventory.createInventory')}
            </Button>
          }
        />
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setSearch(searchTerm.trim())
            setPage(0)
          }}
          role="search"
          className="relative"
        >
          <SearchIcon className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value)
              if (e.target.value === '') {
                setSearch('')
                setPage(0)
              }
            }}
            placeholder={t('admin.inventory.searchPlaceholder')}
            className="w-72 pl-9"
            aria-label={t('common.search')}
          />
        </form>
        <div className="flex items-center gap-2">
          <Switch
            id="low-stock"
            checked={lowStockOnly}
            onCheckedChange={(checked) => {
              setSearchParams(checked ? { lowStock: 'true' } : {})
              setPage(0)
            }}
          />
          <Label htmlFor="low-stock" className="text-sm">
            {t('admin.inventory.lowStockOnly', { threshold: LOW_STOCK_THRESHOLD })}
          </Label>
        </div>
      </div>

      {isLoading ? (
        <div className="flex flex-col gap-2">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      ) : !data || data.content.length === 0 ? (
        <EmptyState icon={BoxesIcon} title={t('admin.inventory.empty')} />
      ) : (
        <>
          <div className={cn('overflow-x-auto rounded-lg border border-border', isPlaceholderData && 'opacity-60')}>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('admin.inventory.product')}</TableHead>
                  <TableHead className="text-center">{t('admin.inventory.status')}</TableHead>
                  <TableHead className="text-right">{t('admin.inventory.totalStock')}</TableHead>
                  <TableHead className="text-right">{t('admin.inventory.reserved')}</TableHead>
                  <TableHead className="text-right">{t('admin.inventory.available')}</TableHead>
                  <TableHead className="text-right">{t('common.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.content.map((item) => (
                  <TableRow key={item.inventoryId}>
                    <TableCell>
                      <span className="font-medium">{item.productName ?? '—'}</span>
                      <br />
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {item.productId}
                      </span>
                    </TableCell>
                    <TableCell className="text-center">
                      <StatusBadge
                        kind="availability"
                        value={availabilityOf(item.availableStock, LOW_STOCK_THRESHOLD)}
                      />
                    </TableCell>
                    <TableCell className="text-right tabular">{item.totalStock}</TableCell>
                    <TableCell className="text-right text-muted-foreground tabular">
                      {item.reservedStock}
                    </TableCell>
                    <TableCell
                      className={cn(
                        'text-right font-semibold tabular',
                        item.availableStock <= 0 ? 'text-destructive' : item.availableStock <= LOW_STOCK_THRESHOLD && 'text-warn',
                      )}
                    >
                      {item.availableStock}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-1">
                        <AddStockDialog
                          productId={item.productId}
                          trigger={
                            <Button variant="outline" size="sm">
                              <PlusIcon className="size-3.5" />
                              {t('admin.inventory.addStock')}
                            </Button>
                          }
                        />
                        <ConfirmDialog
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              className="text-destructive"
                              aria-label={t('common.delete')}
                              disabled={deleteInventory.isPending}
                            >
                              <Trash2Icon className="size-3.5" />
                            </Button>
                          }
                          title={t('admin.inventory.deleteConfirmTitle')}
                          body={t('admin.inventory.deleteConfirmBody')}
                          destructive
                          onConfirm={() => deleteInventory.mutate(item.productId)}
                        />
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
