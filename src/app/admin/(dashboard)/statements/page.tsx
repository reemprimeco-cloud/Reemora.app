import type { Metadata } from "next";
import { isSupabaseConfigured } from "@/lib/data/seed-courses";
import { loadInvoiceRecords } from "@/lib/data/invoices";
import { getWebsiteSettings } from "@/lib/data/settings";
import { buildStatementRow } from "@/lib/invoice";
import { StatementManager, type StatementEntry, type StatementCohort } from "@/components/admin/statement-manager";

export const metadata: Metadata = { title: "Invoices & Statements" };
export const dynamic = "force-dynamic";

export default async function AdminStatementsPage({ searchParams }: { searchParams: Promise<{ schedule?: string }> }) {
  const { schedule } = await searchParams;
  let entries: StatementEntry[] = [];
  const cohorts = new Map<string, StatementCohort>();
  const settings = await getWebsiteSettings();

  if (isSupabaseConfigured) {
    const records = await loadInvoiceRecords();
    entries = records.map((r) => ({
      ...buildStatementRow(r.registration, r.payments, r.course),
      registrationId: r.registration.id,
      scheduleId: r.scheduleId,
      registrationStatus: r.registration.status,
    }));
    for (const r of records) {
      const c = cohorts.get(r.scheduleId);
      if (c) c.count += 1;
      else cohorts.set(r.scheduleId, { id: r.scheduleId, title: r.course.title, startDate: r.course.start_date, count: 1 });
    }
  }

  const cohortList = [...cohorts.values()].sort((a, b) => (b.startDate ?? "").localeCompare(a.startDate ?? ""));

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold print:hidden">Invoices &amp; Statements</h1>
      <p className="mb-6 max-w-2xl text-sm text-ink-soft print:hidden">
        A statement of everyone registered for a course: name, date, amount paid and the UPayments reference. Export it as
        PDF or CSV. Open any row&apos;s invoice for a printable invoice with the payment details.
      </p>
      <StatementManager
        entries={entries}
        cohorts={cohortList}
        initialScheduleId={schedule && cohorts.has(schedule) ? schedule : "all"}
        companyName={settings.site_name || "Reemora"}
      />
    </div>
  );
}
