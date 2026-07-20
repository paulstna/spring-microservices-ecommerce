import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowLeftIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { useEffect } from 'react'
import { useFieldArray, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { z } from 'zod'
import { useCreateProduct, useProduct, useUpdateProduct } from '@/api/products'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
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
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import i18n from '@/i18n'
import type { Product, ProductRequest } from '@/types/product'

const PRICE_RE = /^\d+(\.\d{1,2})?$/

const priceField = z
  .string()
  .min(1, { message: i18n.t('validation.required') })
  .refine((v) => PRICE_RE.test(v) && Number(v) >= 0.01, {
    message: i18n.t('validation.positivePrice'),
  })

const schema = z
  .object({
    name: z
      .string()
      .min(2, { message: i18n.t('validation.min', { count: 2 }) })
      .max(100, { message: i18n.t('validation.max', { count: 100 }) }),
    description: z
      .string()
      .min(1, { message: i18n.t('validation.required') })
      .max(4000, { message: i18n.t('validation.max', { count: 4000 }) }),
    price: priceField,
    compareAtPrice: z.string().optional(),
    category: z
      .string()
      .min(1, { message: i18n.t('validation.required') })
      .max(100, { message: i18n.t('validation.max', { count: 100 }) }),
    brand: z.string().max(100, { message: i18n.t('validation.max', { count: 100 }) }).optional(),
    sku: z.string().max(64, { message: i18n.t('validation.max', { count: 64 }) }).optional(),
    slug: z
      .string()
      .max(150, { message: i18n.t('validation.max', { count: 150 }) })
      .regex(/^$|^[a-z0-9]+(-[a-z0-9]+)*$/, { message: i18n.t('validation.slugFormat') })
      .optional(),
    featured: z.boolean(),
    specs: z
      .array(
        z.object({
          key: z.string().min(1, { message: i18n.t('validation.required') }).max(50),
          value: z.string().min(1, { message: i18n.t('validation.required') }).max(255),
        }),
      )
      .max(30),
    images: z
      .array(
        z.object({
          url: z.string().url({ message: i18n.t('validation.urlFormat') }).max(500),
        }),
      )
      .max(10),
  })
  .superRefine((data, ctx) => {
    if (data.compareAtPrice) {
      const compareAt = Number(data.compareAtPrice)
      if (!PRICE_RE.test(data.compareAtPrice) || compareAt < 0.01) {
        ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: i18n.t('validation.positivePrice') })
      } else if (compareAt <= Number(data.price)) {
        ctx.addIssue({ code: 'custom', path: ['compareAtPrice'], message: i18n.t('validation.compareAtGreater') })
      }
    }
  })

type FormValues = z.infer<typeof schema>

function slugify(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 150)
}

function toDefaults(product?: Product): FormValues {
  return {
    name: product?.name ?? '',
    description: product?.description ?? '',
    price: product?.price != null ? String(product.price) : '',
    compareAtPrice: product?.compareAtPrice != null ? String(product.compareAtPrice) : '',
    category: product?.category ?? '',
    brand: product?.brand ?? '',
    sku: product?.sku ?? '',
    slug: product?.slug ?? '',
    featured: product?.featured ?? false,
    specs: product?.specs ? Object.entries(product.specs).map(([key, value]) => ({ key, value })) : [],
    images: (product?.images ?? []).map((url) => ({ url })),
  }
}

