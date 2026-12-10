import type { ReactNode, TextareaHTMLAttributes } from 'react'
import { Button } from '@/components/ui/button'
import { Muted } from '@/components/common'

export function Textarea(props: Readonly<TextareaHTMLAttributes<HTMLTextAreaElement>>) {
  return <textarea {...props} className="min-h-24 w-full rounded-[10px] border border-input bg-card px-3 py-2 text-sm" />
}

export function Field({ label, children }: Readonly<{ label: string; children: ReactNode }>) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="font-medium">{label}</span>
      {children}
    </label>
  )
}

export function Table({ head, rows, empty }: Readonly<{ head: string[]; rows: ReactNode[][]; empty: string }>) {
  if (rows.length === 0) return <Muted>{empty}</Muted>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="text-muted-foreground">
            {head.map((h) => (
              <th key={h} className="py-2 pr-4">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} className="border-t align-top">
              {row.map((cell, j) => (
                <td key={head[j]} className="py-2 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Pager({ offset, size, total, onChange }: Readonly<{ offset: number; size: number; total: number; onChange: (offset: number) => void }>) {
  if (total <= size) return null
  return (
    <div className="flex items-center gap-2 text-sm">
      <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => onChange(Math.max(0, offset - size))}>
        Previous
      </Button>
      <span>
        {offset + 1}–{Math.min(offset + size, total)} of {total}
      </span>
      <Button size="sm" variant="outline" disabled={offset + size >= total} onClick={() => onChange(offset + size)}>
        Next
      </Button>
    </div>
  )
}
