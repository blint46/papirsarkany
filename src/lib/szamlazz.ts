import { env } from "./env";
import { splitGross } from "./money";

const SZAMLAZZ_AGENT_URL = "https://www.szamlazz.hu/szamla/";
const MAX_INVOICE_ATTEMPTS = 3;

export type InvoiceLine = {
  name: string;
  quantity: number;
  grossTotal: number;
};

export type InvoiceInput = {
  orderId: number;
  isCompany: boolean;
  companyName: string | null;
  taxId: string | null;
  customerName: string;
  customerEmail: string;
  customerPostcode: string | null;
  customerCity: string | null;
  customerAddress: string | null;
  paymentMode: string;
  lines: InvoiceLine[];
};

export type InvoiceResult =
  | { success: true; invoiceNumber: string }
  | { success: false; errorCode: string | null; message: string };

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function hungarianDate(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Budapest",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function paymentLabel(paymentMode: string): string {
  switch (paymentMode) {
    case "OnlineCard":
      return "Online bankkártya";
    case "Transfer":
      return "Előreutalás";
    case "Card":
      return "Bankkártya";
    default:
      return "Készpénz";
  }
}

function renderLine(line: InvoiceLine, isCompany: boolean): string {
  // Each Order line is sent as quantity 1 with a snapshot total. This keeps
  // Számlázz.hu's net-unit × quantity and VAT rounding checks consistent even
  // when the charged gross amount does not divide evenly by the quantity.
  const { net, vat, gross } = splitGross(line.grossTotal, isCompany);

  return `
    <tetel>
      <megnevezes>${escapeXml(line.name)}</megnevezes>
      <mennyiseg>1</mennyiseg>
      <mennyisegiEgyseg>db</mennyisegiEgyseg>
      <nettoEgysegar>${net}</nettoEgysegar>
      <afakulcs>27</afakulcs>
      <nettoErtek>${net}</nettoErtek>
      <afaErtek>${vat}</afaErtek>
      <bruttoErtek>${gross}</bruttoErtek>
    </tetel>`;
}

/** Builds the Agent XML without any third-party XML dependency. */
export function buildInvoiceXml(input: InvoiceInput): string {
  const date = hungarianDate();
  const customerName = input.isCompany
    ? (input.companyName ?? input.customerName)
    : input.customerName;
  const taxId = input.isCompany ? input.taxId : null;

  return `<?xml version="1.0" encoding="UTF-8"?>
<xmlszamla xmlns="http://www.szamlazz.hu/xmlszamla" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" xsi:schemaLocation="http://www.szamlazz.hu/xmlszamla https://www.szamlazz.hu/szamla/docs/xsds/agent/xmlszamla.xsd">
  <beallitasok>
    <szamlaagentkulcs>${escapeXml(env.SZAMLAZZ_AGENT_KEY)}</szamlaagentkulcs>
    <eszamla>true</eszamla>
    <szamlaLetoltes>false</szamlaLetoltes>
    <valaszVerzio>2</valaszVerzio>
  </beallitasok>
  <fejlec>
    <keltDatum>${date}</keltDatum>
    <teljesitesDatum>${date}</teljesitesDatum>
    <fizetesiHataridoDatum>${date}</fizetesiHataridoDatum>
    <fizmod>${escapeXml(paymentLabel(input.paymentMode))}</fizmod>
    <penznem>HUF</penznem>
    <szamlaNyelve>hu</szamlaNyelve>
    <rendelesSzam>${input.orderId}</rendelesSzam>
    <fizetve>true</fizetve>
  </fejlec>
  <elado></elado>
  <vevo>
    <nev>${escapeXml(customerName)}</nev>
    <irsz>${escapeXml(input.customerPostcode ?? "")}</irsz>
    <telepules>${escapeXml(input.customerCity ?? "")}</telepules>
    <cim>${escapeXml(input.customerAddress ?? "")}</cim>
    <email>${escapeXml(input.customerEmail)}</email>
    <adoalany>${input.isCompany ? 1 : -1}</adoalany>${
      taxId ? `\n    <adoszam>${escapeXml(taxId)}</adoszam>` : ""
    }
  </vevo>
  <tetelek>${input.lines
    .map((line) => renderLine(line, input.isCompany))
    .join("")}
  </tetelek>
</xmlszamla>`;
}

function extractTag(xml: string, tag: string): string | null {
  const match = xml.match(new RegExp(`<${tag}>([\\s\\S]*?)<\\/${tag}>`));
  return match ? match[1].trim() : null;
}

export function parseInvoiceResponse(xml: string): InvoiceResult {
  const success = extractTag(xml, "sikeres")?.toLowerCase() === "true";
  const invoiceNumber = extractTag(xml, "szamlaszam");

  if (success && invoiceNumber) {
    return { success: true, invoiceNumber };
  }

  return {
    success: false,
    errorCode: extractTag(xml, "hibakod"),
    message: extractTag(xml, "hibauzenet") ?? "Ismeretlen számlázási hiba",
  };
}

export async function issueInvoice(
  input: InvoiceInput,
): Promise<InvoiceResult> {
  const formData = new FormData();
  formData.append(
    "action-xmlagentxmlfile",
    new Blob([buildInvoiceXml(input)], { type: "application/xml" }),
    "szamla.xml",
  );

  const response = await fetch(SZAMLAZZ_AGENT_URL, {
    method: "POST",
    body: formData,
    cache: "no-store",
  });

  if (!response.ok) {
    return {
      success: false,
      errorCode: String(response.status),
      message: `Számlázz.hu HTTP ${response.status}`,
    };
  }

  const result = parseInvoiceResponse(await response.text());

  if (result.success && !result.invoiceNumber) {
    const headerNumber = response.headers.get("szlahu_szamlaszam");
    if (headerNumber) {
      return { success: true, invoiceNumber: headerNumber };
    }
  }

  return result;
}

export function getMaxInvoiceAttempts(): number {
  return MAX_INVOICE_ATTEMPTS;
}
