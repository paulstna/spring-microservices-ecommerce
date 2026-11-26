import { MoonIcon, SunIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { setTheme, useTheme } from '@/lib/theme'
import { cn } from '@/lib/utils'

/** One click flips light/dark; the choice is remembered, otherwise the OS setting wins. */
export function ThemeToggle({ className, inverted, withLabel }: { className?: string; inverted?: boolean; withLabel?: boolean }) {
  const { t } = useTranslation()
  const theme = useTheme()
  const dark = theme === 'dark'
  const label = dark ? t('common.themeToLight') : t('common.themeToDark')
  const Icon = dark ? SunIcon : MoonIcon
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? 'light' : 'dark')}
      aria-label={withLabel ? undefined : label}
      title={withLabel ? undefined : label}
      aria-pressed={dark}
      className={cn(
        'flex h-10 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-ring',
        withLabel ? 'px-3 text-sm font-medium' : 'w-10',
        inverted ? 'text-white/80 hover:bg-white/10 hover:text-white' : 'hover:bg-muted',
        className,
      )}
    >
      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
      {withLabel && label}
    </button>
  )
}
