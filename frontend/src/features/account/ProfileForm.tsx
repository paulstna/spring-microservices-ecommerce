import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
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
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
} from '@/components/ui/select'
import { Spinner } from '@/components/ui/spinner'
import i18n from '@/i18n'
import { countryByIso, joinPhone, PHONE_COUNTRIES, splitPhone } from '@/lib/phone'
import type { UserProfileRequest } from '@/types/profile'

const schema = z
  .object({
    email: z.string().min(1, { message: i18n.t('validation.required') }).email({ message: i18n.t('validation.email') }),
    username: z.string().max(100, { message: i18n.t('validation.max', { count: 100 }) }).optional(),
    firstName: z.string().max(100, { message: i18n.t('validation.max', { count: 100 }) }).optional(),
    lastName: z.string().max(100, { message: i18n.t('validation.max', { count: 100 }) }).optional(),
    phoneCountry: z.string().min(1, { message: i18n.t('validation.required') }),
    phoneNational: z
      .string()
      .regex(/^\d{6,12}$/, { message: i18n.t('validation.phone') }),
    // the user service persists birth_date as NOT NULL, so it is required here
    birthdate: z
      .string()
      .min(1, { message: i18n.t('validation.required') })
      .refine((v) => new Date(v) < new Date(), { message: i18n.t('validation.pastDate') }),
  })
  .superRefine((data, ctx) => {
    // the backend stores dial code + number as one E.164-ish string of <= 15 digits
    const dial = countryByIso(data.phoneCountry)?.dial ?? ''
    if (dial.length + data.phoneNational.length > 15) {
      ctx.addIssue({ code: 'custom', path: ['phoneNational'], message: i18n.t('validation.phone') })
    }
  })

type ProfileFormValues = z.infer<typeof schema>

export interface ProfileFormDefaults {
  email: string
  username: string
  firstName: string
  lastName: string
  /** stored single-string phone; the form splits it into country + number */
  phoneNumber: string
  birthdate: string
}

interface ProfileFormProps {
  defaults: ProfileFormDefaults
  submitLabel: string
  pending: boolean
  onSubmit: (body: UserProfileRequest) => void
}

function defaultIso(): string {
  return i18n.language?.startsWith('es') ? 'ES' : 'US'
}

/** Real flag images: emoji flags render as plain letters on Windows. */
function CountryFlag({ iso }: { iso: string }) {
  return (
    <img
      src={`https://flagcdn.com/24x18/${iso.toLowerCase()}.png`}
      width={20}
      height={15}
      alt=""
      loading="lazy"
      className="shrink-0 rounded-[2px]"
      onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')}
    />
  )
}

export function ProfileForm({ defaults, submitLabel, pending, onSubmit }: ProfileFormProps) {
  const { t, i18n: i18nHook } = useTranslation()
  const phone = splitPhone(defaults.phoneNumber, defaultIso())
  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      email: defaults.email,
      username: defaults.username,
      firstName: defaults.firstName,
      lastName: defaults.lastName,
      phoneCountry: phone.iso,
      phoneNational: phone.national,
      birthdate: defaults.birthdate,
    },
  })
  const isEs = i18nHook.language?.startsWith('es')

  const submit = (values: ProfileFormValues) => {
    onSubmit({
      email: values.email,
      username: values.username || undefined,
      firstName: values.firstName || undefined,
      lastName: values.lastName || undefined,
      phoneNumber: joinPhone(values.phoneCountry, values.phoneNational),
      birthdate: values.birthdate,
    })
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(submit)} className="flex max-w-md flex-col gap-4">
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('account.email')}</FormLabel>
              <FormControl>
                <Input type="email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="username"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('account.username')}</FormLabel>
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
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('account.firstName')}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={form.control}
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel>{t('account.lastName')}</FormLabel>
                <FormControl>
                  <Input {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>{t('account.phoneNumber')}</Label>
          <div className="flex items-start gap-2">
            <FormField
              control={form.control}
              name="phoneCountry"
              render={({ field }) => {
                const selected = countryByIso(field.value)
                return (
                  <FormItem className="shrink-0">
                    <Select value={field.value} onValueChange={field.onChange}>
                      <FormControl>
                        <SelectTrigger aria-label={t('account.phoneCountry')} className="w-27">
                          {/* compact display so the trigger never overlaps the number input */}
                          <span className="flex items-center gap-1.5 overflow-hidden">
                            {selected && <CountryFlag iso={selected.iso} />}
                            <span className="font-mono text-xs">+{selected?.dial}</span>
                          </span>
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="max-h-72 w-64">
                        {PHONE_COUNTRIES.map((c) => (
                          <SelectItem
                            key={c.iso}
                            value={c.iso}
                            textValue={`${isEs ? c.nameEs : c.nameEn} +${c.dial}`}
                          >
                            <span className="flex items-center gap-2 overflow-hidden">
                              <CountryFlag iso={c.iso} />
                              <span className="truncate">{isEs ? c.nameEs : c.nameEn}</span>
                              <span className="ml-auto font-mono text-xs text-muted-foreground">
                                +{c.dial}
                              </span>
                            </span>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )
              }}
            />
            <FormField
              control={form.control}
              name="phoneNational"
              render={({ field }) => (
                <FormItem className="flex-1">
                  <FormControl>
                    <Input
                      type="tel"
                      inputMode="numeric"
                      placeholder="600111222"
                      className="font-mono"
                      {...field}
                      onChange={(e) => field.onChange(e.target.value.replace(/\D/g, ''))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
          <FormDescription>{t('account.phoneHint')}</FormDescription>
        </div>
        <FormField
          control={form.control}
          name="birthdate"
          render={({ field }) => (
            <FormItem>
              <FormLabel>{t('account.birthdate')}</FormLabel>
              <FormControl>
                <Input type="date" className="w-fit font-mono" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <div>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner className="size-4" />}
            {submitLabel}
          </Button>
        </div>
      </form>
    </Form>
  )
}
