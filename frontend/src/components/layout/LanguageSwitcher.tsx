import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export function LanguageSwitcher({ className, inverted }: { className?: string; inverted?: boolean }) {
  const { t, i18n } = useTranslation()
  const current = i18n.language?.startsWith('es') ? 'es' : 'en'
  return (
    <div
      className={cn('flex items-center rounded-lg p-0.5 text-xs font-semibold', inverted ? 'bg-white/10' : 'bg-muted', className)}
      role="group"
      aria-label={t('common.language')}
    >
      {(['es', 'en'] as const).map((lng) => (
        <button
          key={lng}
          type="button"
          lang={lng}
          onClick={() => void i18n.changeLanguage(lng)}
          aria-pressed={current === lng}
          aria-label={lng === 'es' ? 'Español' : 'English'}
          className={cn(
            'h-7 cursor-pointer rounded-md px-2 uppercase transition-colors focus-visible:outline-2 focus-visible:outline-ring',
            current === lng
              ? inverted
                ? 'bg-white text-sidebar'
                : 'bg-card text-foreground shadow-sm shadow-black/10'
              : inverted
                ? 'text-white/70 hover:text-white'
                : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {lng}
        </button>
      ))}
    </div>
  )
}
