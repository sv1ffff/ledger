import { db, ensureSchema } from '../../db'

export const runtime = 'edge'

type InvoiceRow = {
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
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = request.headers.get('x-owner') ?? ''
  if (owner.length < 8) return Response.json({ error: 'missing_owner' }, { status: 400 })

  const { id } = await context.params
  const database = db()
  await ensureSchema(database)

  const invoice = await database
    .prepare(
      `SELECT id, number, business, client, currency, tax_rate, issued_on, valid_until, notes,
              subtotal_cents, tax_cents, total_cents, share_code, created_at
         FROM invoices WHERE id = ? AND owner = ?`
    )
    .bind(id, owner)
    .first<InvoiceRow>()

  if (!invoice) return Response.json({ error: 'not_found' }, { status: 404 })

  const items = await database
    .prepare('SELECT description, qty, unit_cents FROM invoice_items WHERE invoice_id = ? ORDER BY position')
    .bind(id)
    .all<{ description: string; qty: number; unit_cents: number }>()

  return Response.json({ invoice, items: items.results ?? [] })
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const owner = request.headers.get('x-owner') ?? ''
  if (owner.length < 8) return Response.json({ error: 'missing_owner' }, { status: 400 })

  const { id } = await context.params
  const database = db()
  await ensureSchema(database)

  const owned = await database.prepare('SELECT id FROM invoices WHERE id = ? AND owner = ?').bind(id, owner).first<{ id: string }>()
  if (!owned) return Response.json({ error: 'not_found' }, { status: 404 })

  await database.batch([
    database.prepare('DELETE FROM invoice_items WHERE invoice_id = ?').bind(id),
    database.prepare('DELETE FROM invoices WHERE id = ? AND owner = ?').bind(id, owner)
  ])

  return Response.json({ deleted: true, id })
}
