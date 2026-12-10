// Bars is a single-series horizontal bar chart: one hue, the value printed next to each bar.
export function Bars({ rows, unit }: Readonly<{ rows: { label: string; value: number; note?: string }[]; unit: string }>) {
  const max = Math.max(1, ...rows.map((r) => r.value))
  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[7rem_1fr_auto] items-center gap-2 text-sm" title={r.note}>
          <span className="truncate">{r.label}</span>
          <span className="h-3">
            <span className="block h-3 rounded-r bg-primary" style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="tabular-nums text-muted-foreground">
            {r.value ? `${r.value.toLocaleString('en-US')} ${unit}` : 'no data'}
          </span>
        </li>
      ))}
    </ul>
  )
}
