import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Bars } from '@/components/Bars'
import { QueryState } from '@/components/common'

describe('QueryState', () => {
  it('shows the loading state', () => {
    render(<QueryState loading error={null} />)

    expect(screen.getByText('Loading…')).toBeInTheDocument()
  })

  it('shows the error message', () => {
    render(<QueryState loading={false} error={new Error('Service unavailable')} />)

    expect(screen.getByText('Service unavailable')).toBeInTheDocument()
  })

  it('shows nothing when the data is ready', () => {
    const { container } = render(<QueryState loading={false} error={null} />)

    expect(container).toBeEmptyDOMElement()
  })
})

describe('Bars', () => {
  it('prints the value next to each bar', () => {
    render(<Bars unit="USD" rows={[{ label: 'Go', value: 3500 }, { label: 'PHP', value: 0 }]} />)

    expect(screen.getByText('3,500 USD')).toBeInTheDocument()
    expect(screen.getByText('no data')).toBeInTheDocument()
  })
})
