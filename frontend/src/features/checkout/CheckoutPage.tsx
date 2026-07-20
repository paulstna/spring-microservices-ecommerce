import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, CreditCardIcon, LandmarkIcon, WalletIcon } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useAddresses, useCreateAddress } from '@/api/addresses'
import { useCart } from '@/api/cart'
import { useProfile } from '@/api/profile'
import { usePlaceOrder } from '@/api/orders'
import { EmptyState } from '@/components/shared/EmptyState'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Separator } from '@/components/ui/separator'
import { Spinner } from '@/components/ui/spinner'
import { errorMessageFor } from '@/lib/query-client'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import { ShoppingCartIcon } from 'lucide-react'
import type { Address } from '@/types/address'

const STEPS = ['stepAddress', 'stepPayment', 'stepReview'] as const

/** Sentinel for "type a new address" — never a real address id. */
const NEW_ADDRESS = 'new'

const PAYMENT_METHODS = [
  { value: 'CARD', labelKey: 'checkout.methodCard', icon: CreditCardIcon },
  { value: 'PAYPAL', labelKey: 'checkout.methodPaypal', icon: WalletIcon },
  { value: 'TRANSFER', labelKey: 'checkout.methodTransfer', icon: LandmarkIcon },
] as const

interface ShippingData {
  recipientName: string
  street: string
  city: string
  state: string
  postalCode: string
  country: string
}

function Stepper({ current }: { current: number }) {
  const { t } = useTranslation()
  return (
    <ol className="flex items-center gap-2">
      {STEPS.map((key, i) => (
        <li key={key} className="flex items-center gap-2">
          <span
            className={cn(
              'flex size-6 items-center justify-center rounded-full font-mono text-xs',
              i < current
                ? 'bg-ok/20 text-ok'
                : i === current
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground',
            )}
            aria-current={i === current ? 'step' : undefined}
          >
            {i < current ? <CheckIcon className="size-3.5" /> : i + 1}
          </span>
          <span
            className={cn(
              'text-sm',
              i === current ? 'font-medium' : 'text-muted-foreground',
            )}
          >
            {t(`checkout.${key}`)}
          </span>
          {i < STEPS.length - 1 && <span className="w-6 scanline" aria-hidden />}
        </li>
      ))}
    </ol>
  )
}

