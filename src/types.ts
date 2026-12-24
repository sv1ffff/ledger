export type Lang = 'en' | 'ar'

export type Item = { description: string; qty: number; unit_cents: number }

export type InvoiceData = {
  number: string
  business: string
  client: string
  currency: string
  tax_rate: number
  issued_on: string
  valid_until: string
  notes: string
  items: Item[]
  share_code?: string
}

export const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED'] as const

export function money(cents: number, currency: string) {
  const value = Number.isFinite(cents) ? cents / 100 : 0
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, currencyDisplay: 'code' }).format(value)
  } catch {
    return `${currency} ${value.toFixed(2)}`
  }
}

export function amount(cents: number) {
  const value = Number.isFinite(cents) ? cents / 100 : 0
  return new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)
}

export function totals(items: Item[], taxRate: number) {
  const subtotal = items.reduce((sum, it) => sum + Math.round((Number(it.qty) || 0) * (Number(it.unit_cents) || 0)), 0)
  const rate = Math.min(100, Math.max(0, Number(taxRate) || 0))
  const tax = Math.round((subtotal * rate) / 100)
  return { subtotal, tax, total: subtotal + tax, rate }
}

export function qtyText(qty: number) {
  const n = Number(qty) || 0
  return Number.isInteger(n) ? String(n) : String(Math.round(n * 1000) / 1000)
}

export function centsFromInput(raw: string) {
  const cleaned = raw.replace(/[^\d.]/g, '')
  const value = Number.parseFloat(cleaned)
  return Number.isFinite(value) ? Math.round(value * 100) : 0
}

export function isoDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function todayISO() {
  return isoDate(new Date())
}

export function addDaysISO(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return isoDate(d)
}
