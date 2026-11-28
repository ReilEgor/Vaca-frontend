import type { Vacancy } from '@/types'

export interface Activity {
  id: number
  actor_id: string
  action: string
  meta?: Record<string, unknown>
  created_at: string
}

export interface CatalogVacancy extends Vacancy {
  category: string
  status: 'active' | 'archived' | 'hidden'
  last_seen_at: string
}

export interface VacancyChange {
  actor: string
  changed_at: string
  previous: Record<string, unknown>
}

export interface SourceStats {
  source: string
  total: number
  active: number
  archived: number
  added_last_7_days: number
}

export interface RunEntry {
  id: string
  task_id: string
  source: string
  keywords: string[]
  status: 'ok' | 'partial' | 'failed' | 'paused'
  requests: number
  failed_requests: number
  parse_errors: number
  found: number
  errors: string[]
  started_at: string
  finished_at: string
}

export interface LogEntry {
  id: number
  user_id: string
  type: string
  title: string
  body: string
  status: 'pending' | 'sent' | 'failed'
  attempts: number
  last_error?: string
  created_at: string
}

export interface FullPlan {
  code: string
  name: string
  tier: 'default' | 'pro'
  price_cents: number
  currency: string
  period_days: number
  trial_days: number
  features: string[]
  active: boolean
}

export interface FinanceStats {
  charged_cents: number
  refunded_cents: number
  failed_charges: number
  live_subscriptions_by_plan: Record<string, number>
}

export interface StatGroup {
  name: string
  median_salary_usd: number
  vacancies_with_salary: number
  vacancies: number
}

export interface Report {
  from: string
  to: string
  salary_trend: { month: string; median_salary_usd: number; vacancies_with_salary: number; vacancies: number }[]
  demand: StatGroup[]
  hubs: StatGroup[]
  formats: StatGroup[]
}

export interface AnalyticsRules {
  min_sample: number
  salary_floor_usd: number
  salary_ceiling_usd: number
  excluded_sources: string[]
  include_archived: boolean
  refresh_minutes: number
  refreshed_at: string
}

export interface ChannelSettings {
  telegram_enabled: boolean
  per_user_hourly_limit: number
  max_attempts: number
  token_source: 'settings' | 'environment' | ''
}

export interface GatewaySettings {
  provider: string
  enabled: boolean
  merchant_id: string
  secret_set: boolean
}

export interface ServiceStatus {
  name: string
  healthy: boolean
  error?: string
  checked_at: string
  since: string
}

export interface SourceInfo {
  name: string
  active_vacancies: number
  last_run_at?: string
  last_status?: string
}
