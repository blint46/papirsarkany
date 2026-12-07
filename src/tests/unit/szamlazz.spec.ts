import { afterEach, expect, test, vi } from "vitest";

vi.mock("~/lib/env", () => ({
  env: {
    SZAMLAZZ_AGENT_KEY: "agent-key-mock",
  },
}));

import {
  buildInvoiceXml,
  issueInvoice,
  parseInvoiceResponse,
} from "~/lib/szamlazz";

afterEach(() => {
  vi.unstubAllGlobals();
});

const baseInput = {
  orderId: 7,
  isCompany: false,
  companyName: null,
  taxId: null,
  customerName: "Kulka János",
  customerEmail: "buyer@example.com",
  customerPostcode: "1025",
  customerCity: "Budapest",
  customerAddress: "Felső Zöldmáli út 13.",
  paymentMode: "OnlineCard",
  lines: [{ name: "Sárkány & zsinór", quantity: 1, grossTotal: 12700 }],
};

test("private invoice XML uses adoalany -1 and the Agent buyer tags", () => {
  const xml = buildInvoiceXml(baseInput);

  expect(xml).toContain("<adoalany>-1</adoalany>");
  expect(xml).toContain("<irsz>1025</irsz>");
  expect(xml).toContain("<telepules>Budapest</telepules>");
  expect(xml).toContain("<cim>Felső Zöldmáli út 13.</cim>");
  expect(xml).toContain("Sárkány &amp; zsinór");
  expect(xml).toContain("<nettoErtek>10000</nettoErtek>");
  expect(xml).toContain("<afaErtek>2700</afaErtek>");
  expect(xml).toContain("<eszamla>true</eszamla>");
  expect(xml).not.toContain("<adoszam>");
});

test("company invoice XML records adoszam and adoalany 1", () => {
  const xml = buildInvoiceXml({
    ...baseInput,
    isCompany: true,
    companyName: "Teszt Kft.",
    taxId: "12345678-1-23",
  });

  expect(xml).toContain("<nev>Teszt Kft.</nev>");
  expect(xml).toContain("<adoalany>1</adoalany>");
  expect(xml).toContain("<adoszam>12345678-1-23</adoszam>");
});

test("Agent response v2 is parsed into an invoice number or error", () => {
  expect(
    parseInvoiceResponse(
      '<?xml version="1.0"?><xmlszamlavalasz><sikeres>true</sikeres><szamlaszam>2026-1</szamlaszam></xmlszamlavalasz>',
    ),
  ).toEqual({ success: true, invoiceNumber: "2026-1" });

  expect(
    parseInvoiceResponse(
      "<xmlszamlavalasz><sikeres>false</sikeres><hibakod>491</hibakod><hibauzenet>KATA</hibauzenet></xmlszamlavalasz>",
    ),
  ).toEqual({ success: false, errorCode: "491", message: "KATA" });
});

test("issueInvoice posts multipart XML and handles a mocked response", async () => {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    headers: new Headers(),
    text: async () =>
      "<xmlszamlavalasz><sikeres>true</sikeres><szamlaszam>2026-2</szamlaszam></xmlszamlavalasz>",
  });
  vi.stubGlobal("fetch", fetchMock);

  const result = await issueInvoice(baseInput);

  expect(result).toEqual({ success: true, invoiceNumber: "2026-2" });
  expect(fetchMock).toHaveBeenCalledOnce();

  const [url, init] = fetchMock.mock.calls[0];
  expect(url).toBe("https://www.szamlazz.hu/szamla/");
  expect(init.method).toBe("POST");
  expect(init.body).toBeInstanceOf(FormData);
});
