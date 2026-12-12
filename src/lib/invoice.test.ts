import { describe, expect, it } from "vitest";
import {
  buildStatementRow,
  formatInvoiceNo,
  gatewayPaymentIdOf,
  invoiceTotals,
  kuwaitDate,
  kuwaitIsoDate,
  paidAmount,
  paymentState,
  statementToCsv,
  statementTotals,
  type InvoicePayment,
  type InvoiceRegistration,
} from "./invoice";

const reg = (over: Partial<InvoiceRegistration> = {}): InvoiceRegistration => ({
  id: "r1",
  invoice_no: 7,
  full_name: "Sara",
  email: "s@x.com",
  phone: "55512345",
  seats: 1,
  amount: 140,
  discount_amount: 0,
  currency: "KWD",
  status: "confirmed",
  payment_plan: "full",
  created_at: "2026-12-01T10:00:00Z",
  ...over,
});

const pay = (over: Partial<InvoicePayment> = {}): InvoicePayment => ({
  id: "p1",
  method: "upayment",
  status: "paid",
  amount: 140,
  due_date: null,
  paid_at: "2026-12-02T09:00:00Z",
  created_at: "2026-12-01T10:00:00Z",
  gateway_invoice_id: "inv-1",
  gateway_track_id: "trk-1",
  gateway_payment_id: "pay-1",
  ...over,
});

describe("invoice numbers and totals", () => {
  it("pads invoice numbers", () => {
    expect(formatInvoiceNo(7)).toBe("INV-000007");
    expect(formatInvoiceNo(1234567)).toBe("INV-1234567");
  });

  it("splits the multi-seat discount back out", () => {
    expect(invoiceTotals({ amount: 190, discount_amount: 10, seats: 2 })).toEqual({
      seats: 2,
      unitPrice: 100,
      subtotal: 200,
      discount: 10,
      total: 190,
    });
  });
});

describe("paid amount and state", () => {
  it("sums paid UPayments rows and ignores pending ones", () => {
    const payments = [pay({ amount: 70 }), pay({ id: "p2", status: "pending", amount: 70 })];
    expect(paidAmount(reg(), payments)).toBe(70);
    expect(paymentState(reg(), 70)).toBe("partial");
  });

  it("counts a confirmed WhatsApp-manual registration as paid", () => {
    const payments = [pay({ method: "whatsapp_manual", status: "pending" })];
    expect(paidAmount(reg({ status: "confirmed" }), payments)).toBe(140);
    expect(paidAmount(reg({ status: "pending" }), payments)).toBe(0);
  });

  it("derives paid, unpaid, free, refunded and cancelled", () => {
    expect(paymentState(reg(), 140)).toBe("paid");
    expect(paymentState(reg(), 0)).toBe("unpaid");
    expect(paymentState(reg({ amount: 0 }), 0)).toBe("free");
    expect(paymentState(reg({ status: "refunded" }), 140)).toBe("refunded");
    expect(paymentState(reg({ status: "cancelled" }), 0)).toBe("cancelled");
  });
});

describe("Kuwait dates", () => {
  it("rolls a late-evening UTC time into the next Kuwait day", () => {
    expect(kuwaitIsoDate("2026-12-01T22:30:00Z")).toBe("2026-12-02");
    expect(kuwaitDate("2026-12-01T22:30:00Z")).toBe("02 Dec 2026");
  });
});

describe("gateway references", () => {
  it("reads payment_id from stored responses", () => {
    expect(gatewayPaymentIdOf([null, { foo: 1 }, { payment_id: " 100123 " }])).toBe("100123");
    expect(gatewayPaymentIdOf([])).toBeNull();
  });
});

describe("statement", () => {
  const course = { title: "No-Code AI App", title_ar: "تطبيق بدون كود", start_date: "2026-12-22" };

  it("builds a row dated by the payment", () => {
    const row = buildStatementRow(reg(), [pay()], course);
    expect(row).toMatchObject({ invoiceNo: 7, paid: 140, state: "paid", reference: "pay-1", date: "2026-12-02T09:00:00Z" });
  });

  it("totals paid and balance", () => {
    const a = buildStatementRow(reg(), [pay()], course);
    const b = buildStatementRow(reg({ invoice_no: 8, amount: 100 }), [pay({ status: "pending", amount: 100 })], course);
    expect(statementTotals([a, b])).toEqual({ count: 2, seats: 2, paid: 140, total: 240, balance: 100 });
  });

  it("writes Excel-safe CSV with a BOM, quoting and formula guard", () => {
    const row = buildStatementRow(reg({ full_name: '=HYPERLINK("x"), Sara' }), [pay()], course);
    const csv = statementToCsv([row]);
    expect(csv.startsWith("﻿Invoice No,Participant")).toBe(true);
    expect(csv).toContain(`"'=HYPERLINK(""x""), Sara"`);
    expect(csv).toContain("INV-000007");
    expect(csv).toContain("140.000");
    expect(csv).toContain("تطبيق بدون كود");
  });
});
