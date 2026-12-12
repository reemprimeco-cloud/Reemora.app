"use client";

import * as React from "react";
import { Printer } from "lucide-react";

/** Opens the browser print dialog; choose "Save as PDF" there. The tab title
 *  becomes the PDF's file name while printing. */
export function PrintButton({ title, label = "Export PDF", disabled = false }: { title: string; label?: string; disabled?: boolean }) {
  function handlePrint() {
    const previous = document.title;
    document.title = title;
    const restore = () => {
      document.title = previous;
      window.removeEventListener("afterprint", restore);
    };
    window.addEventListener("afterprint", restore);
    window.print();
  }

  return (
    <button
      type="button"
      onClick={handlePrint}
      disabled={disabled}
      className="inline-flex min-h-[38px] items-center gap-2 rounded-lg border border-blue-500 bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition hover:bg-navy-800 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Printer size={14} aria-hidden="true" /> {label}
    </button>
  );
}
