import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { isSupabaseConfigured } from "@/lib/data/seed-courses";
import { loadInvoiceRecords } from "@/lib/data/invoices";
import { getWebsiteSettings } from "@/lib/data/settings";
import { PrintButton } from "@/components/admin/print-button";
import { InvoiceDocument } from "@/components/admin/invoice-document";
import { formatInvoiceNo } from "@/lib/invoice";

export const metadata: Metadata = { title: "Invoice" };
export const dynamic = "force-dynamic";

export default async function AdminInvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isSupabaseConfigured) notFound();
  const [records, settings] = await Promise.all([loadInvoiceRecords({ registrationId: id }), getWebsiteSettings()]);
  const record = records[0];
  if (!record) notFound();

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center gap-3 print:hidden">
        <Link href="/admin/statements" className="inline-flex min-h-[38px] items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline">
          <ArrowLeft size={15} aria-hidden="true" /> Invoices &amp; Statements
        </Link>
        <span className="me-auto" />
        <PrintButton title={`${formatInvoiceNo(record.registration.invoice_no)} - ${record.registration.full_name}`} label="Export PDF" />
      </div>
      <InvoiceDocument record={record} settings={settings} />
    </div>
  );
}
