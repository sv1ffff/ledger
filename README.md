# Ledger

Quotes for freelancers that print as a clean A4 sheet.

Live: https://ledger.saiff.cyou

## What it does

- Write a quote: your business, the client, the number, the dates, line items with quantity and rate, a tax rate, notes.
- Totals update as you type. Money is stored in cents and summed on the server, so a total never drifts by a cent.
- **Save** writes the quote to Cloudflare D1 and returns a share code. `/q/<code>` opens the same sheet read-only, for the client.
- **Print / PDF** prints the sheet only: A4, no app chrome, no background colours.
- English and Arabic with full RTL. Every user-typed field is `dir="auto"`, so an Arabic line with `pricing-v2.pdf` in it keeps its own direction, and figures stay Latin.

## Data

Two real tables in Cloudflare D1, created on first request:

```
invoices(id, owner, share_code UNIQUE, number, business, client, currency, tax_rate,
         issued_on, valid_until, notes, subtotal_cents, tax_cents, total_cents, created_at)
invoice_items(id, invoice_id -> invoices.id, position, description, qty, unit_cents)
```

`owner` is a device key kept in `localStorage`: saved quotes come back on the same browser without an account, and the share code is the only thing the public page reads. Amounts are integers of cents; `invoice_items` holds one row per line, so a quote is never a blob of JSON.

API (edge routes): `GET /api/invoices`, `POST /api/invoices`, `GET /api/invoices/:id`, `DELETE /api/invoices/:id`, `GET /api/share/:code`.

## Design plan

- **Type**: Bricolage Grotesque 800 for the wordmark and the QUOTE heading, JetBrains Mono for every figure (tabular, so the columns line up down the page), IBM Plex Sans Arabic for Arabic.
- **Palette**: warm desk `#EDE3D2`, ink `#1A1512`, oxblood `#8C2F1F` for the rule at the top of the sheet and the total, sheet `#FBF7EE`. Dark mode turns the desk dark and leaves the sheet paper: the document is going to a printer, so it never goes dark.
- **Order**: the form on the left in the order you fill it (who, then the details, then the lines, then the notes), the sheet on the right, sticky, so the effect of every keystroke is visible.
- **The moment**: the sheet. It is not a preview of something else; it is the printed artifact, with the total set larger than anything else on the page.
- Structure is hairlines, rules and one oxblood edge. No cards, no rounded corners, no shadows except the sheet's own.

## Stack

Next.js (App Router) + React + TypeScript, built for Cloudflare Pages with `@cloudflare/next-on-pages`, Cloudflare D1 for storage, Tailwind CSS v4. No paid services, no accounts, no trackers.

## Run it locally

```bash
npm install
npm run dev
```

The D1 binding for local work:

```toml
[[d1_databases]]
binding = "DB"
database_name = "ledger"
database_id = "<your-id>"
```

Build and deploy:

```bash
npm run pages:build
npx wrangler pages deploy .vercel/output/static --project-name=ledger
```

## Contributing

Pull requests only; `main` is protected. See `CONTRIBUTING.md`.

## License

MIT, copyright Saif Fikry. See `LICENSE`.
