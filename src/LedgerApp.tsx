'use client'

import { useEffect, useMemo, useState } from 'react'
import { dict } from './i18n'
import { InvoiceSheet } from './InvoiceSheet'
import { CURRENCIES, addDaysISO, centsFromInput, money, todayISO, totals, type InvoiceData, type Item, type Lang } from './types'

type Row = { id: string; description: string; qty: string; unit: string }
type Saved = {
  id: string
  number: string
  client: string
  currency: string
  total_cents: number
  share_code: string
  issued_on: string
  item_count: number
}

const uid = () => Math.random().toString(36).slice(2, 10)

function getOwner() {
  const key = 'ledger.owner'
  let owner = localStorage.getItem(key)
  if (!owner) {
    owner = `${uid()}${uid()}`
    localStorage.setItem(key, owner)
  }
  return owner
}

export default function LedgerApp() {
  const [lang, setLang] = useState<Lang>('en')
  const [dark, setDark] = useState(false)
  const [business, setBusiness] = useState('')
  const [client, setClient] = useState('')
  const [number, setNumber] = useState(`Q-${new Date().getFullYear()}-001`)
  const [currency, setCurrency] = useState<string>('EGP')
  const [issued, setIssued] = useState(todayISO())
  const [valid, setValid] = useState(addDaysISO(14))
  const [taxRate, setTaxRate] = useState('0')
  const [notes, setNotes] = useState('')
  const [rows, setRows] = useState<Row[]>([{ id: uid(), description: '', qty: '1', unit: '' }])
  const [saved, setSaved] = useState<Saved[]>([])
  const [status, setStatus] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const [share, setShare] = useState('')
  const [copied, setCopied] = useState(false)
  const owner = useMemo(() => (typeof window === 'undefined' ? '' : getOwner()), [])

  const t = (k: keyof typeof dict.en) => dict[lang][k]

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'
  }, [lang])

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  useEffect(() => {
    let cancelled = false
    if (!owner) return
    void (async () => {
      const res = await fetch('/api/invoices', { headers: { 'x-owner': owner } })
      if (!res.ok || cancelled) return
      const payload = (await res.json()) as { invoices: Saved[] }
      if (!cancelled) setSaved(payload.invoices)
    })()
    return () => {
      cancelled = true
    }
  }, [owner])

  const items: Item[] = useMemo(
    () =>
      rows
        .map((r) => ({ description: r.description.trim(), qty: Number(r.qty) || 0, unit_cents: centsFromInput(r.unit) }))
        .filter((it) => it.description.length > 0 || it.unit_cents > 0),
    [rows]
  )

  const sum = totals(items, Number(taxRate) || 0)

  const data: InvoiceData = {
    number,
    business,
    client,
    currency,
    tax_rate: Number(taxRate) || 0,
    issued_on: issued,
    valid_until: valid,
    notes,
    items,
    share_code: share ? share.split('/q/')[1]?.split('?')[0] : undefined
  }

  const updateRow = (id: string, patch: Partial<Row>) =>
    setRows((current) => current.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  const addRow = () => setRows((current) => [...current, { id: uid(), description: '', qty: '1', unit: '' }])

  const removeRow = (id: string) =>
    setRows((current) => (current.length === 1 ? current : current.filter((r) => r.id !== id)))

  const reload = async (): Promise<Saved[]> => {
    if (!owner) return []
    const res = await fetch('/api/invoices', { headers: { 'x-owner': owner } })
    if (!res.ok) return []
    const payload = (await res.json()) as { invoices: Saved[] }
    setSaved(payload.invoices)
    return payload.invoices
  }

  const save = async () => {
    if (!owner) return
    setStatus('saving')
    setCopied(false)
    let res: Response | null = null
    try {
      res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'x-owner': owner },
        body: JSON.stringify({
          number,
          business,
          client,
          currency,
          tax_rate: Number(taxRate) || 0,
          issued_on: issued,
          valid_until: valid,
          notes,
          items
        })
      })
    } catch {
      res = null
    }
    if (!res || !res.ok) {
      setStatus('error')
      return
    }
    const created = (await res.json()) as { share_code: string }
    const list = await reload()
    setShare(`${window.location.origin}/q/${created.share_code}${lang === 'ar' ? '?lang=ar' : ''}`)
    setStatus('saved')
    setNumber(`Q-${new Date().getFullYear()}-${String(list.length + 1).padStart(3, '0')}`)
  }

  const removeSaved = async (id: string) => {
    if (!owner) return
    const res = await fetch(`/api/invoices/${id}`, { method: 'DELETE', headers: { 'x-owner': owner } })
    if (res.ok) {
      if (share.includes(id)) setShare('')
      await reload()
    }
  }

  const copyShare = async () => {
    if (!share) return
    try {
      await navigator.clipboard.writeText(share)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <div className="mx-auto w-full max-w-[1280px] px-4 pb-16 pt-5 sm:px-6">
      <header className="no-print flex flex-wrap items-center justify-between gap-3 border-b pb-3" style={{ borderColor: 'var(--line)' }}>
        <div className="flex items-baseline gap-3">
          <span className="display text-[24px]">Ledger</span>
          <span className="text-[11.5px]" style={{ color: 'var(--muted)' }}>
            {t('tagline')}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            className="btn btn-ghost"
            onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
            aria-label={lang === 'en' ? 'التبديل للعربية' : 'Switch to English'}
          >
            {lang === 'en' ? 'ع' : 'EN'}
          </button>
          <button type="button" className="btn btn-ghost" onClick={() => setDark(!dark)} aria-label={t('theme')}>
            {dark ? '☀' : '☾'}
          </button>
        </div>
      </header>

      <div className="mt-4 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,560px)] xl:grid-cols-[minmax(0,1fr)_minmax(0,620px)]">
        <div className="no-print">
          <section className="panel">
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="label">{t('business')}</span>
                <input
                  className="field mix mt-1"
                  dir="auto"
                  value={business}
                  onChange={(e) => setBusiness(e.target.value)}
                  placeholder={t('businessPlaceholder')}
                  maxLength={120}
                />
              </label>
              <label className="block">
                <span className="label">{t('client')}</span>
                <input
                  className="field mix mt-1"
                  dir="auto"
                  value={client}
                  onChange={(e) => setClient(e.target.value)}
                  placeholder={t('clientPlaceholder')}
                  maxLength={120}
                />
              </label>
            </div>
          </section>

          <section className="panel mt-4">
            <p className="label">{t('meta')}</p>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <label className="block">
                <span className="text-[10.5px]" style={{ color: 'var(--muted)' }}>
                  {t('number')}
                </span>
                <input className="field num mt-1" dir="ltr" value={number} onChange={(e) => setNumber(e.target.value)} maxLength={24} />
              </label>
              <label className="block">
                <span className="text-[10.5px]" style={{ color: 'var(--muted)' }}>
                  {t('currency')}
                </span>
                <select className="field num mt-1" dir="ltr" value={currency} onChange={(e) => setCurrency(e.target.value)}>
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="text-[10.5px]" style={{ color: 'var(--muted)' }}>
                  {t('issued')}
                </span>
                <input type="date" className="field num mt-1" dir="ltr" value={issued} onChange={(e) => setIssued(e.target.value)} />
              </label>
              <label className="block">
                <span className="text-[10.5px]" style={{ color: 'var(--muted)' }}>
                  {t('validUntil')}
                </span>
                <input type="date" className="field num mt-1" dir="ltr" value={valid} onChange={(e) => setValid(e.target.value)} />
              </label>
            </div>
          </section>

          <section className="panel mt-4">
            <div className="flex items-center justify-between gap-2">
              <p className="label">{t('items')}</p>
              <button type="button" className="btn btn-ghost" onClick={addRow}>
                + {t('addItem')}
              </button>
            </div>
            <div className="mt-2 space-y-1.5">
              {rows.map((row, i) => (
                <div key={row.id} className="grid grid-cols-[minmax(0,1fr)_52px_82px_26px] items-center gap-1.5 sm:grid-cols-[minmax(0,1fr)_60px_96px_28px]">
                  <input
                    aria-label={`${t('description')} ${i + 1}`}
                    className="field mix"
                    dir="auto"
                    value={row.description}
                    onChange={(e) => updateRow(row.id, { description: e.target.value })}
                    placeholder={t('itemPlaceholder')}
                    maxLength={200}
                  />
                  <input
                    aria-label={`${t('qty')} ${i + 1}`}
                    className="field num field-end"
                    dir="ltr"
                    inputMode="decimal"
                    value={row.qty}
                    onChange={(e) => updateRow(row.id, { qty: e.target.value.replace(/[^\d.]/g, '') })}
                  />
                  <input
                    aria-label={`${t('rate')} ${i + 1}`}
                    className="field num field-end"
                    dir="ltr"
                    inputMode="decimal"
                    value={row.unit}
                    onChange={(e) => updateRow(row.id, { unit: e.target.value.replace(/[^\d.]/g, '') })}
                    placeholder="0.00"
                  />
                  <button
                    type="button"
                    aria-label={t('remove')}
                    className="text-[16px] leading-none"
                    style={{ color: 'var(--muted)' }}
                    onClick={() => removeRow(row.id)}
                    disabled={rows.length === 1}
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
              <label className="block w-[124px]">
                <span className="text-[10.5px]" style={{ color: 'var(--muted)' }}>
                  {t('taxRate')}
                </span>
                <input
                  className="field num mt-1"
                  dir="ltr"
                  inputMode="decimal"
                  value={taxRate}
                  onChange={(e) => setTaxRate(e.target.value.replace(/[^\d.]/g, ''))}
                />
              </label>
              <dl className="num text-[12px]">
                <div className="flex justify-between gap-8">
                  <dt style={{ color: 'var(--muted)' }}>{t('subtotal')}</dt>
                  <dd dir="ltr">{money(sum.subtotal, currency)}</dd>
                </div>
                <div className="flex justify-between gap-8">
                  <dt style={{ color: 'var(--muted)' }}>{t('tax')}</dt>
                  <dd dir="ltr">{money(sum.tax, currency)}</dd>
                </div>
                <div className="mt-1 flex justify-between gap-8 text-[14px]" style={{ color: 'var(--accent)' }}>
                  <dt className="font-semibold">{t('total')}</dt>
                  <dd dir="ltr" className="font-semibold">
                    {money(sum.total, currency)}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          <section className="panel mt-4">
            <label className="block">
              <span className="label">{t('notes')}</span>
              <textarea
                className="field mix mt-1 min-h-[64px]"
                dir="auto"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t('notesPlaceholder')}
                maxLength={2000}
              />
            </label>
          </section>

          <div className="mt-4 flex flex-wrap items-center gap-2">
            <button type="button" className="btn btn-solid" onClick={save} disabled={status === 'saving'}>
              {status === 'saving' ? t('saving') : t('save')}
            </button>
            <button type="button" className="btn" onClick={() => window.print()}>
              {t('print')}
            </button>
            {share ? (
              <button type="button" className="btn btn-ghost" onClick={copyShare}>
                {copied ? t('copied') : t('share')}
              </button>
            ) : null}
            {status === 'error' ? (
              <span className="text-[11.5px]" style={{ color: 'var(--accent)' }}>
                {t('errSave')}
              </span>
            ) : null}
            <span className="text-[11px]" style={{ color: 'var(--muted)' }}>
              {t('hint')}
            </span>
          </div>

          <section className="panel mt-6">
            <p className="label">{t('savedList')}</p>
            {saved.length === 0 ? (
              <p className="mt-2 text-[12px]" style={{ color: 'var(--muted)' }}>
                {t('empty')}
              </p>
            ) : (
              <ul className="mt-1">
                {saved.map((s) => (
                  <li
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-2 border-b py-2"
                    style={{ borderColor: 'var(--line)' }}
                  >
                    <div className="min-w-0">
                      <p className="num text-[12px]" dir="ltr">
                        {s.number}
                      </p>
                      <p className="mix truncate text-[11.5px]" dir="auto" style={{ color: 'var(--muted)' }}>
                        {s.client || '—'} · {s.issued_on} · {s.item_count} {t('lines')}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="num text-[12px]" dir="ltr">
                        {money(s.total_cents, s.currency)}
                      </span>
                      <a
                        className="btn btn-ghost"
                        href={`/q/${s.share_code}${lang === 'ar' ? '?lang=ar' : ''}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t('open')}
                      </a>
                      <button type="button" className="btn btn-ghost" onClick={() => removeSaved(s.id)}>
                        {t('delete')}
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="print-area lg:sticky lg:top-4 lg:self-start">
          <InvoiceSheet data={data} lang={lang} />
        </div>
      </div>

      <footer className="no-print mt-10 flex flex-wrap items-baseline justify-between gap-2 border-t pt-3 text-[11px]" style={{ borderColor: 'var(--line)', color: 'var(--muted)' }}>
        <span>{t('footer')}</span>
        <span className="num" dir="ltr">
          MIT · Saif Fikry
        </span>
      
        <div
          dir="ltr"
          className="mt-3 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-[9.5px] uppercase tracking-[0.16em] text-[var(--muted)]"
        >
          <a href="https://saiff.cyou" target="_blank" rel="noopener noreferrer" className="hover:opacity-80">
            Developed by Saif Fikry
          </a>
          <span aria-hidden="true">·</span>
          <a
            href="https://instagram.com/ostrevon"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Powered by Ostrevon"
            className="inline-flex items-center gap-1.5 hover:opacity-80"
          >
            <span>Powered by</span>
            <span
              aria-hidden="true"
              className="inline-block h-[11px] w-[70px]"
              style={{
                backgroundColor: 'currentColor',
                WebkitMaskImage: 'url(/ostrevon-wordmark.svg)',
                maskImage: 'url(/ostrevon-wordmark.svg)',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
                WebkitMaskSize: 'contain',
                maskSize: 'contain'
              }}
            />
          </a>
        </div>
      </footer>
    </div>
  )
}
