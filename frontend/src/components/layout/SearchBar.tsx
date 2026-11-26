import { SearchIcon, XIcon } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { cn } from '@/lib/utils'

/**
 * Store-wide search. Submits to the catalog with the term in the URL (so it is
 * shareable and the back button restores it). "/" focuses it from anywhere.
 */
export function SearchBar({
  className,
  id = 'site-search',
  compact,
}: {
  className?: string
  id?: string
  /** Short placeholder for narrow screens */
  compact?: boolean
}) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const urlTerm = location.pathname === '/products' ? (searchParams.get('q') ?? '') : ''
  const [term, setTerm] = useState(urlTerm)
  const inputRef = useRef<HTMLInputElement>(null)

  // keep the box in sync when the URL changes (back button, cleared filters)
  useEffect(() => setTerm(urlTerm), [urlTerm])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement
      const typing = target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)
      if (e.key === '/' && !typing && id === 'site-search') {
        e.preventDefault()
        inputRef.current?.focus()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [id])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const q = term.trim()
    const next = new URLSearchParams(location.pathname === '/products' ? searchParams : undefined)
    next.delete('page')
    if (q) next.set('q', q)
    else next.delete('q')
    const qs = next.toString()
    navigate(qs ? `/products?${qs}` : '/products')
    inputRef.current?.blur()
  }

  return (
    <form onSubmit={submit} className={cn('relative', className)} role="search">
      <label htmlFor={id} className="sr-only">
        {t('common.search')}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="search"
        value={term}
        onChange={(e) => setTerm(e.target.value)}
        placeholder={compact ? t('nav.searchPlaceholderShort') : t('nav.searchPlaceholder')}
        autoComplete="off"
        enterKeyHint="search"
        className="h-11 w-full rounded-lg border border-input bg-card pr-24 pl-4 text-[0.9375rem] outline-none placeholder:text-muted-foreground focus-visible:border-foreground focus-visible:ring-3 focus-visible:ring-ring/20 [&::-webkit-search-cancel-button]:hidden"
      />
      {term && (
        <button
          type="button"
          onClick={() => {
            setTerm('')
            inputRef.current?.focus()
          }}
          className="absolute top-1/2 right-13 flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
          aria-label={t('common.clearSearch')}
        >
          <XIcon className="size-4" />
        </button>
      )}
      <button
        type="submit"
        className="absolute top-1 right-1 flex h-9 w-11 cursor-pointer items-center justify-center rounded-md bg-primary text-primary-foreground transition-colors hover:bg-primary/88 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        aria-label={t('common.search')}
      >
        <SearchIcon className="size-[18px]" />
      </button>
    </form>
  )
}
