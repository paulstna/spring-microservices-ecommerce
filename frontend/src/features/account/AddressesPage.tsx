import { MapPinIcon, PencilIcon, PlusIcon, StarIcon, Trash2Icon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAddresses, useDeleteAddress, useSetDefaultAddress } from '@/api/addresses'
import { ConfirmDialog } from '@/components/shared/ConfirmDialog'
import { EmptyState } from '@/components/shared/EmptyState'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { AddressFormDialog } from './AddressFormDialog'

export function AddressesPage() {
  const { t } = useTranslation()
  const { data: addresses, isLoading } = useAddresses()
  const setDefault = useSetDefaultAddress()
  const deleteAddress = useDeleteAddress()

  if (isLoading) return <FullPageSpinner />

  const addButton = (
    <AddressFormDialog
      trigger={
        <Button>
          <PlusIcon className="size-4" />
          {t('account.addAddress')}
        </Button>
      }
    />
  )

  if (!addresses || addresses.length === 0) {
    return (
      <EmptyState
        icon={MapPinIcon}
        title={t('account.noAddresses')}
        body={t('account.noAddressesBody')}
        action={addButton}
      />
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">{t('account.addresses')}</h2>
        {addButton}
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {addresses.map((address) => (
          <div
            key={address.id}
            className={`flex flex-col gap-2 rounded-xl border bg-card p-5 ${address.isDefault ? 'border-foreground/40 ring-1 ring-foreground/20' : 'border-border'}`}
          >
            <div className="flex items-center justify-between">
              <span className="text-[0.9375rem] font-semibold">{address.alias}</span>
              {address.isDefault && (
                <Badge variant="secondary">
                  {t('account.default')}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              {address.street}
              <br />
              {address.city}, {address.state} {address.postalCode}
              <br />
              <span>{address.countryCode}</span>
            </p>
            {address.instructions && (
              <p className="text-xs text-muted-foreground">{address.instructions}</p>
            )}
            <div className="mt-auto flex flex-wrap items-center gap-1 border-t border-border pt-3">
              <AddressFormDialog
                address={address}
                trigger={
                  <Button variant="ghost" size="sm" className="gap-1.5">
                    <PencilIcon />
                    {t('common.edit')}
                  </Button>
                }
              />
              {!address.isDefault && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => setDefault.mutate(address.id)}
                  disabled={setDefault.isPending}
                >
                  <StarIcon />
                  {t('account.setDefault')}
                </Button>
              )}
              <ConfirmDialog
                trigger={
                  <Button variant="ghost" size="sm" className="gap-1.5 text-destructive hover:text-destructive">
                    <Trash2Icon />
                    {t('common.delete')}
                  </Button>
                }
                title={t('account.deleteAddressConfirmTitle')}
                destructive
                onConfirm={() => deleteAddress.mutate(address.id)}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
