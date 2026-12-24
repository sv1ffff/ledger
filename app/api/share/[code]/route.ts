import { db, ensureSchema } from '../../db'

export const runtime = 'edge'

export async function GET(_request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params
  if (!/^[a-z0-9]{8}$/.test(code)) return Response.json({ error: 'bad_code' }, { status: 400 })

  const database = db()
  await ensureSchema(database)

  const invoice = await database
    .prepare(
      `SELECT id, number, business, client, currency, tax_rate, issued_on, valid_until, notes,
              subtotal_cents, tax_cents, total_cents, share_code, created_at
         FROM invoices WHERE share_code = ?`
    )
    .bind(code)
    .first<{
      id: string
      number: string
      business: string
      client: string
      currency: string
      tax_rate: number
      issued_on: string
      valid_until: string
      notes: string
      subtotal_cents: number
      tax_cents: number
      total_cents: number
      share_code: string
      created_at: number
    }>()

  if (!invoice) return Response.json({ error: 'not_found' }, { status: 404 })

  const items = await database
    .prepare('SELECT description, qty, unit_cents FROM invoice_items WHERE invoice_id = ? ORDER BY position')
    .bind(invoice.id)
    .all<{ description: string; qty: number; unit_cents: number }>()

  return Response.json({ invoice, items: items.results ?? [] })
}
