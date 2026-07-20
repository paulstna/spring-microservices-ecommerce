import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { z } from 'zod'
import { useCreateReview, useUpdateReview } from '@/api/reviews'
import { RatingStars } from '@/components/shared/RatingStars'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form'
import { Input } from '@/components/ui/input'
import { Spinner } from '@/components/ui/spinner'
import { Textarea } from '@/components/ui/textarea'
import i18n from '@/i18n'
import type { Review } from '@/types/review'

const schema = z.object({
  rating: z.number().min(1, { message: i18n.t('validation.minRating') }).max(5),
  title: z.string().max(120, { message: i18n.t('validation.max', { count: 120 }) }).optional(),
  comment: z
    .string()
    .min(1, { message: i18n.t('validation.required') })
    .max(4000, { message: i18n.t('validation.max', { count: 4000 }) }),
})

type FormValues = z.infer<typeof schema>

interface ReviewFormDialogProps {
  productId: string
  /** Present when editing */
  review?: Review
  trigger: ReactNode
}

export function ReviewFormDialog({ productId, review, trigger }: ReviewFormDialogProps) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const create = useCreateReview(productId)
  const update = useUpdateReview(productId)
  const pending = create.isPending || update.isPending

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      rating: review?.rating ?? 0,
      title: review?.title ?? '',
      comment: review?.comment ?? '',
    },
  })

  useEffect(() => {
    if (open) {
      form.reset({
        rating: review?.rating ?? 0,
        title: review?.title ?? '',
        comment: review?.comment ?? '',
      })
    }
  }, [open, review, form])

  const onSubmit = (values: FormValues) => {
    const body = {
      rating: values.rating,
      title: values.title || undefined,
      comment: values.comment,
    }
    const done = { onSuccess: () => setOpen(false) }
    if (review) {
      update.mutate({ reviewId: review.id, body }, done)
    } else {
      create.mutate(body, done)
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{trigger}</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{review ? t('reviews.edit') : t('reviews.write')}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
            <FormField
              control={form.control}
              name="rating"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reviews.rating')}</FormLabel>
                  <FormControl>
                    <div>
                      <RatingStars rating={field.value} onChange={field.onChange} size={24} />
                    </div>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {t('reviews.titleField')}{' '}
                    <span className="text-muted-foreground">({t('common.optional')})</span>
                  </FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="comment"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{t('reviews.comment')}</FormLabel>
                  <FormControl>
                    <Textarea rows={5} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
                {t('common.cancel')}
              </Button>
              <Button type="submit" disabled={pending}>
                {pending && <Spinner className="size-4" />}
                {t('common.save')}
              </Button>
            </div>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  )
}
