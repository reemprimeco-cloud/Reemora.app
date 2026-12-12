import { formatDate, formatMoney } from "@/lib/utils";
import type { InvoiceRecord } from "@/lib/data/invoices";
import {
  STATE_LABEL,
  documentDate,
  formatInvoiceNo,
  invoiceTotals,
  kuwaitDate,
  methodLabel,
  paidAmount,
  paidPayments,
  paymentState,
  type PaymentState,
} from "@/lib/invoice";

const STATE_STYLE: Record<PaymentState, string> = {
  paid: "bg-green-100 text-green-800",
  free: "bg-green-100 text-green-800",
  partial: "bg-amber-100 text-amber-800",
  unpaid: "bg-slate-200 text-slate-700",
  refunded: "bg-red-100 text-red-700",
  cancelled: "bg-red-100 text-red-700",
};

/** English label with its Arabic twin beside it. */
function Bi({ en, ar }: { en: string; ar: string }) {
  return (
    <>
      {en} <span className="text-slate-400">·</span> <bdi dir="rtl">{ar}</bdi>
    </>
  );
}

const label = "text-[11px] font-bold uppercase tracking-wide text-slate-500";

export interface InvoiceSettings {
  site_name: string;
  address: string;
  contact_phone: string;
  contact_email: string;
}

