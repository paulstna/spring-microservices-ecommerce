import { useTranslation } from 'react-i18next'

/** Spec-sheet treatment: mono keys, hairline rows — data presented like a datasheet. */
export function SpecsTable({ specs }: { specs: Record<string, string> }) {
  const { t } = useTranslation()
  const entries = Object.entries(specs)
  if (entries.length === 0) return null
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold">{t('product.specs')}</h2>
      <dl className="overflow-hidden rounded-lg border border-border">
        {entries.map(([key, value], i) => (
          <div
            key={key}
            className={`grid grid-cols-[minmax(8rem,1fr)_2fr] gap-4 px-4 py-2.5 text-sm ${i % 2 === 0 ? 'bg-card' : 'bg-background'}`}
          >
            <dt className="font-mono text-xs tracking-wide text-muted-foreground uppercase">
              {key}
            </dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
