export type Role = 'user' | 'manager' | 'admin'

export interface User {
  id: string
  email: string
  name: string
  role: Role
}

export interface List<T> {
  items: T[]
  total: number
}

export interface Vacancy {
  id: number
  title: string
  company: string
  location: string
  salary: string
  description?: string
  requirements?: string
  about?: string
  link: string
  source: string
  experience: string
  work_format: string
  skills: string[]
  created_at: string
  match?: { percent: number | null; matched_skills: string[]; missing_skills: string[] }
}

export interface VacancyRef {
  vacancy_id: string
  title: string
  company: string
  location: string
  salary: string
  link: string
}

export interface Profile {
  id: string
  email: string
  display_name: string
  role: Role
  status: 'active' | 'blocked'
  plan: 'default' | 'pro'
  plan_expires_at?: string
  tech_stack: string[]
  experience: string
  location: string
  expected_salary: number
  work_format: '' | 'remote' | 'hybrid' | 'office'
  telegram_linked: boolean
}

export interface NotificationSettings {
  frequency: 'instant' | 'hourly' | 'daily'
  types: string[]
  muted: boolean
  muted_until?: string
}

export interface Subscription {
  id: number
  keyword: string
  location: string
  min_salary: number
  is_active: boolean
}

export interface Notification {
  id: number
  title: string
  status: string
  created_at: string
  link?: string
}

export interface Plan {
  code: string
  name: string
  price_cents: number
  currency: string
  trial_days: number
  features: string[]
}

export interface Billing {
  plan: string
  status: string
  period_end: string
  auto_renew: boolean
  trial_used: boolean
}

export interface PaymentMethod {
  id: number
  brand: string
  last4: string
  exp_month: number
  exp_year: number
  is_default: boolean
  hosted: boolean
  label: string
}

export interface Transaction {
  id: number
  kind: string
  status: string
  plan: string
  amount_cents: number
  currency: string
  created_at: string
  // how much of a charge was returned
  refunded_cents?: number
}

export interface Group {
  name: string
  median_salary_usd: number
  vacancies: number
  vacancies_with_salary: number
}

export interface TrendPoint {
  month: string
  median_salary_usd: number
  vacancies: number
}

export interface Insights {
  salary_growth: {
    points: (TrendPoint & { vacancies_with_salary: number })[]
    change_percent: number | null
    forecast: { month: string; median_salary_usd: number } | null
  }
  market_leaders: Group[]
  trending: { name: string; current: number; previous: number }[]
  updated_at: string
}

export interface ScrapeRun {
  id: string
  source: string
  status: string
  requests: number
  failed_requests: number
  parse_errors: number
  found: number
  started_at: string
}
