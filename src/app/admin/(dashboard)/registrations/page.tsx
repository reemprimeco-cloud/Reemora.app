import type { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/data/seed-courses";
import { reconcilePendingUPayments } from "@/lib/payment-reconciliation";
import { RegistrationsTable, type RegistrationRow } from "@/components/admin/registrations-table";
import type { RegistrationStatus, PaymentPlan } from "@/lib/types";
import { getWebsiteSettings } from "@/lib/data/settings";

export const metadata: Metadata = { title: "Registrations" };
export const dynamic = "force-dynamic";

interface DbPayment {
  id: string;
  method: string;
  amount: number;
  status: string;
  due_date: string | null;
}

interface DbRow {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  seats: number;
  amount: number;
  currency: string;
  status: RegistrationStatus;
  payment_plan: PaymentPlan;
  created_at: string;
  course_schedule_id: string;
  course_schedule:
    | { start_date: string | null; courses: { title: string } | { title: string }[] | null }
    | { start_date: string | null; courses: { title: string } | { title: string }[] | null }[]
    | null;
  payments: DbPayment | DbPayment[] | null;
}

function courseTitleOf(r: DbRow): string {
  const sched = Array.isArray(r.course_schedule) ? r.course_schedule[0] : r.course_schedule;
  const courses = sched?.courses;
  const course = Array.isArray(courses) ? courses[0] : courses;
  return course?.title ?? "—";
}

function startDateOf(r: DbRow): string | null {
  const sched = Array.isArray(r.course_schedule) ? r.course_schedule[0] : r.course_schedule;
  return sched?.start_date ?? null;
}

function paymentsOf(r: DbRow): DbPayment[] {
  return Array.isArray(r.payments) ? r.payments : r.payments ? [r.payments] : [];
}

/** The first installment (due_date null) — for a full payment this is the
 *  only row; for a split plan it's the one charged at checkout. */
function paymentMethodOf(r: DbRow): string | null {
  const payments = paymentsOf(r);
  return payments.find((p) => p.due_date === null)?.method ?? payments[0]?.method ?? null;
}

/** The deferred second half of a split plan, if any. */
function secondInstallmentOf(r: DbRow): RegistrationRow["second_installment"] {
  if (r.payment_plan !== "split_50_50") return null;
  const second = paymentsOf(r).find((p) => p.due_date !== null);
  if (!second) return null;
  return { id: second.id, amount: second.amount, status: second.status, due_date: second.due_date };
}

export default async function AdminRegistrationsPage({ searchParams }: { searchParams: Promise<{ course?: string }> }) {
  const { course: initialCourseId } = await searchParams;
  let rows: RegistrationRow[] = [];
  let pastScheduleIds: string[] = [];
  const settings = await getWebsiteSettings();

  if (isSupabaseConfigured) {
    // Ask UPayments directly about anything still pending before rendering.
    // UPayments' return redirect and notification webhook have both been
    // observed failing to arrive in production, which left genuinely paid
    // registrations stuck on "pending"; this makes opening the page enough
    // to settle them.
    await reconcilePendingUPayments();

    const supabase = await createClient();
    const { data } = await supabase
      .from("registrations")
      .select(
        "id, full_name, email, phone, seats, amount, currency, status, payment_plan, created_at, course_schedule_id, course_schedule(start_date, courses(title)), payments(id, method, amount, status, due_date)"
      )
      .order("created_at", { ascending: false });
    const raw = (data as unknown as DbRow[]) ?? [];
    // Finished runs are tucked away on the page: Completed/Cancelled cohorts,
    // and cohorts archived with no registration made after the archive.
    const scheduleIds = [...new Set(raw.map((r) => r.course_schedule_id))];
    if (scheduleIds.length) {
      const [{ data: schedStatus }, { data: archived }] = await Promise.all([
        supabase.from("course_schedule").select("id, status").in("id", scheduleIds),
        supabase.from("course_archive").select("course_schedule_id, archived_at").in("course_schedule_id", scheduleIds),
      ]);
      const latestReg = new Map<string, string>();
      for (const r of raw) {
        if ((latestReg.get(r.course_schedule_id) ?? "") < r.created_at) latestReg.set(r.course_schedule_id, r.created_at);
      }
      const archivedAt = new Map<string, string>();
      for (const a of archived ?? []) {
        if (a.course_schedule_id && (archivedAt.get(a.course_schedule_id) ?? "") < a.archived_at) archivedAt.set(a.course_schedule_id, a.archived_at);
      }
      const ended = new Set((schedStatus ?? []).filter((x) => x.status === "completed" || x.status === "cancelled").map((x) => x.id));
      pastScheduleIds = scheduleIds.filter((id) => {
        const a = archivedAt.get(id);
        return ended.has(id) || (a !== undefined && a >= (latestReg.get(id) ?? ""));
      });
    }
    rows = raw.map((r) => ({
      id: r.id,
      full_name: r.full_name,
      email: r.email,
      phone: r.phone,
      seats: r.seats,
      amount: r.amount,
      currency: r.currency,
      status: r.status,
      created_at: r.created_at,
      course_title: courseTitleOf(r),
      start_date: startDateOf(r),
      course_schedule_id: r.course_schedule_id,
      payment_method: paymentMethodOf(r),
      payment_plan: r.payment_plan,
      second_installment: secondInstallmentOf(r),
    }));
  }

  return (
    <div>
      <h1 className="mb-2 text-2xl font-bold">Registrations</h1>
      <details className="group mb-5 max-w-2xl text-sm text-ink-soft">
        <summary className="inline-flex min-h-[36px] cursor-pointer list-none items-center gap-1.5 rounded-full border border-border-c px-3 text-xs font-semibold text-ink-soft transition hover:border-blue-400 hover:text-blue-600 [&::-webkit-details-marker]:hidden">
          <span aria-hidden="true" className="transition-transform group-open:rotate-90">›</span> How statuses work
        </summary>
        <p className="mt-3">
        Each course has its own list: pick it above the table to see, contact or print only its participants. Use the status dropdown on each row to move a registration through Pending → Accepted → Cancelled / Refunded / No-show / Waitlist. For UPayments registrations, status is a label only — seats are freed/reserved automatically by the payment webhook. For WhatsApp (manual) registrations, moving to Accepted reserves a seat and moving away from it releases the seat back, since there&apos;s no webhook to do that for you. For a split-payment registration where the student withdraws after paying the first half, use <strong>Waive</strong> next to the 2nd installment to stop chasing the remaining half — it won&apos;t be charged and the reminder job will skip it.
        </p>
      </details>
      <RegistrationsTable initialRows={rows} adminEmail={settings.contact_email} initialCourseId={initialCourseId} pastScheduleIds={pastScheduleIds} />
    </div>
  );
}
