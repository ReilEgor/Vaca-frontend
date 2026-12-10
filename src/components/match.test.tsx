import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Match, MatchDetails } from '@/components/match'

const match = (percent: number | null, matched: string[] = [], missing: string[] = []) => ({
  percent,
  matched_skills: matched,
  missing_skills: missing,
})

describe('Match', () => {
  it('shows the percentage', () => {
    render(<Match match={match(85)} />)

    expect(screen.getByText('85% match')).toBeInTheDocument()
  })

  it('says that there is not enough data without technologies', () => {
    render(<Match match={match(null)} />)

    expect(screen.getByText('Not enough data to compare')).toBeInTheDocument()
  })

  it('shows nothing without a profile', () => {
    const { container } = render(<Match match={undefined} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('MatchDetails', () => {
  it('lists the matched and the missing technologies', () => {
    const { container } = render(<MatchDetails match={match(50, ['Go'], ['Kafka', 'Redis'])} />)

    expect(container).toHaveTextContent('You have: Go. Also required: Kafka, Redis.')
  })

  it('shows nothing when there is nothing to compare', () => {
    const { container } = render(<MatchDetails match={match(null)} />)

    expect(container).toBeEmptyDOMElement()
  })
})