export function CheckoutPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: cart, isLoading: cartLoading } = useCart()
  const { data: addresses } = useAddresses()
  const { data: profile } = useProfile()
  const placeOrder = usePlaceOrder()
  const createAddress = useCreateAddress()

  const [step, setStep] = useState(0)
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [shipping, setShipping] = useState<ShippingData>({
    recipientName: '',
    street: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  })
  const [paymentMethod, setPaymentMethod] = useState<string>('CARD')
  const [submitError, setSubmitError] = useState<string | null>(null)

  // Preselect the default saved address once, on load. `null` means "not yet
  // initialized"; after that the user's choice (including NEW_ADDRESS) sticks.
  useEffect(() => {
    if (selectedAddressId === null && addresses) {
      const def = addresses.find((a) => a.isDefault) ?? addresses[0]
      setSelectedAddressId(def ? def.id : NEW_ADDRESS)
    }
  }, [addresses, selectedAddressId])

  useEffect(() => {
    if (!shipping.recipientName && profile) {
      const name = [profile.firstName, profile.lastName].filter(Boolean).join(' ')
      if (name) setShipping((s) => ({ ...s, recipientName: name }))
    }
  }, [profile, shipping.recipientName])

  const selectedAddress: Address | undefined = useMemo(
    () => addresses?.find((a) => a.id === selectedAddressId),
    [addresses, selectedAddressId],
  )

  const effectiveShipping: ShippingData = selectedAddress
    ? {
        recipientName: shipping.recipientName,
        street: selectedAddress.street,
        city: selectedAddress.city,
        state: selectedAddress.state,
        postalCode: selectedAddress.postalCode,
        country: selectedAddress.countryCode,
      }
    : shipping

  const addressValid =
    effectiveShipping.recipientName.trim() !== '' &&
    effectiveShipping.street.trim() !== '' &&
    effectiveShipping.city.trim() !== '' &&
    effectiveShipping.state.trim() !== '' &&
    effectiveShipping.postalCode.trim() !== '' &&
    effectiveShipping.country.trim().length === 2

  if (cartLoading) return <FullPageSpinner />
  if (!cart || cart.items.length === 0) {
    return (
      <EmptyState
        icon={ShoppingCartIcon}
        title={t('cart.empty')}
        body={t('cart.emptyBody')}
        action={
          <Button asChild>
            <Link to="/products">{t('cart.emptyCta')}</Link>
          </Button>
        }
      />
    )
  }

  const submit = () => {
    setSubmitError(null)
    placeOrder.mutate(
      {
        currency: 'USD',
        recipientName: effectiveShipping.recipientName.trim(),
        street: effectiveShipping.street.trim(),
        city: effectiveShipping.city.trim(),
        state: effectiveShipping.state.trim() || undefined,
        postalCode: effectiveShipping.postalCode.trim(),
        country: effectiveShipping.country.trim(),
        paymentMethod,
        items: cart.items.map((it) => ({
          productId: it.productId,
          productName: it.productName,
          quantity: it.quantity,
          unitPrice: it.unitPrice,
        })),
      },
      {
        onSuccess: (order) => {
          // first successful purchase with a typed-in address: keep it for next time
          if (order.status === 'CONFIRMED' && !selectedAddress && (addresses?.length ?? 0) === 0) {
            createAddress.mutate({
              alias: t('checkout.autoAddressAlias'),
              street: shipping.street.trim(),
              city: shipping.city.trim(),
              state: shipping.state.trim(),
              postalCode: shipping.postalCode.trim(),
              countryCode: shipping.country.trim().toUpperCase(),
              isDefault: true,
            })
          }
          navigate(`/checkout/result/${order.orderId}`, { replace: true })
        },
        onError: (error) => setSubmitError(errorMessageFor(error)),
      },
    )
  }

  const manualField = (
    key: keyof ShippingData,
    label: string,
    extra?: { placeholder?: string; className?: string; maxLength?: number },
  ) => (
    <div className="flex flex-col gap-1.5">
      <Label htmlFor={`ship-${key}`}>{label}</Label>
      <Input
        id={`ship-${key}`}
        value={shipping[key]}
        placeholder={extra?.placeholder}
        className={extra?.className}
        maxLength={extra?.maxLength}
        onChange={(e) => setShipping((s) => ({ ...s, [key]: e.target.value }))}
      />
    </div>
  )

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <h1 className="text-xl font-semibold">{t('checkout.title')}</h1>
      <Stepper current={step} />

      {step === 0 && (
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="ship-recipient">{t('checkout.recipientName')}</Label>
            <Input
              id="ship-recipient"
              value={shipping.recipientName}
              onChange={(e) => setShipping((s) => ({ ...s, recipientName: e.target.value }))}
            />
          </div>

          {addresses && addresses.length > 0 ? (
            <fieldset className="flex flex-col gap-2">
              <legend className="mb-1 text-sm font-medium">{t('checkout.savedAddresses')}</legend>
              <RadioGroup
                value={selectedAddressId ?? NEW_ADDRESS}
                onValueChange={setSelectedAddressId}
                className="gap-2"
              >
                {addresses.map((address) => (
                  <Label
                    key={address.id}
                    className={cn(
                      'flex cursor-pointer items-start gap-3 rounded-md border p-3 font-normal transition-colors',
                      selectedAddressId === address.id
                        ? 'border-primary bg-primary/5'
                        : 'border-border hover:border-primary/40',
                    )}
                  >
                    <RadioGroupItem value={address.id} className="mt-0.5" />
                    <span className="flex flex-col gap-0.5 text-sm">
                      <span className="flex items-center gap-2 font-medium">
                        {address.alias}
                        {address.isDefault && (
                          <span className="rounded-sm border border-info/40 bg-info/10 px-1.5 py-0.5 font-mono text-[10px] text-info uppercase">
                            {t('account.default')}
                          </span>
                        )}
                      </span>
                      <span className="text-muted-foreground">
                        {address.street}, {address.city} {address.postalCode}, {address.countryCode}
                      </span>
                    </span>
                  </Label>
                ))}
                <Label
                  className={cn(
                    'flex cursor-pointer items-center gap-3 rounded-md border p-3 font-normal transition-colors',
                    selectedAddressId === NEW_ADDRESS
                      ? 'border-primary bg-primary/5'
                      : 'border-border hover:border-primary/40',
                  )}
                >
                  <RadioGroupItem value={NEW_ADDRESS} />
                  <span className="text-sm">{t('checkout.newAddress')}</span>
                </Label>
              </RadioGroup>
            </fieldset>
          ) : (
            <p className="text-sm text-muted-foreground">{t('checkout.noSavedAddresses')}</p>
          )}

          {!selectedAddress && (
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">{manualField('street', t('account.street'))}</div>
              {manualField('city', t('account.city'))}
              {manualField('state', t('account.state'))}
              {manualField('postalCode', t('account.postalCode'))}
              {manualField('country', t('account.countryCode'), {
                placeholder: 'ES',
                className: 'font-mono uppercase',
                maxLength: 2,
              })}
            </div>
          )}

          <div className="flex justify-end">
            <Button disabled={!addressValid} onClick={() => setStep(1)}>
              {t('common.next')}
              <ArrowRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {step === 1 && (
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="gap-2">
            {PAYMENT_METHODS.map(({ value, labelKey, icon: Icon }) => (
              <Label
                key={value}
                className={cn(
                  'flex cursor-pointer items-center gap-3 rounded-md border p-3 font-normal transition-colors',
                  paymentMethod === value
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:border-primary/40',
                )}
              >
                <RadioGroupItem value={value} />
                <Icon className="size-4 text-muted-foreground" />
                <span className="text-sm">{t(labelKey)}</span>
              </Label>
            ))}
          </RadioGroup>
          <p className="rounded-md border border-info/30 bg-info/10 px-3 py-2 text-xs text-info">
            {t('checkout.demoNotice')}
          </p>
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(0)}>
              <ArrowLeftIcon className="size-4" />
              {t('common.back')}
            </Button>
            <Button onClick={() => setStep(2)}>
              {t('common.next')}
              <ArrowRightIcon className="size-4" />
            </Button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">{t('checkout.orderSummary')}</h2>
          <div className="divide-y divide-border">
            {cart.items.map((it) => (
              <div key={it.productId} className="flex items-center justify-between py-2 text-sm">
                <span>
                  {it.productName}{' '}
                  <span className="font-mono text-xs text-muted-foreground">×{it.quantity}</span>
                </span>
                <span className="font-mono">{formatCurrency(it.subtotal)}</span>
              </div>
            ))}
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">{t('cart.total')}</span>
            <span className="font-mono text-xl font-bold text-deal">
              {formatCurrency(cart.totalAmount)}
            </span>
          </div>
          <div className="rounded-md bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
            <p>
              {t('checkout.shippingTo')}: {effectiveShipping.recipientName} · {effectiveShipping.street},{' '}
              {effectiveShipping.city} {effectiveShipping.postalCode}, {effectiveShipping.country}
            </p>
            <p className="mt-1">
              {t('checkout.paymentMethod')}:{' '}
              {t(PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.labelKey ?? '')}
            </p>
          </div>
          {submitError && (
            <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {submitError}
            </p>
          )}
          <div className="flex justify-between">
            <Button variant="ghost" onClick={() => setStep(1)} disabled={placeOrder.isPending}>
              <ArrowLeftIcon className="size-4" />
              {t('common.back')}
            </Button>
            <Button
              size="lg"
              className="chamfer-sm rounded-none px-8"
              onClick={submit}
              disabled={placeOrder.isPending}
            >
              {placeOrder.isPending && <Spinner className="size-4" />}
              {t('checkout.placeOrder')}
            </Button>
          </div>
        </div>
      )}

      <Dialog open={placeOrder.isPending}>
        <DialogContent showCloseButton={false} className="flex flex-col items-center gap-3 py-10 text-center">
          <DialogTitle className="text-base">{t('checkout.processing')}</DialogTitle>
          <Spinner className="size-8 text-primary" />
          <p className="max-w-xs text-sm text-muted-foreground">{t('checkout.processingBody')}</p>
        </DialogContent>
      </Dialog>
    </div>
  )
}
