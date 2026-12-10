import { Button } from '@/components/ui/button'
import { pageNumbers } from '@/lib/pages'

// Pagination moves between the pages of results and highlights the one on the screen. It stays at the
// bottom, where loading further results cannot push it away.
export function Pagination({ current, total, onSelect }: Readonly<{
  current: number
  total: number
  onSelect: (page: number) => void
}>) {
  if (total <= 1) return null
  return (
    <nav aria-label="Pages of results" className="sticky bottom-3 flex flex-wrap items-center justify-center gap-1.5 rounded-2xl border bg-card p-2 shadow-sm">
      <Button size="sm" variant="outline" disabled={current <= 1} onClick={() => onSelect(current - 1)}>
        Previous
      </Button>
      {pageNumbers(current, current, total).map((page, i, pages) =>
        page === null ? (
          <span key={`gap-before-${pages[i + 1]}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Button
            key={page}
            size="sm"
            variant={page === current ? 'default' : 'outline'}
            aria-label={`Page ${page}`}
            aria-current={page === current ? 'page' : undefined}
            onClick={() => onSelect(page)}
          >
            {page}
          </Button>
        ),
      )}
      <Button size="sm" variant="outline" disabled={current >= total} onClick={() => onSelect(current + 1)}>
        Next
      </Button>
    </nav>
  )
}
