import { cachedRead, db, ensureSchema } from '../../api/db'
import { InvoiceSheet } from '../../../src/InvoiceSheet'
import { PrintButton } from '../../../src/PrintButton'
import { dict } from '../../../src/i18n'
import type { Lang } from '../../../src/types'

export const runtime = 'edge'
export const dynamic = 'force-dynamic'

type Row = {
  id: string
  number: string
  business: string
  client: string
  currency: string
  tax_rate: number
  issued_on: string
  valid_until: string
  notes: string
  share_code: string
}

function Shell({ lang, children }: { lang: Lang; children: React.ReactNode }) {
  return (
    <main dir={lang === 'ar' ? 'rtl' : 'ltr'} className="mx-auto w-full max-w-[860px] px-4 py-6 sm:py-10">
      {children}
    </main>
  )
}

export default async function SharedQuote({
  params,
  searchParams
}: {
  params: Promise<{ code: string }>
  searchParams: Promise<{ lang?: string }>
}) {
  const { code } = await params
  const sp = await searchParams
  const lang: Lang = sp?.lang === 'ar' ? 'ar' : 'en'
  const t = dict[lang]

  if (!/^[a-z0-9]{8}$/.test(code)) {
    return (
      <Shell lang={lang}>
        <p className="display text-[22px]">Ledger</p>
        <p className="mt-6 text-[13px]" style={{ color: 'var(--muted)' }}>
          {t.notFound}
        </p>
      </Shell>
    )
  }

  const payload = await cachedRead('ledger.saiff.cyou', `q:${code}`, async () => {
    const database = db()
    await ensureSchema(database)

    const invoice = await database
      .prepare(
        `SELECT id, number, business, client, currency, tax_rate, issued_on, valid_until, notes, share_code
           FROM invoices WHERE share_code = ?`
      )
      .bind(code)
      .first<Row>()

    if (!invoice) return null

    const rows = await database
      .prepare('SELECT description, qty, unit_cents FROM invoice_items WHERE invoice_id = ? ORDER BY position')
      .bind(invoice.id)
      .all<{ description: string; qty: number; unit_cents: number }>()

    return { invoice, items: rows.results ?? [] }
  })

  const invoice = payload?.invoice ?? null

  if (!invoice) {
    return (
      <Shell lang={lang}>
        <p className="display text-[22px]">Ledger</p>
        <p className="mt-6 text-[13px]" style={{ color: 'var(--muted)' }}>
          {t.notFound}
        </p>
      </Shell>
    )
  }

  const items = payload?.items ?? []

  return (
    <Shell lang={lang}>
      <div className="no-print mb-4 flex items-center justify-between gap-3">
        <a href="/" className="display text-[20px]">
          Ledger
        </a>
        <div className="flex items-center gap-2">
          <a className="btn btn-ghost" href={`/q/${code}${lang === 'ar' ? '' : '?lang=ar'}`}>
            {lang === 'ar' ? 'EN' : 'ع'}
          </a>
          <PrintButton label={t.print} />
        </div>
      </div>
      <div className="print-area">
        <InvoiceSheet
          lang={lang}
          data={{
            number: invoice.number,
            business: invoice.business,
            client: invoice.client,
            currency: invoice.currency,
            tax_rate: invoice.tax_rate,
            issued_on: invoice.issued_on,
            valid_until: invoice.valid_until,
            notes: invoice.notes,
            share_code: invoice.share_code,
            items
          }}
        />
      </div>
    </Shell>
  )
}
