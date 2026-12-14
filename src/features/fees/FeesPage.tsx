"use client";

import { CreditCard, Pencil, Plus, Receipt, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { StatusBadge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { ConfirmDialog } from "@/components/ui/Modal";
import { FilterSelect, PageHeader, SearchInput, StatCard, Tabs, Toolbar } from "@/components/ui/Misc";
import { FEE_CATEGORIES } from "@/constants";
import { useIndex } from "@/hooks/useIndex";
import { feeSummary } from "@/lib/selectors";
import { fmtDate, formatCurrency, formatCurrencyExact, pct } from "@/lib/utils";
import { deleteFee } from "@/services/feeService";
import { useFeesStore } from "@/stores/feesStore";
import type { FeeRecord, Payment } from "@/types";
import { FeeFormModal, PaymentModal } from "./FeeForms";
import { ReceiptModal } from "./ReceiptModal";
import { Landmark, TrendingUp, TriangleAlert } from "lucide-react";

export function FeesPage() {
  const idx = useIndex();
  const fees = useFeesStore((s) => s.items);
  const [tab, setTab] = useState<"fees" | "payments">("fees");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [category, setCategory] = useState("all");
  const [classId, setClassId] = useState("all");
  const [editing, setEditing] = useState<FeeRecord | undefined>();
  const [formOpen, setFormOpen] = useState(false);
  const [paying, setPaying] = useState<FeeRecord | null>(null);
  const [receipt, setReceipt] = useState<{ payment: Payment; fee: FeeRecord } | null>(null);
  const [toDelete, setToDelete] = useState<FeeRecord | null>(null);

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return fees
      .map((f) => ({ f, s: feeSummary(f), student: idx.students.get(f.studentId) }))
      .filter(({ f, s, student }) => student && (status === "all" || s.status === status) && (category === "all" || f.category === category) && (classId === "all" || student.classId === classId) && (!term || student.fullName.toLowerCase().includes(term) || student.code.toLowerCase().includes(term) || f.title.toLowerCase().includes(term)));
  }, [fees, q, status, category, classId, idx.students]);
  type Row = (typeof rows)[number];

  const totals = useMemo(() => {
    const all = fees.map((f) => ({ f, s: feeSummary(f) }));
    const total = all.reduce((a, x) => a + x.f.amount, 0);
    const paid = all.reduce((a, x) => a + x.s.paid, 0);
    return { total, paid, outstanding: total - paid, overdue: all.filter((x) => x.s.status === "Overdue").length, rate: pct(paid, total) };
  }, [fees]);

  const payments = useMemo(
    () => fees.flatMap((f) => f.payments.map((p) => ({ p, f, student: idx.students.get(f.studentId) }))).sort((a, b) => b.p.date.localeCompare(a.p.date)),
    [fees, idx.students],
  );

  const columns: Column<Row>[] = [
    { key: "student", header: "Student", sortValue: (r) => r.student?.fullName ?? "", cell: (r) => <div><p className="font-medium">{r.student?.fullName}</p><p className="text-xs text-muted">{r.student?.code} · Class {idx.classes.get(r.student?.classId ?? "")?.name}</p></div> },
    { key: "fee", header: "Fee", sortValue: (r) => r.f.title, cell: (r) => <div><p>{r.f.title}</p><p className="text-xs text-muted">{r.f.category}</p></div> },
    { key: "due", header: "Due", sortValue: (r) => r.f.dueDate, cell: (r) => fmtDate(r.f.dueDate) },
    { key: "amount", header: "Total", align: "right", sortValue: (r) => r.f.amount, cell: (r) => formatCurrencyExact(r.f.amount) },
    { key: "paid", header: "Paid", align: "right", sortValue: (r) => r.s.paid, cell: (r) => formatCurrencyExact(r.s.paid) },
    { key: "balance", header: "Balance", align: "right", sortValue: (r) => r.s.balance, cell: (r) => <span className={r.s.balance > 0 ? "font-semibold" : "text-muted"}>{formatCurrencyExact(r.s.balance)}</span> },
    { key: "status", header: "Status", sortValue: (r) => r.s.status, cell: (r) => <StatusBadge status={r.s.status} /> },
    {
      key: "actions",
      header: "",
      align: "right",
      cell: (r) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="secondary" disabled={r.s.balance <= 0} onClick={() => setPaying(r.f)}><CreditCard className="h-3.5 w-3.5" /> Pay</Button>
          <Button variant="ghost" size="icon" aria-label="Edit fee" onClick={() => { setEditing(r.f); setFormOpen(true); }}><Pencil className="h-4 w-4" /></Button>
          <Button variant="ghost" size="icon" aria-label="Delete fee" onClick={() => setToDelete(r.f)}><Trash2 className="h-4 w-4 text-danger" /></Button>
        </div>
      ),
    },
  ];
  type PRow = (typeof payments)[number];
  const payCols: Column<PRow>[] = [
    { key: "receipt", header: "Receipt", sortValue: (r) => r.p.receiptNo, cell: (r) => <span className="font-medium">{r.p.receiptNo}</span> },
    { key: "student", header: "Student", sortValue: (r) => r.student?.fullName ?? "", cell: (r) => r.student?.fullName ?? "—" },
    { key: "fee", header: "Fee", cell: (r) => r.f.title, hideOnMobile: true },
    { key: "date", header: "Date", sortValue: (r) => r.p.date, cell: (r) => fmtDate(r.p.date) },
    { key: "method", header: "Method", cell: (r) => r.p.method },
    { key: "amount", header: "Amount", align: "right", sortValue: (r) => r.p.amount, cell: (r) => <strong>{formatCurrencyExact(r.p.amount)}</strong> },
    { key: "actions", header: "", align: "right", cell: (r) => <Button size="sm" variant="ghost" onClick={() => setReceipt({ payment: r.p, fee: r.f })}><Receipt className="h-3.5 w-3.5" /> Receipt</Button> },
  ];

  return (
    <>
      <PageHeader title="Fees & Payments" description="Simulated billing — no real payment gateway is involved." actions={<Button onClick={() => { setEditing(undefined); setFormOpen(true); }}><Plus className="h-4 w-4" /> Issue fee</Button>} />
      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total fees" value={formatCurrency(totals.total)} icon={Landmark} tone="primary" hint={`${fees.length} fee records`} />
        <StatCard label="Collected" value={formatCurrency(totals.paid)} icon={TrendingUp} tone="success" hint={`${totals.rate}% collection rate`} />
        <StatCard label="Outstanding" value={formatCurrency(totals.outstanding)} icon={CreditCard} tone="warning" />
        <StatCard label="Overdue invoices" value={totals.overdue} icon={TriangleAlert} tone="danger" />
      </div>
      <Tabs tabs={[{ id: "fees", label: "Fee records" }, { id: "payments", label: "Payment history" }]} value={tab} onChange={setTab} />
      <Card className="mt-5">
        <Toolbar>
          <SearchInput value={q} onChange={setQ} placeholder="Search student or fee…" className="sm:w-64" />
          {tab === "fees" && (
            <>
              <FilterSelect value={status} onChange={setStatus} allLabel="All statuses" options={["Paid", "Partially Paid", "Pending", "Overdue"].map((s) => ({ value: s, label: s }))} />
              <FilterSelect value={category} onChange={setCategory} allLabel="All categories" options={FEE_CATEGORIES.map((c) => ({ value: c, label: c }))} />
              <FilterSelect value={classId} onChange={setClassId} allLabel="All classes" options={Array.from(idx.classes.values()).map((c) => ({ value: c.id, label: `Class ${c.name}` }))} />
              <span className="text-xs text-muted sm:ml-auto">{rows.length} record(s)</span>
            </>
          )}
        </Toolbar>
        {tab === "fees" ? (
          <DataTable data={rows} columns={columns} rowKey={(r) => r.f.id} defaultSort={{ key: "due", dir: "desc" }} emptyTitle="No fee records" />
        ) : (
          <DataTable data={payments.filter((x) => !q.trim() || (x.student?.fullName.toLowerCase().includes(q.trim().toLowerCase()) ?? false) || x.p.receiptNo.toLowerCase().includes(q.trim().toLowerCase()))} columns={payCols} rowKey={(r) => r.p.id} defaultSort={{ key: "date", dir: "desc" }} emptyTitle="No payments recorded" />
        )}
      </Card>

      <FeeFormModal open={formOpen} onClose={() => setFormOpen(false)} fee={editing} />
      <PaymentModal fee={paying ? (fees.find((f) => f.id === paying.id) ?? null) : null} onClose={(p) => { const f = paying; setPaying(null); if (p && f) { const fresh = useFeesStore.getState().items.find((x) => x.id === f.id); if (fresh) setReceipt({ payment: p, fee: fresh }); } }} />
      <ReceiptModal open={!!receipt} onClose={() => setReceipt(null)} payment={receipt?.payment ?? null} fee={receipt ? (fees.find((f) => f.id === receipt.fee.id) ?? receipt.fee) : null} student={receipt ? idx.students.get(receipt.fee.studentId) : undefined} />
      <ConfirmDialog
        open={!!toDelete}
        title="Delete fee record?"
        confirmLabel="Delete fee"
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          if (!toDelete) return;
          const res = deleteFee(toDelete.id);
          if (res.ok) toast.success("Fee record deleted");
          else toast.error(res.error);
          setToDelete(null);
        }}
        message={<>Delete <strong className="text-ink">{toDelete?.title}</strong> and its {toDelete?.payments.length ?? 0} payment(s)? Financial reports will change accordingly.</>}
      />
    </>
  );
}

