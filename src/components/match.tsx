import type { Vacancy } from '@/types'

const tone = (percent: number) => {
  if (percent >= 70) return 'bg-[#d9f2ea] text-[#0d5c46]'
  if (percent >= 40) return 'bg-[#fde8cf] text-[#7a4200]'
  return 'bg-secondary text-muted-foreground'
}

// Match is the percentage indicator of how well a vacancy suits the profile.
export function Match({ match }: Readonly<{ match: Vacancy['match'] }>) {
  if (!match) return null
  // The vacancy names no technologies to compare with the profile.
  if (match.percent === null) {
    return <span className="w-fit rounded-full bg-secondary px-3 py-1 text-xs font-semibold text-muted-foreground">Not enough data to compare</span>
  }
  return <span className={`w-fit rounded-full px-3 py-1 text-sm font-extrabold ${tone(match.percent)}`}>{match.percent}% match</span>
}

// MatchDetails explains the percentage with the technologies.
export function MatchDetails({ match }: Readonly<{ match: Vacancy['match'] }>) {
  if (!match || (!match.matched_skills.length && !match.missing_skills.length)) return null
  return (
    <p className="text-xs text-muted-foreground">
      {match.matched_skills.length > 0 && <>You have: {match.matched_skills.join(', ')}. </>}
      {match.missing_skills.length > 0 && <>Also required: {match.missing_skills.join(', ')}.</>}
    </p>
  )
}
