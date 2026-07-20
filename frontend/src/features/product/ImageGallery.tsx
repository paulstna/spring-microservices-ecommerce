import { ImageOffIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

export function ImageGallery({ images, alt }: { images: string[]; alt: string }) {
  const [selected, setSelected] = useState(0)
  useEffect(() => setSelected(0), [images])
  const current = images[selected]

  return (
    <div className="flex flex-col gap-3">
      <div className="chamfer relative aspect-square overflow-hidden rounded-lg border border-border bg-muted">
        {current ? (
          <img src={current} alt={alt} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center">
            <ImageOffIcon className="size-12 text-muted-foreground/50" />
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {images.map((src, i) => (
            <button
              key={src + i}
              type="button"
              onClick={() => setSelected(i)}
              aria-label={`${alt} ${i + 1}`}
              aria-current={i === selected}
              className={cn(
                'chamfer-sm size-16 cursor-pointer overflow-hidden border bg-muted transition-colors',
                i === selected ? 'border-primary' : 'border-border hover:border-primary/50',
              )}
            >
              <img src={src} alt="" className="size-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
