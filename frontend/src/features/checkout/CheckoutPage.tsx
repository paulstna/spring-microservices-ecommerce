import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CreditCardIcon,
  InfoIcon,
  LandmarkIcon,
  LockIcon,
  ShoppingCartIcon,
  WalletIcon,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router-dom'
import { useAddresses, useCreateAddress } from '@/api/addresses'
import { useCart } from '@/api/cart'
import { useProfile } from '@/api/profile'
import { usePlaceOrder } from '@/api/orders'
import { ChargeLine, type ChargeStep } from '@/components/shared/ChargeLine'
import { EmptyState } from '@/components/shared/EmptyState'
import { FullPageSpinner } from '@/components/shared/FullPageSpinner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Spinner } from '@/components/ui/spinner'
import { errorMessageFor } from '@/lib/query-client'
import { formatCurrency } from '@/lib/format'
import { cn } from '@/lib/utils'
import type { Address } from '@/types/address'
import type { Cart } from '@/types/cart'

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

type FieldErrors = Partial<Record<keyof ShippingData, string>>

function OptionCard({
  value,
  selected,
  children,
}: {
  value: string
  selected: boolean
  children: ReactNode
}) {
  return (
    <Label
      className={cn(
        'flex cursor-pointer items-start gap-3 rounded-xl border p-4 font-normal transition-colors',
        selected ? 'border-foreground bg-muted/60 ring-1 ring-foreground' : 'border-border hover:border-foreground/40',
      )}
    >
      <RadioGroupItem value={value} className="mt-0.5" />
      {children}
    </Label>
  )
}

