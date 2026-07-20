/**
 * Country dial codes for the split phone input. The backend stores a single
 * E.164-ish string (`\+?[1-9]\d{7,14}`), so the UI joins/splits around it.
 */
export interface PhoneCountry {
  iso: string
  /** Dial code without the plus sign */
  dial: string
  nameEs: string
  nameEn: string
}

export const PHONE_COUNTRIES: PhoneCountry[] = [
  { iso: 'AR', dial: '54', nameEs: 'Argentina', nameEn: 'Argentina' },
  { iso: 'BO', dial: '591', nameEs: 'Bolivia', nameEn: 'Bolivia' },
  { iso: 'BR', dial: '55', nameEs: 'Brasil', nameEn: 'Brazil' },
  { iso: 'CA', dial: '1', nameEs: 'Canadá', nameEn: 'Canada' },
  { iso: 'CL', dial: '56', nameEs: 'Chile', nameEn: 'Chile' },
  { iso: 'CN', dial: '86', nameEs: 'China', nameEn: 'China' },
  { iso: 'CO', dial: '57', nameEs: 'Colombia', nameEn: 'Colombia' },
  { iso: 'CR', dial: '506', nameEs: 'Costa Rica', nameEn: 'Costa Rica' },
  { iso: 'CU', dial: '53', nameEs: 'Cuba', nameEn: 'Cuba' },
  { iso: 'DE', dial: '49', nameEs: 'Alemania', nameEn: 'Germany' },
  { iso: 'EC', dial: '593', nameEs: 'Ecuador', nameEn: 'Ecuador' },
  { iso: 'ES', dial: '34', nameEs: 'España', nameEn: 'Spain' },
  { iso: 'FR', dial: '33', nameEs: 'Francia', nameEn: 'France' },
  { iso: 'GB', dial: '44', nameEs: 'Reino Unido', nameEn: 'United Kingdom' },
  { iso: 'GT', dial: '502', nameEs: 'Guatemala', nameEn: 'Guatemala' },
  { iso: 'HN', dial: '504', nameEs: 'Honduras', nameEn: 'Honduras' },
  { iso: 'IN', dial: '91', nameEs: 'India', nameEn: 'India' },
  { iso: 'IT', dial: '39', nameEs: 'Italia', nameEn: 'Italy' },
  { iso: 'JP', dial: '81', nameEs: 'Japón', nameEn: 'Japan' },
  { iso: 'MX', dial: '52', nameEs: 'México', nameEn: 'Mexico' },
  { iso: 'NI', dial: '505', nameEs: 'Nicaragua', nameEn: 'Nicaragua' },
  { iso: 'PA', dial: '507', nameEs: 'Panamá', nameEn: 'Panama' },
  { iso: 'PE', dial: '51', nameEs: 'Perú', nameEn: 'Peru' },
  { iso: 'PT', dial: '351', nameEs: 'Portugal', nameEn: 'Portugal' },
  { iso: 'PY', dial: '595', nameEs: 'Paraguay', nameEn: 'Paraguay' },
  { iso: 'SV', dial: '503', nameEs: 'El Salvador', nameEn: 'El Salvador' },
  { iso: 'US', dial: '1', nameEs: 'Estados Unidos', nameEn: 'United States' },
  { iso: 'UY', dial: '598', nameEs: 'Uruguay', nameEn: 'Uruguay' },
  { iso: 'VE', dial: '58', nameEs: 'Venezuela', nameEn: 'Venezuela' },
]

export function countryByIso(iso: string): PhoneCountry | undefined {
  return PHONE_COUNTRIES.find((c) => c.iso === iso)
}

/** Joins a selection + national number into the backend's single-string format. */
export function joinPhone(iso: string, national: string): string {
  const dial = countryByIso(iso)?.dial ?? ''
  return `+${dial}${national.replace(/\D/g, '')}`
}

/**
 * Splits a stored phone into { iso, national } by longest-dial-code match.
 * Returns the default country with the raw digits when nothing matches.
 */
export function splitPhone(phone: string | null | undefined, defaultIso: string) {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (!digits) return { iso: defaultIso, national: '' }
  const match = [...PHONE_COUNTRIES]
    .sort((a, b) => b.dial.length - a.dial.length)
    .find((c) => digits.startsWith(c.dial))
  if (!match) return { iso: defaultIso, national: digits }
  // several countries share +1; prefer the default country when it also matches
  const preferred = countryByIso(defaultIso)
  const iso = preferred && preferred.dial === match.dial ? preferred.iso : match.iso
  return { iso, national: digits.slice(match.dial.length) }
}
