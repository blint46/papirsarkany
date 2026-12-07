/**
 * Hungarian VAT is stored as a code constant, not as a database setting.
 * Catalogue prices are gross HUF amounts; Stripe receives minor units (fillér).
 */
export const VAT_RATE = 27;

export type VatBreakdown = {
  net: number;
  vat: number;
  gross: number;
};

export function toStripeMinorUnits(grossHuf: number): number {
  return Math.round(grossHuf * 100);
}

/**
 * The charged gross amount is always authoritative. Számlázz.hu validates both
 * net->VAT and net+VAT->gross rounding, so B2B invoices pick the net value whose
 * 27% VAT rounds back to the charged gross, while B2C keeps the simpler
 * gross-first calculation.
 */
export function splitGross(gross: number, isCompany: boolean): VatBreakdown {
  const base = Math.round(gross / (1 + VAT_RATE / 100));

  if (!isCompany) {
    return { net: base, vat: gross - base, gross };
  }

  let bestNet = base;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (let net = base - 2; net <= base + 2; net += 1) {
    if (net < 0 || gross - net !== Math.round((net * VAT_RATE) / 100)) {
      continue;
    }

    const distance = Math.abs(net - gross / (1 + VAT_RATE / 100));
    if (distance < bestDistance) {
      bestDistance = distance;
      bestNet = net;
    }
  }

  return { net: bestNet, vat: gross - bestNet, gross };
}