export function ProductFormPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { id } = useParams<{ id: string }>()
  const editing = !!id
  const { data: product, isLoading } = useProduct(id)
  const create = useCreateProduct()
  const update = useUpdateProduct(id ?? '')
  const pending = create.isPending || update.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toDefaults(),
  })
  const specs = useFieldArray({ control: form.control, name: 'specs' })
  const images = useFieldArray({ control: form.control, name: 'images' })

  useEffect(() => {
    if (product) form.reset(toDefaults(product))
  }, [product, form])

  if (editing && isLoading) return <FullPageSpinner />

  const onSubmit = (values: FormValues) => {
    const body: ProductRequest = {
      name: values.name,
      description: values.description,
      price: Number(values.price),
      compareAtPrice: values.compareAtPrice ? Number(values.compareAtPrice) : undefined,
      category: values.category,
      brand: values.brand || undefined,
      sku: values.sku || undefined,
      slug: values.slug || undefined,
      featured: values.featured,
      specs: values.specs.length
        ? Object.fromEntries(values.specs.map(({ key, value }) => [key, value]))
        : undefined,
      images: values.images.length ? values.images.map((im) => im.url) : undefined,
    }
    const done = { onSuccess: () => navigate('/admin/products') }
    if (editing) {
      update.mutate(body, done)
    } else {
      create.mutate(body, done)
    }
  }

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4">
      <div className="flex items-center gap-2">
        <Button asChild variant="ghost" size="icon-sm" aria-label={t('common.back')}>
          <Link to="/admin/products">
            <ArrowLeftIcon className="size-4" />
          </Link>
        </Button>
        <h1 className="text-xl font-semibold">
          {editing ? t('admin.products.edit') : t('admin.products.new')}
        </h1>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
          <FormField
            control={form.control}
            name="name"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('admin.products.name')}</FormLabel>
                <FormControl>
                  <Input
                    {...field}
                    onChange={(e) => {
                      field.onChange(e)
                      if (!editing && !form.getFieldState('slug').isDirty) {
                        form.setValue('slug', slugify(e.target.value))
                      }
                    }}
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
                <FormLabel>{t('admin.products.description')}</FormLabel>
                <FormControl>
                  <Textarea rows={5} {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <div className="grid grid-cols-2 gap-3">
            <FormField
              control={form.control}
              name="price"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.products.price')}</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" min="0.01" className="font-mono" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="compareAtPrice"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.products.compareAtPrice')}</FormLabel>
                  <FormControl>
                    <Input type="number" step="0.01" min="0.01" className="font-mono" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="category"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.products.category')}</FormLabel>
                  <FormControl>
                    <Input placeholder="computacion" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="brand"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.products.brand')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="sku"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.products.sku')}</FormLabel>
                  <FormControl>
                    <Input className="font-mono" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="slug"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('admin.products.slug')}</FormLabel>
                  <FormControl>
                    <Input className="font-mono" {...field} />
                  </FormControl>
                  <FormDescription>{t('admin.products.slugHint')}</FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormField
            control={form.control}
            name="featured"
            render={({ field }) => (
              <FormItem className="flex flex-row items-center gap-2">
                <FormControl>
                  <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                </FormControl>
                <FormLabel className="!mt-0">{t('admin.products.featured')}</FormLabel>
              </FormItem>
            )}
          />

          <Separator />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{t('admin.products.specs')}</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={specs.fields.length >= 30}
                onClick={() => specs.append({ key: '', value: '' })}
              >
                <PlusIcon className="size-3.5" />
                {t('admin.products.addSpec')}
              </Button>
            </div>
            {specs.fields.map((fieldItem, index) => (
              <div key={fieldItem.id} className="flex items-start gap-2">
                <FormField
                  control={form.control}
                  name={`specs.${index}.key`}
                  render={({ field }) => (
                    <FormItem className="flex-1">
                      <FormControl>
                        <Input placeholder={t('admin.products.specKey')} className="font-mono text-sm" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name={`specs.${index}.value`}
                  render={({ field }) => (
                    <FormItem className="flex-2">
                      <FormControl>
                        <Input placeholder={t('admin.products.specValue')} className="text-sm" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  className="mt-0.5 text-destructive"
                  aria-label={t('common.delete')}
                  onClick={() => specs.remove(index)}
                >
                  <Trash2Icon className="size-3.5" />
                </Button>
              </div>
            ))}
          </div>

          <Separator />

          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">{t('admin.products.images')}</h2>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={images.fields.length >= 10}
                onClick={() => images.append({ url: '' })}
              >
                <PlusIcon className="size-3.5" />
                {t('admin.products.addImage')}
              </Button>
            </div>
            {images.fields.map((fieldItem, index) => {
              const url = form.watch(`images.${index}.url`)
              return (
                <div key={fieldItem.id} className="flex items-start gap-2">
                  {url && (
                    <img
                      src={url}
                      alt=""
                      className="chamfer-sm size-10 shrink-0 object-cover"
                      onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')}
                    />
                  )}
                  <FormField
                    control={form.control}
                    name={`images.${index}.url`}
                    render={({ field }) => (
                      <FormItem className="flex-1">
                        <FormControl>
                          <Input placeholder="https://…" className="font-mono text-sm" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    className="mt-0.5 text-destructive"
                    aria-label={t('common.delete')}
                    onClick={() => images.remove(index)}
                  >
                    <Trash2Icon className="size-3.5" />
                  </Button>
                </div>
              )
            })}
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => navigate('/admin/products')}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" disabled={pending}>
              {pending && <Spinner className="size-4" />}
              {t('common.save')}
            </Button>
          </div>
        </form>
      </Form>
    </div>
  )
}
