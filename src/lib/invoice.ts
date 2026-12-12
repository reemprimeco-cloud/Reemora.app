/** Invoice and participants-statement logic. Pure and dependency-free so it
 *  is shared by the admin pages and the CSV export, and easy to test. */

export interface InvoicePayment {
  id: string;
  method: string;
  status: string;
  amount: number;
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
  /** UPayments invoice id (from the /charge call). */
  gateway_invoice_id: string | null;
  /** UPayments track id (set once the payment is checked). */
  gateway_track_id: string | null;
  /** UPayments payment id, read from the stored gateway response. */
  gateway_payment_id: string | null;
}

export interface InvoiceRegistration {
  id: string;
  invoice_no: number;
  full_name: string;
  email: string;
  phone: string;
  seats: number;
  amount: number;
  discount_amount: number;
  currency: string;
  status: string;
  payment_plan: string;
  created_at: string;
}

export type PaymentState = "paid" | "partial" | "unpaid" | "free" | "refunded" | "cancelled";

const EPS = 0.0005;

/** Dates are shown in Kuwait time, not the server's (UTC): a payment at
 *  22:30 UTC belongs to the next day in Kuwait. */
export function kuwaitDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-GB", { timeZone: "Asia/Kuwait", day: "2-digit", month: "short", year: "numeric" });
}

/** YYYY-MM-DD in Kuwait time, for spreadsheets. */
export function kuwaitIsoDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-CA", { timeZone: "Asia/Kuwait" });
}

export function formatInvoiceNo(n: number): string {
  return `INV-${String(Math.max(0, Math.floor(n))).padStart(6, "0")}`;
}

