import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { api, ApiError, query } from '@/lib/api'
import { accessToken } from '@/lib/auth'

vi.mock('@/lib/auth', () => ({ accessToken: vi.fn() }))

const fetchMock = vi.fn<typeof fetch>()
const answer = (body: string, status = 200) => fetchMock.mockResolvedValueOnce(new Response(body, { status }))
const sentHeaders = () => fetchMock.mock.calls[0][1]?.headers as Record<string, string>

beforeEach(() => vi.stubGlobal('fetch', fetchMock))
afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetAllMocks()
})

describe('api', () => {
  it('sends the token of the signed-in user', async () => {
    vi.mocked(accessToken).mockResolvedValue('abc')
    answer('{"id":1}')

    await expect(api.get('/users/me')).resolves.toEqual({ id: 1 })
    expect(String(fetchMock.mock.calls[0][0])).toMatch(/\/users\/me$/)
    expect(sentHeaders().Authorization).toBe('Bearer abc')
  })

  it('sends no authorization header for a guest', async () => {
    answer('{}')

    await api.get('/analytics/summary')
    expect(sentHeaders()).not.toHaveProperty('Authorization')
  })

  it('sends the body as JSON', async () => {
    answer('{}')

    await api.post('/billing/checkout', { plan: 'pro' })
    expect(fetchMock.mock.calls[0][1]).toMatchObject({ method: 'POST', body: '{"plan":"pro"}' })
    expect(sentHeaders()['Content-Type']).toBe('application/json')
  })

  it('accepts an empty response', async () => {
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }))

    await expect(api.delete('/users/me/saved/1')).resolves.toBeUndefined()
  })

  it('reports the message of the server with the status', async () => {
    answer('{"error":"account is blocked"}', 403)

    await expect(api.get('/users/me')).rejects.toMatchObject({ status: 403, message: 'account is blocked' })
  })

  it('reports the status when the error has no JSON body', async () => {
    answer('<html>Bad gateway</html>', 502)

    const error = await api.get('/users/me').catch((e: unknown) => e)
    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ message: 'Request failed (502)' })
  })
})

describe('query', () => {
  it('builds a query string from the filled values', () => {
    expect(query({ query: 'go', limit: 20, city: '', level: undefined })).toBe('?query=go&limit=20')
  })

  it('returns an empty string without values', () => {
    expect(query({ city: '' })).toBe('')
  })

  it('encodes special characters', () => {
    expect(query({ query: 'c++ & go' })).toBe('?query=c%2B%2B+%26+go')
  })
})
