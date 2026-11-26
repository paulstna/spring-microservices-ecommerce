import { ImageOffIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '@/lib/utils'

export function ImageGallery({ images, alt }: { images: string[]; alt: string }) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState(0)
  useEffect(() => setSelected(0), [images])
  const current = images[selected]

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto md:flex-col" role="tablist" aria-label={t('product.gallery')}>
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              role="tab"
              onClick={() => setSelected(i)}
              aria-label={t('product.imageN', { n: i + 1, total: images.length })}
              aria-selected={i === selected}
              className={cn(
                'size-16 shrink-0 cursor-pointer overflow-hidden rounded-lg border-2 bg-muted transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                i === selected ? 'border-foreground' : 'border-transparent hover:border-foreground/30',
              )}
            >
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative aspect-square flex-1 overflow-hidden rounded-xl border border-border bg-muted">
        {current ? (
          <img src={current} alt={alt} className="size-full object-cover" />
        ) : (
          <div className="flex size-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <ImageOffIcon className="size-10" />
            <span className="text-sm">{t('product.noImage')}</span>
          </div>
        )}
      </div>
    </div>
  )
}
