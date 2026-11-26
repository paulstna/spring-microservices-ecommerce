import { useTranslation } from 'react-i18next'

export function SpecsTable({ specs }: { specs: Record<string, string> }) {
  const { t } = useTranslation()
  const entries = Object.entries(specs)
  if (entries.length === 0) return null
  return (
    <table className="w-full overflow-hidden rounded-xl border border-border bg-card text-sm">
      <caption className="sr-only">{t('product.specs')}</caption>
      <tbody>
        {entries.map(([key, value]) => (
          <tr key={key} className="border-b border-border last:border-b-0 even:bg-muted/50">
            <th scope="row" className="w-2/5 px-4 py-3 text-left align-top font-medium text-muted-foreground">
              {key}
            </th>
            <td className="px-4 py-3 text-foreground">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
