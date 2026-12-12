"use client";

import * as React from "react";
import Link from "next/link";
import { Download, FileText } from "lucide-react";
import { formatDate, formatMoney } from "@/lib/utils";
import { PrintButton } from "@/components/admin/print-button";
import {
  STATE_LABEL,
  formatInvoiceNo,
  isSettled,
  kuwaitDate,
  methodLabel,
  statementToCsv,
  statementTotals,
  type PaymentState,
  type StatementRow,
} from "@/lib/invoice";

export type StatementEntry = StatementRow & {
  registrationId: string;
  scheduleId: string;
  registrationStatus: string;
};

export interface StatementCohort {
  id: string;
  title: string;
  startDate: string | null;
  count: number;
}

const STATE_STYLE: Record<PaymentState, string> = {
  paid: "bg-green-100 text-green-800",
  free: "bg-green-100 text-green-800",
  partial: "bg-amber-100 text-amber-800",
  unpaid: "bg-slate-200 text-slate-700",
  refunded: "bg-red-100 text-red-700",
  cancelled: "bg-red-100 text-red-700",
};

function Th({ en, ar, end }: { en: string; ar: string; end?: boolean }) {
  return (
    <th className={`px-3 py-2 ${end ? "text-end" : "text-start"}`}>
      {en}
      <bdi dir="rtl" className={`block text-[10px] font-semibold normal-case tracking-normal text-slate-500 ${end ? "text-right" : "text-left"}`}>{ar}</bdi>
    </th>
  );
}

function slug(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "statement";
}