function OrderSummary({ cart }: { cart: Cart }) {
  const { t } = useTranslation()
  const units = cart.items.reduce((s, it) => s + it.quantity, 0)
  return (
    <aside
      className="flex flex-col gap-4 rounded-xl border border-border bg-card p-5 lg:sticky lg:top-36"
      aria-labelledby="checkout-summary"
    >
      <div className="flex items-baseline justify-between">
        <h2 id="checkout-summary" className="text-lg font-semibold">
          {t('checkout.orderSummary')}
        </h2>
        <Link to="/cart" className="text-sm font-medium underline-offset-4 hover:underline">
          {t('checkout.editCart')}
        </Link>
      </div>
      <ul className="flex flex-col gap-3 text-sm">
        {cart.items.map((it) => (
          <li key={it.productId} className="flex justify-between gap-4">
            <span className="min-w-0">
              <span className="line-clamp-2">{it.productName}</span>
              <span className="text-xs text-muted-foreground tabular">
                {it.quantity} × {formatCurrency(it.unitPrice)}
              </span>
            </span>
            <span className="shrink-0 font-medium tabular">{formatCurrency(it.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between border-t border-border pt-3">
        <span className="font-semibold">
          {t('cart.total')}{' '}
          <span className="text-sm font-normal text-muted-foreground">({t('cart.units', { count: units })})</span>
        </span>
        <span className="text-2xl font-bold tracking-tight tabular">{formatCurrency(cart.totalAmount)}</span>
      </div>
    </aside>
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
  const headingRef = useRef<HTMLHeadingElement>(null)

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
  const [attempted, setAttempted] = useState(false)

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

  // move focus to the step heading so keyboard and screen-reader users follow the flow
  const firstRender = useRef(true)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false
      return
    }
    window.scrollTo({ top: 0, behavior: 'smooth' })
    headingRef.current?.focus({ preventScroll: true })
  }, [step])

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

  const errors: FieldErrors = {}
  const required = t('validation.required')
  if (!effectiveShipping.recipientName.trim()) errors.recipientName = required
  if (!selectedAddress) {
    if (!shipping.street.trim()) errors.street = required
    if (!shipping.city.trim()) errors.city = required
    if (!shipping.state.trim()) errors.state = required
    if (!shipping.postalCode.trim()) errors.postalCode = required
    if (shipping.country.trim().length !== 2) errors.country = t('validation.countryCode')
  }
  const addressValid = Object.keys(errors).length === 0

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

  const goToPayment = () => {
    setAttempted(true)
    if (addressValid) {
      setStep(1)
      return
    }
    // take the shopper straight to the first field that needs fixing
    const first = (['recipientName', 'street', 'city', 'state', 'postalCode', 'country'] as const).find((k) => errors[k])
    if (first) document.getElementById(first === 'recipientName' ? 'ship-recipient' : `ship-${first}`)?.focus()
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
    extra?: { placeholder?: string; className?: string; maxLength?: number; autoComplete?: string; hint?: string },
  ) => {
    const error = attempted ? errors[key] : undefined
    return (
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`ship-${key}`}>{label}</Label>
        <Input
          id={`ship-${key}`}
          value={shipping[key]}
          placeholder={extra?.placeholder}
          className={extra?.className}
          maxLength={extra?.maxLength}
          autoComplete={extra?.autoComplete}
          aria-invalid={!!error || undefined}
          aria-describedby={error ? `ship-${key}-error` : extra?.hint ? `ship-${key}-hint` : undefined}
          onChange={(e) => setShipping((s) => ({ ...s, [key]: e.target.value }))}
        />
        {error ? (
          <p id={`ship-${key}-error`} className="text-xs text-destructive">
            {error}
          </p>
        ) : (
          extra?.hint && (
            <p id={`ship-${key}-hint`} className="text-xs text-muted-foreground">
              {extra.hint}
            </p>
          )
        )}
      </div>
    )
  }

  const chargeSteps: ChargeStep[] = STEPS.map((key, i) => ({
    key,
    label: t(`checkout.${key}`),
    state: i < step ? 'done' : i === step ? 'current' : 'todo',
  }))

  const methodLabel = t(PAYMENT_METHODS.find((m) => m.value === paymentMethod)?.labelKey ?? '')
  const recipientError = attempted ? errors.recipientName : undefined

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-5">
        <h1 className="text-2xl font-bold">{t('checkout.title')}</h1>
        <ChargeLine steps={chargeSteps} label={t('checkout.progress')} alwaysHorizontal className="max-w-xl" />
      </div>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_380px]">
        <section className="flex flex-col gap-5 rounded-xl border border-border bg-card p-5 sm:p-6" aria-labelledby="step-heading">
          <h2
            id="step-heading"
            ref={headingRef}
            tabIndex={-1}
            className="text-lg font-semibold outline-none"
          >
            {t('checkout.stepCounter', { n: step + 1, total: STEPS.length })} · {t(`checkout.${STEPS[step]}Title`)}
          </h2>

          {step === 0 && (
            <form
              className="flex flex-col gap-5"
              noValidate
              onSubmit={(e) => {
                e.preventDefault()
                goToPayment()
              }}
            >
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="ship-recipient">{t('checkout.recipientName')}</Label>
                <Input
                  id="ship-recipient"
                  autoComplete="name"
                  value={shipping.recipientName}
                  aria-invalid={!!recipientError || undefined}
                  aria-describedby={recipientError ? 'ship-recipient-error' : undefined}
                  onChange={(e) => setShipping((s) => ({ ...s, recipientName: e.target.value }))}
                />
                {recipientError && (
                  <p id="ship-recipient-error" className="text-xs text-destructive">
                    {recipientError}
                  </p>
                )}
              </div>

              {addresses && addresses.length > 0 ? (
                <fieldset className="flex flex-col gap-2">
                  <legend className="mb-2 text-sm font-medium">{t('checkout.savedAddresses')}</legend>
                  <RadioGroup value={selectedAddressId ?? NEW_ADDRESS} onValueChange={setSelectedAddressId} className="gap-2">
                    {addresses.map((address) => (
                      <OptionCard key={address.id} value={address.id} selected={selectedAddressId === address.id}>
                        <span className="flex flex-col gap-0.5 text-sm">
                          <span className="flex items-center gap-2 font-semibold">
                            {address.alias}
                            {address.isDefault && (
                              <span className="rounded-md bg-muted px-1.5 py-0.5 text-[11px] font-medium text-muted-foreground">
                                {t('account.default')}
                              </span>
                            )}
                          </span>
                          <span className="text-muted-foreground">
                            {address.street}, {address.city} {address.postalCode}, {address.countryCode}
                          </span>
                        </span>
                      </OptionCard>
                    ))}
                    <OptionCard value={NEW_ADDRESS} selected={selectedAddressId === NEW_ADDRESS}>
                      <span className="text-sm font-medium">{t('checkout.newAddress')}</span>
                    </OptionCard>
                  </RadioGroup>
                </fieldset>
              ) : (
                <p className="flex items-start gap-2 rounded-lg bg-muted px-3 py-2.5 text-sm text-muted-foreground">
                  <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                  {t('checkout.noSavedAddresses')}
                </p>
              )}

              {!selectedAddress && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    {manualField('street', t('account.street'), { autoComplete: 'street-address' })}
                  </div>
                  {manualField('city', t('account.city'), { autoComplete: 'address-level2' })}
                  {manualField('state', t('account.state'), { autoComplete: 'address-level1' })}
                  {manualField('postalCode', t('account.postalCode'), { autoComplete: 'postal-code' })}
                  {manualField('country', t('account.countryCode'), {
                    placeholder: 'ES',
                    className: 'font-mono uppercase',
                    maxLength: 2,
                    autoComplete: 'country',
                    hint: t('checkout.countryHint'),
                  })}
                </div>
              )}

              {attempted && !addressValid && (
                <p role="alert" className="text-sm text-destructive">
                  {t('checkout.fixErrors')}
                </p>
              )}

              <div className="flex justify-end border-t border-border pt-5">
                <Button type="submit" size="lg">
                  {t('checkout.continueToPayment')}
                  <ArrowRightIcon />
                </Button>
              </div>
            </form>
          )}

          {step === 1 && (
            <div className="flex flex-col gap-5">
              <RadioGroup value={paymentMethod} onValueChange={setPaymentMethod} className="gap-2" aria-label={t('checkout.paymentMethod')}>
                {PAYMENT_METHODS.map(({ value, labelKey, icon: Icon }) => (
                  <OptionCard key={value} value={value} selected={paymentMethod === value}>
                    <span className="flex items-center gap-3 text-sm font-medium">
                      <Icon className="size-5 text-muted-foreground" aria-hidden />
                      {t(labelKey)}
                    </span>
                  </OptionCard>
                ))}
              </RadioGroup>
              <p className="flex items-start gap-2 rounded-lg bg-info/8 px-3 py-2.5 text-sm text-info">
                <InfoIcon className="mt-0.5 size-4 shrink-0" aria-hidden />
                {t('checkout.demoNotice')}
              </p>
              <div className="flex flex-wrap justify-between gap-3 border-t border-border pt-5">
                <Button variant="ghost" size="lg" onClick={() => setStep(0)}>
                  <ArrowLeftIcon />
                  {t('checkout.stepAddress')}
                </Button>
                <Button size="lg" onClick={() => setStep(2)}>
                  {t('checkout.continueToReview')}
                  <ArrowRightIcon />
                </Button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="flex flex-col gap-5">
              <dl className="grid gap-3 sm:grid-cols-2">
                <div className="flex flex-col gap-1 rounded-xl border border-border p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="font-semibold">{t('checkout.shippingTo')}</dt>
                    <button type="button" onClick={() => setStep(0)} className="cursor-pointer text-sm font-medium underline hover:no-underline">
                      {t('common.change')}
                    </button>
                  </div>
                  <dd className="text-muted-foreground">
                    <span className="block text-foreground">{effectiveShipping.recipientName}</span>
                    {effectiveShipping.street}
                    <br />
                    {effectiveShipping.city} {effectiveShipping.postalCode}, {effectiveShipping.country.toUpperCase()}
                  </dd>
                </div>
                <div className="flex flex-col gap-1 rounded-xl border border-border p-4 text-sm">
                  <div className="flex items-center justify-between">
                    <dt className="font-semibold">{t('checkout.paymentMethod')}</dt>
                    <button type="button" onClick={() => setStep(1)} className="cursor-pointer text-sm font-medium underline hover:no-underline">
                      {t('common.change')}
                    </button>
                  </div>
                  <dd className="text-muted-foreground">{methodLabel}</dd>
                </div>
              </dl>

              <p className="text-sm text-muted-foreground">{t('checkout.whatHappens')}</p>

              {submitError && (
                <div role="alert" className="rounded-lg border border-destructive/30 bg-destructive/8 px-4 py-3 text-sm text-destructive">
                  <p className="font-semibold">{t('checkout.submitErrorTitle')}</p>
                  <p>{submitError}</p>
                </div>
              )}

              <div className="flex flex-col-reverse justify-between gap-3 border-t border-border pt-5 sm:flex-row">
                <Button variant="ghost" size="lg" onClick={() => setStep(1)} disabled={placeOrder.isPending}>
                  <ArrowLeftIcon />
                  {t('checkout.stepPayment')}
                </Button>
                <Button size="lg" onClick={submit} disabled={placeOrder.isPending} className="sm:min-w-64">
                  {placeOrder.isPending ? <Spinner /> : <LockIcon />}
                  {t('checkout.placeOrderTotal', { total: formatCurrency(cart.totalAmount) })}
                </Button>
              </div>
            </div>
          )}
        </section>

        <OrderSummary cart={cart} />
      </div>

      <Dialog open={placeOrder.isPending}>
        <DialogContent showCloseButton={false} className="flex flex-col items-center gap-4 py-10 text-center sm:max-w-md">
          <Spinner className="size-8" />
          <DialogTitle className="text-lg">{t('checkout.processing')}</DialogTitle>
          <DialogDescription className="max-w-xs">{t('checkout.processingBody')}</DialogDescription>
          <p className="text-xs text-muted-foreground">{t('checkout.dontClose')}</p>
        </DialogContent>
      </Dialog>
    </div>
  )
}
