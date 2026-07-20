import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useCreateAddress, useUpdateAddress } from '@/api/addresses'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import i18n from '@/i18n'
import type { Address } from '@/types/address'

const schema = z.object({
  alias: z
    .string()
    .min(1, { message: i18n.t('validation.required') })
    .max(40, { message: i18n.t('validation.max', { count: 40 }) }),
  street: z
    .string()
    .min(1, { message: i18n.t('validation.required') })
    .max(200, { message: i18n.t('validation.max', { count: 200 }) }),
  city: z.string().min(1, { message: i18n.t('validation.required') }),
  state: z.string().min(1, { message: i18n.t('validation.required') }),
  postalCode: z.string().min(1, { message: i18n.t('validation.required') }),
  countryCode: z
    .string()
    .length(2, { message: i18n.t('validation.countryCode') })
    .transform((v) => v.toUpperCase()),
  instructions: z.string().max(500, { message: i18n.t('validation.max', { count: 500 }) }).optional(),
  isDefault: z.boolean(),
})

type FormValues = z.infer<typeof schema>

function toDefaults(address?: Address): FormValues {
  return {
    alias: address?.alias ?? '',
    street: address?.street ?? '',
    city: address?.city ?? '',
    state: address?.state ?? '',
    postalCode: address?.postalCode ?? '',
    countryCode: address?.countryCode ?? '',
    instructions: address?.instructions ?? '',
    isDefault: address?.isDefault ?? false,
  }
}

interface AddressFormDialogProps {
  trigger: ReactNode
  address?: Address
}

export function AddressFormDialog({ trigger, address }: AddressFormDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const create = useCreateAddress()
  const update = useUpdateAddress()
  const pending = create.isPending || update.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: toDefaults(address),
  })

  useEffect(() => {
    if (open) form.reset(toDefaults(address))
  }, [open, address, form])

  const onSubmit = (values: FormValues) => {
    const body = { ...values, instructions: values.instructions || undefined }
    const done = { onSuccess: () => setOpen(false) }
    if (address) {
      update.mutate({ addressId: address.id, body }, done)
    } else {
      create.mutate(body, done)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{address ? t('account.editAddress') : t('account.addAddress')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="alias"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('account.alias')}</FormLabel>
                  <FormControl>
                    <Input placeholder={t('account.aliasPlaceholder')} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="street"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('account.street')}</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="grid grid-cols-2 gap-3">
              <FormField
                control={form.control}
                name="city"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('account.city')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="state"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('account.state')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="postalCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('account.postalCode')}</FormLabel>
                    <FormControl>
                      <Input {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="countryCode"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>{t('account.countryCode')}</FormLabel>
                    <FormControl>
                      <Input maxLength={2} placeholder="ES" className="font-mono uppercase" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>
            <FormField
              control={form.control}
              name="instructions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('account.instructions')}{' '}
                    <span className="text-muted-foreground">({t('common.optional')})</span>
                  </FormLabel>
                  <FormControl>
                    <Textarea rows={2} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="isDefault"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center gap-2">
                  <FormControl>
                    <Checkbox checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                  <FormLabel className="!mt-0">{t('account.setDefault')}</FormLabel>
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner className="size-4" />}
                {t('common.save')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