/** The printable invoice sheet: white paper in both themes, A4 when printed. */
export function InvoiceDocument({ record, settings }: { record: InvoiceRecord; settings: InvoiceSettings }) {
  const { registration: reg, payments, attendees, course } = record;
  const totals = invoiceTotals(reg);
  const paid = paidAmount(reg, payments);
  const state = paymentState(reg, paid);
  const balance = state === "refunded" || state === "cancelled" ? 0 : Math.max(0, Math.round((totals.total - paid) * 1000) / 1000);
  const invoiceNo = formatInvoiceNo(reg.invoice_no);
  const issued = kuwaitDate(documentDate(reg, payments));
  const lines = paidPayments(payments).length ? paidPayments(payments) : payments;

  return (
  <article className="print-exact mx-auto max-w-[820px] rounded-2xl bg-white p-6 text-[13px] leading-relaxed text-slate-900 shadow-sm sm:p-10 print:max-w-none print:rounded-none print:p-0 print:shadow-none">
    <header className="flex flex-wrap items-start justify-between gap-6 border-b-2 border-[#1d3f78] pb-6">
      <div className="flex items-start gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/logo.png" alt="Reemora" className="h-12 w-auto" />
        <div>
          <p className="text-base font-bold">{settings.site_name || "Reemora"}</p>
          {settings.address && <p className="text-slate-600">{settings.address}</p>}
          <p className="text-slate-600" dir="ltr">
            {[settings.contact_phone, settings.contact_email].filter(Boolean).join(" · ")}
          </p>
        </div>
      </div>
      <div className="text-end">
        <p className="text-2xl font-extrabold tracking-tight text-[#1d3f78]">
          <Bi en="Invoice" ar="فاتورة" />
        </p>
        <p className="mt-1 font-mono text-sm font-bold" dir="ltr">{invoiceNo}</p>
        <p className="text-slate-600">
          <Bi en="Date" ar="التاريخ" />: {issued}
        </p>
        <span className={`mt-2 inline-block rounded-full px-3 py-0.5 text-xs font-bold ${STATE_STYLE[state]}`}>
          {STATE_LABEL[state].en} · {STATE_LABEL[state].ar}
        </span>
      </div>
    </header>

    <section className="grid gap-6 py-6 sm:grid-cols-2">
      <div>
        <p className={label}><Bi en="Billed to" ar="صادرة إلى" /></p>
        <p className="mt-1 text-base font-bold">{reg.full_name}</p>
        <p className="text-slate-600">{reg.email}</p>
        <p className="text-slate-600" dir="ltr">{reg.phone}</p>
        {attendees.length > 1 && (
          <div className="mt-2">
            <p className={label}><Bi en="Attendees" ar="الحاضرون" /></p>
            <ul className="mt-0.5 list-inside list-disc text-slate-700">
              {attendees.map((a, i) => (
                <li key={i}>{a.full_name}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div>
        <p className={label}><Bi en="Course" ar="الدورة" /></p>
        <p className="mt-1 text-base font-bold">{course.title}</p>
        {course.title_ar && <p className="font-semibold" dir="rtl">{course.title_ar}</p>}
        <p className="text-slate-600">
          {course.start_date ? formatDate(course.start_date) : "TBA"}
          {course.end_date && course.end_date !== course.start_date ? ` – ${formatDate(course.end_date)}` : ""}
        </p>
        {(course.session_days || course.session_time) && (
          <p className="text-slate-600">{[course.session_days, course.session_time].filter(Boolean).join(" · ")}</p>
        )}
        {course.location && <p className="text-slate-600">{course.location}</p>}
      </div>
    </section>

    <table className="w-full border-collapse">
      <thead>
        <tr className="bg-slate-100 text-start text-[11px] font-bold uppercase tracking-wide text-slate-600">
          <th className="px-3 py-2 text-start"><Bi en="Description" ar="البيان" /></th>
          <th className="px-3 py-2 text-end"><Bi en="Seats" ar="المقاعد" /></th>
          <th className="px-3 py-2 text-end"><Bi en="Unit price" ar="سعر المقعد" /></th>
          <th className="px-3 py-2 text-end"><Bi en="Amount" ar="المبلغ" /></th>
        </tr>
      </thead>
      <tbody>
        <tr className="border-b border-slate-200">
          <td className="px-3 py-3">{course.title}</td>
          <td className="px-3 py-3 text-end">{totals.seats}</td>
          <td className="px-3 py-3 text-end" dir="ltr">{formatMoney(totals.unitPrice, reg.currency)}</td>
          <td className="px-3 py-3 text-end" dir="ltr">{formatMoney(totals.subtotal, reg.currency)}</td>
        </tr>
      </tbody>
    </table>
    <div className="ms-auto mt-3 w-full max-w-[320px] space-y-1">
      {totals.discount > 0 && (
        <div className="flex justify-between text-green-700">
          <span><Bi en="Discount" ar="الخصم" /></span>
          <span dir="ltr">− {formatMoney(totals.discount, reg.currency)}</span>
        </div>
      )}
      <div className="flex justify-between border-t border-slate-300 pt-1 text-base font-bold">
        <span><Bi en="Total" ar="الإجمالي" /></span>
        <span dir="ltr">{formatMoney(totals.total, reg.currency)}</span>
      </div>
      <div className="flex justify-between">
        <span><Bi en="Paid" ar="المدفوع" /></span>
        <span dir="ltr">{formatMoney(paid, reg.currency)}</span>
      </div>
      <div className="flex justify-between font-bold">
        <span><Bi en="Balance due" ar="المتبقي" /></span>
        <span dir="ltr">{formatMoney(balance, reg.currency)}</span>
      </div>
    </div>

    <section className="mt-8">
      <p className={label}><Bi en="Payment details" ar="بيانات الدفع" /></p>
      <table className="mt-2 w-full border-collapse">
        <thead>
          <tr className="bg-slate-100 text-[11px] font-bold uppercase tracking-wide text-slate-600">
            <th className="px-3 py-2 text-start"><Bi en="Date" ar="التاريخ" /></th>
            <th className="px-3 py-2 text-start"><Bi en="Method" ar="الطريقة" /></th>
            <th className="px-3 py-2 text-start">UPayments IDs</th>
            <th className="px-3 py-2 text-end"><Bi en="Amount" ar="المبلغ" /></th>
          </tr>
        </thead>
        <tbody>
          {lines.length ? (
            lines.map((p) => {
              const m = methodLabel(p.method);
              return (
                <tr key={p.id} className="border-b border-slate-200 align-top">
                  <td className="px-3 py-2.5">{kuwaitDate(p.paid_at ?? p.created_at)}</td>
                  <td className="px-3 py-2.5">
                    {m.en} · <bdi dir="rtl">{m.ar}</bdi>
                    <span className="block text-xs text-slate-500">{p.status}</span>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-xs leading-5" dir="ltr">
                    {p.gateway_invoice_id && <span className="block">Invoice: {p.gateway_invoice_id}</span>}
                    {p.gateway_track_id && <span className="block">Track: {p.gateway_track_id}</span>}
                    {p.gateway_payment_id && <span className="block">Payment: {p.gateway_payment_id}</span>}
                    {!p.gateway_invoice_id && !p.gateway_track_id && !p.gateway_payment_id && <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-3 py-2.5 text-end" dir="ltr">{formatMoney(p.amount, reg.currency)}</td>
                </tr>
              );
            })
          ) : (
            <tr>
              <td colSpan={4} className="px-3 py-4 text-center text-slate-500">No payment recorded yet.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>

    <footer className="mt-10 border-t border-slate-200 pt-4 text-center text-xs text-slate-500">
      <p className="font-semibold text-slate-700">شكراً لتسجيلك · Thank you for registering</p>
      <p>This invoice was generated by the Reemora system and is valid without a signature. · فاتورة صادرة إلكترونياً ولا تحتاج إلى توقيع.</p>
    </footer>
  </article>
  );
}
