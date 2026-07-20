import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export function LanguageSwitcher() {
  const { i18n } = useTranslation()
  const current = i18n.language?.startsWith('es') ? 'es' : 'en'
  return (
    <div className="flex items-center font-mono text-xs" role="group" aria-label="Language">
      {(['es', 'en'] as const).map((lng) => (
        <button
          key={lng}
          type="button"
          onClick={() => void i18n.changeLanguage(lng)}
          aria-pressed={current === lng}
          className={cn(
            'cursor-pointer px-1.5 py-1 uppercase transition-colors',
            current === lng ? 'text-info' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {lng}
        </button>
      ))}
    </div>
  )
}