export function StatementManager({
  entries,
  cohorts,
  initialScheduleId,
  companyName,
}: {
  entries: StatementEntry[];
  cohorts: StatementCohort[];
  initialScheduleId: string;
  companyName: string;
}) {
  const [scheduleId, setScheduleId] = React.useState(initialScheduleId);
  const [includeUnpaid, setIncludeUnpaid] = React.useState(false);

  const cohort = cohorts.find((c) => c.id === scheduleId) ?? null;
  const rows = React.useMemo(
    () =>
      entries
        .filter((e) => (scheduleId === "all" || e.scheduleId === scheduleId) && (includeUnpaid || isSettled(e)))
        .sort((a, b) => a.date.localeCompare(b.date) || a.invoiceNo - b.invoiceNo),
    [entries, scheduleId, includeUnpaid]
  );
  const totals = statementTotals(rows);
  const currency = rows[0]?.currency ?? "KWD";
  const generated = kuwaitDate(new Date().toISOString());
  const scopeTitle = cohort ? cohort.title : "All courses";
  const scopeDate = cohort?.startDate ? formatDate(cohort.startDate) : "";
  const fileBase = `statement-${slug(scopeTitle)}${cohort?.startDate ? `-${cohort.startDate}` : ""}`;

  function downloadCsv() {
    const blob = new Blob([statementToCsv(rows)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${fileBase}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-end gap-3 rounded-2xl border border-border-c bg-surface-alt p-4 print:hidden">
        <div>
          <label htmlFor="statement-course" className="mb-1.5 block text-xs font-bold uppercase tracking-wide text-ink-soft">
            Course run
          </label>
          <select
            id="statement-course"
            value={scheduleId}
            onChange={(e) => setScheduleId(e.target.value)}
            className="min-h-[38px] min-w-[280px] rounded-lg border border-border-c bg-surface px-3 py-2 text-sm font-semibold text-foreground outline-none transition focus:border-blue-400 focus:ring-2 focus:ring-blue-400/20"
          >
            <option value="all">All courses</option>
            {cohorts.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title} — {c.startDate ? formatDate(c.startDate) : "no date"} ({c.count})
              </option>
            ))}
          </select>
        </div>
        <label className="flex min-h-[38px] items-center gap-2 text-sm text-ink-soft">
          <input type="checkbox" checked={includeUnpaid} onChange={(e) => setIncludeUnpaid(e.target.checked)} />
          Include unpaid / cancelled
        </label>
        <div className="ms-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={downloadCsv}
            disabled={!rows.length}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-border-c bg-surface px-4 py-2 text-sm font-semibold transition hover:border-blue-400 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={14} aria-hidden="true" /> Export CSV
          </button>
          <PrintButton title={`${fileBase}`} label="Export PDF" disabled={!rows.length} />
        </div>
      </div>

      <article className="print-exact mx-auto max-w-[1000px] rounded-2xl bg-white p-6 text-[13px] leading-relaxed text-slate-900 shadow-sm sm:p-8 print:max-w-none print:rounded-none print:p-0 print:shadow-none">
        <header className="flex flex-wrap items-start justify-between gap-4 border-b-2 border-[#1d3f78] pb-4">
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/logo.png" alt={companyName} className="h-10 w-auto" />
            <div>
              <p className="text-base font-bold">{companyName}</p>
              <p className="text-slate-600">
                {scopeTitle}
                {scopeDate ? ` — ${scopeDate}` : ""}
              </p>
            </div>
          </div>
          <div className="text-end">
            <p className="text-xl font-extrabold tracking-tight text-[#1d3f78]">
              Participants Statement <span className="text-slate-400">·</span> <bdi dir="rtl">كشف المشتركين</bdi>
            </p>
            <p className="text-slate-600">
              Generated {generated} <span className="text-slate-400">·</span> <bdi dir="rtl">بتاريخ</bdi>
            </p>
          </div>
        </header>

        <div className="mt-4 overflow-x-auto print:overflow-visible">
          <table className="w-full min-w-[760px] border-collapse print:min-w-0">
            <thead>
              <tr className="bg-slate-100 text-[11px] font-bold uppercase tracking-wide text-slate-600">
                <Th en="#" ar="" />
                <Th en="Participant" ar="المشترك" />
                {scheduleId === "all" && <Th en="Course" ar="الدورة" />}
                <Th en="Date" ar="التاريخ" />
                <Th en="Invoice" ar="الفاتورة" />
                <Th en="UPayments ref" ar="مرجع يو بيمنتس" />
                <Th en="Status" ar="الحالة" />
                <Th en="Paid" ar="المدفوع" end />
              </tr>
            </thead>
            <tbody>
              {rows.length ? (
                rows.map((r, i) => (
                  <tr key={r.registrationId} className="border-b border-slate-200 align-top">
                    <td className="px-3 py-2.5 text-slate-500">{i + 1}</td>
                    <td className="px-3 py-2.5">
                      <span className="font-semibold">{r.name}</span>
                      {r.seats > 1 && <span className="text-slate-500"> ×{r.seats}</span>}
                      <span className="block text-xs text-slate-500" dir="ltr">{r.phone}</span>
                    </td>
                    {scheduleId === "all" && (
                      <td className="px-3 py-2.5">
                        {r.courseTitle}
                        {r.courseStart && <span className="block text-xs text-slate-500">{formatDate(r.courseStart)}</span>}
                      </td>
                    )}
                    <td className="whitespace-nowrap px-3 py-2.5">{kuwaitDate(r.date)}</td>
                    <td className="px-3 py-2.5 font-mono text-xs">
                      <Link href={`/admin/invoices/${r.registrationId}`} className="inline-flex items-center gap-1 text-[#1d3f78] hover:underline print:no-underline" dir="ltr">
                        <FileText size={12} aria-hidden="true" className="print:hidden" />
                        {formatInvoiceNo(r.invoiceNo)}
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 font-mono text-xs break-all" dir="ltr">
                      {r.reference || <span className="text-slate-400">—</span>}
                      {r.method && r.method !== "upayment" && <span className="block font-sans text-slate-500">{methodLabel(r.method).en}</span>}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATE_STYLE[r.state]}`}>
                        {STATE_LABEL[r.state].en}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-end font-semibold" dir="ltr">{formatMoney(r.paid, r.currency)}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={scheduleId === "all" ? 8 : 7} className="px-3 py-10 text-center text-slate-500">
                    No {includeUnpaid ? "" : "paid "}registrations for this selection.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {rows.length > 0 && (
          <div className="ms-auto mt-4 w-full max-w-[340px] space-y-1">
            <div className="flex justify-between">
              <span>Participants <span className="text-slate-400">·</span> <bdi dir="rtl">المشتركون</bdi></span>
              <span>{totals.count}{totals.seats !== totals.count ? ` (${totals.seats} seats)` : ""}</span>
            </div>
            {totals.balance > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>Outstanding <span className="text-slate-400">·</span> <bdi dir="rtl">المتبقي</bdi></span>
                <span dir="ltr">{formatMoney(totals.balance, currency)}</span>
              </div>
            )}
            <div className="flex justify-between border-t-2 border-[#1d3f78] pt-1 text-base font-bold">
              <span>Total paid <span className="text-slate-400">·</span> <bdi dir="rtl">إجمالي المدفوع</bdi></span>
              <span dir="ltr">{formatMoney(totals.paid, currency)}</span>
            </div>
          </div>
        )}
      </article>
    </div>
  );
}
