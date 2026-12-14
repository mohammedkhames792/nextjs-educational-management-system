"use client";

import { GraduationCap, Printer } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { SCHOOL_NAME } from "@/constants";
import { feeSummary } from "@/lib/selectors";
import { fmtDate, formatCurrencyExact } from "@/lib/utils";
import type { FeeRecord, Payment, Student } from "@/types";

export function ReceiptModal({ open, onClose, payment, fee, student }: { open: boolean; onClose: () => void; payment: Payment | null; fee: FeeRecord | null; student: Student | undefined }) {
  if (!payment || !fee) return <Modal open={false} onClose={onClose} title="Payment receipt">{null}</Modal>;
  const summary = feeSummary(fee);
  const rows: [string, string][] = [
    ["Student", `${student?.fullName ?? "—"} (${student?.code ?? "—"})`],
    ["Fee", fee.title],
    ["Payment date", fmtDate(payment.date)],
    ["Method", payment.method],
    ["Fee total", formatCurrencyExact(fee.amount)],
    ["Total paid to date", formatCurrencyExact(summary.paid)],
    ["Outstanding balance", formatCurrencyExact(summary.balance)],
  ];
  return (
    <Modal open={open} onClose={onClose} title="Payment receipt" size="sm">
      <div id="receipt" className="rounded-xl border border-dashed border-line p-5">
        <div className="flex items-center gap-3 border-b border-line pb-4">
          <div className="grid h-10 w-10 place-items-center rounded-xl bg-primary text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-semibold">{SCHOOL_NAME}</p>
            <p className="text-xs text-muted">Official payment receipt · {payment.receiptNo}</p>
          </div>
        </div>
        <div className="py-4 text-center">
          <p className="text-xs uppercase tracking-wide text-muted">Amount received</p>
          <p className="mt-1 text-3xl font-semibold text-success-ink">{formatCurrencyExact(payment.amount)}</p>
        </div>
        <dl className="space-y-2 border-t border-line pt-4 text-sm">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4">
              <dt className="text-muted">{k}</dt>
              <dd className="text-right font-medium">{v}</dd>
            </div>
          ))}
        </dl>
        {payment.note && <p className="mt-3 text-xs text-muted">Note: {payment.note}</p>}
        <p className="mt-5 text-center text-[11px] text-muted">Simulated receipt for demonstration purposes only. No real transaction took place.</p>
      </div>
      <div className="mt-4 flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        <Button onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print
        </Button>
      </div>
    </Modal>
  );
}

