// pageNumbers lists the buttons of a pagination bar: the first and the last page, the ones around the
// shown range and null where pages are skipped. A gap of a single page shows that page instead.
export function pageNumbers(from: number, to: number, total: number): (number | null)[] {
  const wanted = [1, total]
  for (let p = from - 1; p <= to + 1; p++) wanted.push(p)
  const pages = [...new Set(wanted)].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)

  return pages.flatMap((p, i) => {
    const gap = i > 0 ? p - pages[i - 1] : 1
    if (gap === 1) return [p]
    return gap === 2 ? [p - 1, p] : [null, p]
  })
}
