# Online payment & invoicing runbook

## Setup

1. Fill every new key in `.env.example` (Stripe test keys locally, live keys only in production) and copy it to `.env`.
2. Apply the Prisma migration (it replaces the `Status`, `PaymentMode` and `ShippingMode` enums with lookup tables):
   `pnpm prisma migrate deploy` (or `pnpm prisma migrate dev` locally).
3. In Stripe, enable HUF payments and register the webhook endpoint
   `https://<site>/api/webhooks/stripe` for `checkout.session.completed` and
   `checkout.session.async_payment_succeeded`. Copy the signing secret into `STRIPE_WEBHOOK_SECRET`.
   For local testing: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.
4. Create a **Számlázz.hu test account**, copy its Agent key into `SZAMLAZZ_AGENT_KEY`, and set the seller's address, bank account and invoice settings in the Számlázz.hu account (the Agent XML deliberately sends only the key and buyer data). Check that new KATA protection does not reject company invoices (error `491`).
5. Replace the placeholder text in `src/app/(shop)/adatkezelesi-tajekoztato/page.tsx` with final legal copy before launch.

## What the code does

- `/penztar` keeps its shipping → billing → summary flow. Choosing **Online bankkártya (Stripe)** adds a final payment step: the summary submits to `/api/checkout`, which re-prices the cart against Sanity, creates a `Pending` Order and an embedded Checkout Session (`ui_mode=elements`), then the Payment Element confirms the payment on the page.
- HUF is a two-decimal Stripe currency: `10 000 Ft` is sent as `1000000`. Stripe Tax and `tax_id_collection` are off; adószám is collected in our own form.
- The signed webhook is the only idempotency guard: after verifying the signature, event type, `payment_status: 'paid'`, session id, amount and currency, an atomic `updateMany` claims the order, then invoicing, Resend emails and (for Foxpost) parcel creation run once.
- Invoices use in-house Agent XML. B2C buyers get `<adoalany>-1</adoalany>`; company buyers get `<adoalany>1</adoalany>` plus `<adoszam>`. B2C rounding is gross-first; B2B rounding picks the net value whose 27% VAT rounds back to the charged gross. Up to three invoice attempts are made, but a failed invoice sets `InvoiceFailed` and never blocks fulfilment.
- The success page clears the cart and shows the DB-backed status from `/api/checkout/status`.

## Deliberate deferred items

- **Postage**: currently 0 Ft, as before. `src/app/(shop)/api/checkout/route.ts` has the amount TODO; the final shipping fee must be agreed and validated server-side before launch.
- **No safe invoice draft mode**: `<elonezetpdf>` and `sendEmail=false` are not safe test switches. Use the test account for all E2E runs.
- No webhook-event table: raw Stripe events are not replayable; use Stripe's dashboard event resend during incidents.

## Go-live checks (owner: shop operator)

- [ ] Live Stripe keys, webhook secret and live webhook endpoint are set.
- [ ] Számlázz.hu production Agent key works for both private and company invoices.
- [ ] Test card payment produces exactly one Order, one Invoice and one Foxpost parcel.
- [ ] `checkout.session.async_payment_succeeded` is received for delayed methods.
- [ ] Final postage amount is implemented and legal copy is published.