function round3(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** Money actually received. UPayments payments count when marked paid. A
 *  WhatsApp-manual registration never gets its payment row updated (staff
 *  just confirm the registration), so a confirmed one counts as paid in full. */
export function paidAmount(reg: Pick<InvoiceRegistration, "amount" | "status">, payments: InvoicePayment[]): number {
  const paid = payments.filter((p) => p.status === "paid").reduce((sum, p) => sum + Number(p.amount), 0);
  if (paid > 0) return round3(paid);
  const manual = payments.some((p) => p.method === "whatsapp_manual");
  if (manual && reg.status === "confirmed") return round3(Number(reg.amount));
  return 0;
}

export function paymentState(reg: Pick<InvoiceRegistration, "amount" | "status">, paid: number): PaymentState {
  if (reg.status === "refunded") return "refunded";
  if (reg.status === "cancelled") return "cancelled";
  if (Number(reg.amount) <= 0) return "free";
  if (paid >= Number(reg.amount) - EPS) return "paid";
  if (paid > 0) return "partial";
  return "unpaid";
}

export const STATE_LABEL: Record<PaymentState, { en: string; ar: string }> = {
  paid: { en: "Paid", ar: "مدفوعة" },
  partial: { en: "Partially paid", ar: "مدفوعة جزئياً" },
  unpaid: { en: "Unpaid", ar: "غير مدفوعة" },
  free: { en: "Free", ar: "مجانية" },
  refunded: { en: "Refunded", ar: "مستردة" },
  cancelled: { en: "Cancelled", ar: "ملغاة" },
};

export function methodLabel(method: string): { en: string; ar: string } {
  if (method === "upayment") return { en: "UPayments (online)", ar: "يو بيمنتس (أونلاين)" };
  if (method === "whatsapp_manual") return { en: "Manual (WhatsApp)", ar: "يدوي (واتساب)" };
  if (method === "free") return { en: "Free", ar: "مجاني" };
  return { en: method, ar: method };
}

/** The paid payments, oldest first (the rows shown as payment lines). */
export function paidPayments(payments: InvoicePayment[]): InvoicePayment[] {
  return payments.filter((p) => p.status === "paid").sort((a, b) => (a.paid_at ?? a.created_at).localeCompare(b.paid_at ?? b.created_at));
}

/** Date to show for a registration: when it was paid, else when it was made. */
export function documentDate(reg: Pick<InvoiceRegistration, "created_at">, payments: InvoicePayment[]): string {
  const paid = paidPayments(payments);
  const last = paid[paid.length - 1];
  return last?.paid_at ?? reg.created_at;
}

/** One reference to quote for a registration: payment id, else track id, else invoice id. */
export function gatewayReference(payments: InvoicePayment[]): string {
  for (const p of [...paidPayments(payments), ...payments]) {
    const ref = p.gateway_payment_id || p.gateway_track_id || p.gateway_invoice_id;
    if (ref) return ref;
  }
  return "";
}

/** Reads UPayments' payment_id out of stored gateway responses (newest first). */
export function gatewayPaymentIdOf(rawResponses: unknown[]): string | null {
  for (const raw of rawResponses) {
    if (raw && typeof raw === "object") {
      const id = (raw as Record<string, unknown>).payment_id;
      if (typeof id === "string" && id.trim()) return id.trim();
    }
  }
  return null;
}

/** Price lines for an invoice. `amount` is what the customer pays after the
 *  multi-seat discount, so subtotal = amount + discount and the unit price
 *  is the subtotal split across seats. */
export function invoiceTotals(reg: Pick<InvoiceRegistration, "amount" | "discount_amount" | "seats">) {
  const total = round3(Number(reg.amount));
  const discount = round3(Number(reg.discount_amount) || 0);
  const subtotal = round3(total + discount);
  const seats = Math.max(1, reg.seats || 1);
  return { seats, unitPrice: round3(subtotal / seats), subtotal, discount, total };
}

export interface StatementRow {
  invoiceNo: number;
  name: string;
  email: string;
  phone: string;
  courseTitle: string;
  courseTitleAr: string;
  courseStart: string | null;
  seats: number;
  /** ISO date-time the row is dated by (paid date, else registration date). */
  date: string;
  method: string;
  reference: string;
  invoiceRef: string;
  trackRef: string;
  paymentRef: string;
  currency: string;
  total: number;
  paid: number;
  state: PaymentState;
}

export function buildStatementRow(
  reg: InvoiceRegistration,
  payments: InvoicePayment[],
  course: { title: string; title_ar: string | null; start_date: string | null }
): StatementRow {
  const paid = paidAmount(reg, payments);
  const first = paidPayments(payments)[0] ?? payments[0];
  return {
    invoiceNo: reg.invoice_no,
    name: reg.full_name,
    email: reg.email,
    phone: reg.phone,
    courseTitle: course.title,
    courseTitleAr: course.title_ar ?? "",
    courseStart: course.start_date,
    seats: reg.seats,
    date: documentDate(reg, payments),
    method: first?.method ?? "",
    reference: gatewayReference(payments),
    invoiceRef: payments.map((p) => p.gateway_invoice_id).find(Boolean) ?? "",
    trackRef: payments.map((p) => p.gateway_track_id).find(Boolean) ?? "",
    paymentRef: payments.map((p) => p.gateway_payment_id).find(Boolean) ?? "",
    currency: reg.currency,
    total: round3(Number(reg.amount)),
    paid,
    state: paymentState(reg, paid),
  };
}

/** Rows that count as money received (paid in full or part, or free). */
export function isSettled(row: StatementRow): boolean {
  return row.state === "paid" || row.state === "partial" || row.state === "free";
}

export function statementTotals(rows: StatementRow[]) {
  const paid = round3(rows.reduce((s, r) => s + r.paid, 0));
  const total = round3(rows.reduce((s, r) => s + r.total, 0));
  return { count: rows.length, seats: rows.reduce((s, r) => s + r.seats, 0), paid, total, balance: round3(Math.max(0, total - paid)) };
}

/** Stops spreadsheet formula injection from names typed on the public form. */
function csvCell(value: string | number): string {
  let s = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** CSV for Excel/Sheets. Starts with a BOM so Arabic names open correctly. */
export function statementToCsv(rows: StatementRow[]): string {
  const header = [
    "Invoice No",
    "Participant",
    "Email",
    "Phone",
    "Course",
    "Course (AR)",
    "Course start",
    "Seats",
    "Date",
    "Method",
    "UPayments invoice ID",
    "UPayments track ID",
    "UPayments payment ID",
    "Currency",
    "Total",
    "Paid",
    "Balance",
    "Status",
  ];
  const lines = rows.map((r) =>
    [
      formatInvoiceNo(r.invoiceNo),
      r.name,
      r.email,
      r.phone,
      r.courseTitle,
      r.courseTitleAr,
      r.courseStart ?? "",
      r.seats,
      kuwaitIsoDate(r.date),
      methodLabel(r.method).en,
      r.invoiceRef,
      r.trackRef,
      r.paymentRef,
      r.currency,
      r.total.toFixed(3),
      r.paid.toFixed(3),
      Math.max(0, round3(r.total - r.paid)).toFixed(3),
      STATE_LABEL[r.state].en,
    ]
      .map(csvCell)
      .join(",")
  );
  return "﻿" + [header.map(csvCell).join(","), ...lines].join("\r\n") + "\r\n";
}
