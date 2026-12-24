import { dict } from './i18n'
import { amount, money, qtyText, totals, type InvoiceData, type Lang } from './types'

export function InvoiceSheet({ data, lang }: { data: InvoiceData; lang: Lang }) {
  const t = dict[lang]
  const sum = totals(data.items, data.tax_rate)
  const showTax = sum.rate > 0

  return (
    <article className="sheet" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
      <header className="flex items-start justify-between gap-4 border-b-2 pb-3" style={{ borderColor: 'var(--sheet-ink)' }}>
        <div className="min-w-0">
          <p className="display text-[30px] leading-none">{t.quoteWord}</p>
          <p className="num mt-1.5 text-[11px]" dir="ltr" style={{ color: 'var(--sheet-muted)' }}>
            {data.number || '—'} · {data.currency}
          </p>
        </div>
        <dl className="num shrink-0 text-[11px]">
          <div className="flex justify-between gap-4">
            <dt style={{ color: 'var(--sheet-muted)' }}>{t.issued}</dt>
            <dd dir="ltr">{data.issued_on}</dd>
          </div>
          <div className="mt-0.5 flex justify-between gap-4">
            <dt style={{ color: 'var(--sheet-muted)' }}>{t.validUntil}</dt>
            <dd dir="ltr">{data.valid_until}</dd>
          </div>
        </dl>
      </header>

      <div className="mt-4 grid grid-cols-2 gap-4 text-[12px]">
        <div className="min-w-0">
          <p className="label" style={{ color: 'var(--sheet-muted)' }}>
            {t.fromLabel}
          </p>
          <p dir="auto" className="mix mt-1 text-[13px] font-semibold">
            {data.business || '—'}
          </p>
        </div>
        <div className="min-w-0">
          <p className="label" style={{ color: 'var(--sheet-muted)' }}>
            {t.billTo}
          </p>
          <p dir="auto" className="mix mt-1 text-[13px] font-semibold">
            {data.client || '—'}
          </p>
        </div>
      </div>

      <table className="mt-5 w-full table-fixed border-collapse text-[12px]">
        <thead>
          <tr className="border-b" style={{ borderColor: 'var(--sheet-ink)' }}>
            <th className="label pb-1.5 text-start" style={{ color: 'var(--sheet-muted)', width: '44%' }}>
              {t.description}
            </th>
            <th className="label px-1.5 pb-1.5 text-end" style={{ color: 'var(--sheet-muted)', width: '12%' }}>
              {t.qty}
            </th>
            <th className="label px-1.5 pb-1.5 text-end" style={{ color: 'var(--sheet-muted)', width: '22%' }}>
              {t.rate}
            </th>
            <th className="label px-1.5 pb-1.5 text-end" style={{ color: 'var(--sheet-muted)', width: '22%' }}>
              {t.amount}
            </th>
          </tr>
        </thead>
        <tbody>
          {data.items.length === 0 ? (
            <tr>
              <td className="py-2 text-[11.5px]" style={{ color: 'var(--sheet-muted)' }} colSpan={4}>
                —
              </td>
            </tr>
          ) : (
            data.items.map((it, i) => (
              <tr key={`${it.description}-${i}`} className="border-b align-top" style={{ borderColor: 'rgba(26,21,18,0.16)' }}>
                <td className="py-1.5 pe-2">
                  <span dir="auto" className="mix">
                    {it.description || '—'}
                  </span>
                </td>
                <td className="num px-1.5 py-1.5 text-end">{qtyText(it.qty)}</td>
                <td className="num px-1.5 py-1.5 text-end" dir="ltr">
                  {amount(it.unit_cents)}
                </td>
                <td className="num px-1.5 py-1.5 text-end" dir="ltr">
                  {amount(Math.round(it.qty * it.unit_cents))}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="mt-4 flex justify-end">
        <dl className="num w-full max-w-[280px] text-[12px]">
          <div className="flex justify-between gap-4 border-b py-1" style={{ borderColor: 'rgba(26,21,18,0.16)' }}>
            <dt style={{ color: 'var(--sheet-muted)' }}>{t.subtotal}</dt>
            <dd dir="ltr">{amount(sum.subtotal)}</dd>
          </div>
          {showTax ? (
            <div className="flex justify-between gap-4 border-b py-1" style={{ borderColor: 'rgba(26,21,18,0.16)' }}>
              <dt style={{ color: 'var(--sheet-muted)' }}>
                {t.tax} <span className="num" dir="ltr">{sum.rate}%</span>
              </dt>
              <dd dir="ltr">{amount(sum.tax)}</dd>
            </div>
          ) : null}
          <div className="mt-1 flex items-baseline justify-between gap-4 border-t-2 pt-2" style={{ borderColor: 'var(--sheet-ink)' }}>
            <dt className="text-[13px] font-semibold">{t.total}</dt>
            <dd className="text-[17px] font-semibold" dir="ltr" style={{ color: '#8c2f1f' }}>
              {money(sum.total, data.currency)}
            </dd>
          </div>
        </dl>
      </div>

      {data.notes ? (
        <div className="mt-5 border-t pt-2" style={{ borderColor: 'rgba(26,21,18,0.16)' }}>
          <p className="label" style={{ color: 'var(--sheet-muted)' }}>
            {t.notes}
          </p>
          <p dir="auto" className="mix mt-1 whitespace-pre-wrap text-[11.5px]" style={{ color: '#4a3f34' }}>
            {data.notes}
          </p>
        </div>
      ) : null}

      <footer className="num mt-6 flex items-center justify-between text-[10px]" style={{ color: 'var(--sheet-muted)' }}>
        <span>Ledger</span>
        {data.share_code ? (
          <span dir="ltr">ledger.saiff.cyou/q/{data.share_code}</span>
        ) : (
          <span dir="ltr">ledger.saiff.cyou</span>
        )}
      </footer>
    </article>
  )
}
