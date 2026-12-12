import { createClient } from "@/lib/supabase/server";
import { gatewayPaymentIdOf, type InvoicePayment, type InvoiceRegistration } from "@/lib/invoice";

export interface InvoiceAttendee {
  full_name: string;
  email: string;
  phone: string;
}

export interface InvoiceRecord {
  registration: InvoiceRegistration;
  payments: InvoicePayment[];
  attendees: InvoiceAttendee[];
  scheduleId: string;
  course: {
    title: string;
    title_ar: string | null;
    start_date: string | null;
    end_date: string | null;
    session_days: string | null;
    session_time: string | null;
    location: string | null;
  };
}

interface DbPayment {
  id: string;
  method: string;
  status: string;
  amount: number;
  due_date: string | null;
  paid_at: string | null;
  created_at: string;
  gateway_invoice_id: string | null;
  gateway_track_id: string | null;
}

interface DbCourse {
  title: string;
  title_ar: string | null;
}

interface DbSchedule {
  start_date: string | null;
  end_date: string | null;
  session_days: string | null;
  session_time: string | null;
  location: string | null;
  courses: DbCourse | DbCourse[] | null;
}

interface DbRow extends InvoiceRegistration {
  course_schedule_id: string;
  attendees: unknown;
  course_schedule: DbSchedule | DbSchedule[] | null;
  payments: DbPayment | DbPayment[] | null;
}

const SELECT =
  "id, invoice_no, course_schedule_id, full_name, email, phone, seats, amount, discount_amount, currency, status, payment_plan, attendees, created_at, " +
  "course_schedule(start_date, end_date, session_days, session_time, location, courses(title, title_ar)), " +
  "payments(id, method, status, amount, due_date, paid_at, created_at, gateway_invoice_id, gateway_track_id)";

function one<T>(v: T | T[] | null): T | null {
  return Array.isArray(v) ? v[0] ?? null : v;
}

function attendeesOf(row: DbRow): InvoiceAttendee[] {
  if (!Array.isArray(row.attendees)) return [];
  return row.attendees
    .map((a) => {
      if (!a || typeof a !== "object") return null;
      const o = a as Record<string, unknown>;
      const full_name = typeof o.full_name === "string" ? o.full_name.trim() : "";
      if (!full_name) return null;
      return { full_name, email: typeof o.email === "string" ? o.email : "", phone: typeof o.phone === "string" ? o.phone : "" };
    })
    .filter((a): a is InvoiceAttendee => a !== null);
}

/** Loads registrations with their payments and UPayments references, as the
 *  signed-in admin (RLS limits this to admins). Pass registrationId for one. */
export async function loadInvoiceRecords(opts: { registrationId?: string } = {}): Promise<InvoiceRecord[]> {
  const supabase = await createClient();
  let query = supabase.from("registrations").select(SELECT).order("invoice_no", { ascending: true });
  if (opts.registrationId) query = query.eq("id", opts.registrationId);
  const { data } = await query;
  const rows = (data as unknown as DbRow[]) ?? [];

  // UPayments' payment_id is only in the stored gateway responses.
  const paymentIds = rows.flatMap((r) => (Array.isArray(r.payments) ? r.payments : r.payments ? [r.payments] : []).map((p) => p.id));
  const paymentRefs = new Map<string, string>();
  for (let i = 0; i < paymentIds.length; i += 100) {
    const chunk = paymentIds.slice(i, i + 100);
    const { data: txs } = await supabase
      .from("payment_transactions")
      .select("payment_id, raw_response, created_at")
      .in("payment_id", chunk)
      .in("event_type", ["callback", "webhook", "status_check"])
      .order("created_at", { ascending: false });
    const byPayment = new Map<string, unknown[]>();
    for (const t of txs ?? []) byPayment.set(t.payment_id, [...(byPayment.get(t.payment_id) ?? []), t.raw_response]);
    for (const [id, raws] of byPayment) {
      const ref = gatewayPaymentIdOf(raws);
      if (ref) paymentRefs.set(id, ref);
    }
  }

  return rows.map((r) => {
    const sched = one(r.course_schedule);
    const course = one(sched?.courses ?? null);
    const payments = (Array.isArray(r.payments) ? r.payments : r.payments ? [r.payments] : []).map((p) => ({
      ...p,
      gateway_payment_id: paymentRefs.get(p.id) ?? null,
    }));
    return {
      registration: {
        id: r.id,
        invoice_no: r.invoice_no,
        full_name: r.full_name,
        email: r.email,
        phone: r.phone,
        seats: r.seats,
        amount: Number(r.amount),
        discount_amount: Number(r.discount_amount),
        currency: r.currency,
        status: r.status,
        payment_plan: r.payment_plan,
        created_at: r.created_at,
      },
      payments,
      attendees: attendeesOf(r),
      scheduleId: r.course_schedule_id,
      course: {
        title: course?.title ?? "—",
        title_ar: course?.title_ar ?? null,
        start_date: sched?.start_date ?? null,
        end_date: sched?.end_date ?? null,
        session_days: sched?.session_days ?? null,
        session_time: sched?.session_time ?? null,
        location: sched?.location ?? null,
      },
    };
  });
}
