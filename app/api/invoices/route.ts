import { code, db, ensureSchema } from '../db'

export const runtime = 'edge'

type Body = {
  number?: string
  business?: string
  client?: string
  currency?: string
  tax_rate?: number
  issued_on?: string
  valid_until?: string
  notes?: string
  items?: { description?: string; qty?: number; unit_cents?: number }[]
}

const CURRENCIES = ['EGP', 'USD', 'EUR', 'GBP', 'SAR', 'AED']

function text(value: unknown, max: number) {
  return typeof value === 'string' ? value.trim().slice(0, max) : ''
}

function date(value: unknown, fallback: string) {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback
}

export async function GET(request: Request) {
  const owner = request.headers.get('x-owner') ?? ''
  if (owner.length < 8) return Response.json({ error: 'missing_owner' }, { status: 400 })

  const database = db()
  await ensureSchema(database)
  const rows = await database
    .prepare(
      `SELECT i.id, i.number, i.client, i.currency, i.total_cents, i.share_code, i.issued_on, i.created_at,
              (SELECT count(*) FROM invoice_items it WHERE it.invoice_id = i.id) AS item_count
         FROM invoices i
        WHERE i.owner = ?
        ORDER BY i.created_at DESC
        LIMIT 60`
    )
    .bind(owner)
    .all<{
      id: string
      number: string
      client: string
      currency: string
      total_cents: number
      share_code: string
      issued_on: string
      created_at: number
      item_count: number
    }>()

  return Response.json({ invoices: rows.results ?? [] })
}

export async function POST(request: Request) {
  const owner = request.headers.get('x-owner') ?? ''
  if (owner.length < 8) return Response.json({ error: 'missing_owner' }, { status: 400 })

  let body: Body = {}
  try {
    body = (await request.json()) as Body
  } catch {
    return Response.json({ error: 'bad_json' }, { status: 400 })
  }

  const currency = CURRENCIES.includes(String(body.currency)) ? String(body.currency) : 'EGP'
  const taxRate = Math.min(100, Math.max(0, Number(body.tax_rate) || 0))
  const raw = Array.isArray(body.items) ? body.items.slice(0, 40) : []
  const items = raw
    .map((it) => ({
      description: text(it.description, 200),
      qty: Math.min(100000, Math.max(0, Number(it.qty) || 0)),
      unit_cents: Math.min(1000000000, Math.max(0, Math.round(Number(it.unit_cents) || 0)))
    }))
    .filter((it) => it.description.length > 0 || it.unit_cents > 0)

  if (!items.length) return Response.json({ error: 'no_items' }, { status: 400 })

  const subtotal = items.reduce((total, it) => total + Math.round(it.qty * it.unit_cents), 0)
  const tax = Math.round((subtotal * taxRate) / 100)
  const total = subtotal + tax

  const database = db()
  await ensureSchema(database)

  const today = new Date().toISOString().slice(0, 10)
  const issuedOn = date(body.issued_on, today)
  const validUntil = date(body.valid_until, today)

  const count = await database.prepare('SELECT count(*) AS n FROM invoices WHERE owner = ?').bind(owner).first<{ n: number }>()
  const year = Number(issuedOn.slice(0, 4)) || new Date().getUTCFullYear()
  const fallbackNumber = `Q-${year}-${String((count?.n ?? 0) + 1).padStart(3, '0')}`
  const given = text(body.number, 24)
  const number = /^[A-Za-z0-9][A-Za-z0-9 /#-]*$/.test(given) ? given : fallbackNumber

  const id = crypto.randomUUID()
  const shareCode = code()
  const now = Date.now()

  const statements = [
    database
      .prepare(
        `INSERT INTO invoices (id, owner, share_code, number, business, client, currency, tax_rate, issued_on, valid_until, notes, subtotal_cents, tax_cents, total_cents, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        owner,
        shareCode,
        number,
        text(body.business, 120),
        text(body.client, 120),
        currency,
        taxRate,
        issuedOn,
        validUntil,
        text(body.notes, 2000),
        subtotal,
        tax,
        total,
        now
      ),
    ...items.map((it, position) =>
      database
        .prepare('INSERT INTO invoice_items (id, invoice_id, position, description, qty, unit_cents) VALUES (?, ?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), id, position, it.description, it.qty, it.unit_cents)
    )
  ]

  await database.batch(statements)

  return Response.json({
    id,
    number,
    share_code: shareCode,
    currency,
    tax_rate: taxRate,
    subtotal_cents: subtotal,
    tax_cents: tax,
    total_cents: total,
    item_count: items.length,
    created_at: now
  })
}
