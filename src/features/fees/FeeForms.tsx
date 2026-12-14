"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { Field, FormError, SelectOptions, inputCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { FEE_CATEGORIES, PAYMENT_METHODS } from "@/constants";
import { feeSchema, paymentSchema, type FeeFormValues, type PaymentFormValues } from "@/lib/schemas";
import { feeSummary } from "@/lib/selectors";
import { formatCurrencyExact, todayStr } from "@/lib/utils";
import { createFee, recordPayment, updateFee } from "@/services/feeService";
import { useStudentsStore } from "@/stores/studentsStore";
import type { FeeRecord, Payment } from "@/types";

function FeeForm({ fee, onDone }: { fee?: FeeRecord; onDone: () => void }) {
  const students = useStudentsStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<FeeFormValues>({
    resolver: zodResolver(feeSchema),
    defaultValues: fee ? { studentId: fee.studentId, title: fee.title, category: fee.category, amount: fee.amount, dueDate: fee.dueDate } : { studentId: "", title: "", category: "Tuition", amount: 0, dueDate: "" },
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const res = fee ? updateFee(fee.id, v) : createFee(v);
    if (!res.ok) return setError(res.error);
    toast.success(fee ? "Fee updated" : "Fee issued");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <Field label="Student" required error={e.studentId?.message}>
        <select className={inputCls} disabled={!!fee} {...register("studentId")}><SelectOptions placeholder="Select student" options={students.map((s) => ({ value: s.id, label: `${s.fullName} (${s.code})` }))} /></select>
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title" required error={e.title?.message}><input className={inputCls} {...register("title")} placeholder="e.g. Tuition – Term 3" /></Field>
        <Field label="Category" required error={e.category?.message}><select className={inputCls} {...register("category")}>{FEE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Amount (USD)" required error={e.amount?.message}><input type="number" step="0.01" className={inputCls} {...register("amount", { valueAsNumber: true })} /></Field>
        <Field label="Due date" required error={e.dueDate?.message}><Controller control={control} name="dueDate" render={({ field }) => <DateField value={field.value} onChange={field.onChange} />} /></Field>
      </div>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit">{fee ? "Save changes" : "Issue fee"}</Button>
      </ModalFooter>
    </form>
  );
}

export function FeeFormModal({ open, onClose, fee }: { open: boolean; onClose: () => void; fee?: FeeRecord }) {
  return (
    <Modal open={open} onClose={onClose} title={fee ? "Edit fee record" : "Issue new fee"}>
      <FeeForm fee={fee} onDone={onClose} />
    </Modal>
  );
}

function PaymentForm({ fee, onDone }: { fee: FeeRecord; onDone: (p?: Payment) => void }) {
  const summary = feeSummary(fee);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<PaymentFormValues>({
    resolver: zodResolver(paymentSchema),
    defaultValues: { amount: summary.balance, date: todayStr(), method: PAYMENT_METHODS[0], note: "" },
  });
  const e = formState.errors;
  const submit = handleSubmit((v) => {
    const res = recordPayment(fee.id, v);
    if (!res.ok) return setError(res.error);
    toast.success(`Payment of ${formatCurrencyExact(res.data.amount)} recorded`);
    onDone(res.data);
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid grid-cols-3 gap-2 rounded-xl bg-surface2 p-3 text-center text-sm">
        <div><p className="text-xs text-muted">Total</p><p className="font-semibold">{formatCurrencyExact(fee.amount)}</p></div>
        <div><p className="text-xs text-muted">Paid</p><p className="font-semibold">{formatCurrencyExact(summary.paid)}</p></div>
        <div><p className="text-xs text-muted">Balance</p><p className="font-semibold text-danger-ink">{formatCurrencyExact(summary.balance)}</p></div>
      </div>
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Amount (USD)" required error={e.amount?.message}><input type="number" step="0.01" className={inputCls} {...register("amount", { valueAsNumber: true })} /></Field>
        <Field label="Payment date" required error={e.date?.message}><Controller control={control} name="date" render={({ field }) => <DateField value={field.value} onChange={field.onChange} max={todayStr()} />} /></Field>
        <Field label="Method" required error={e.method?.message}><select className={inputCls} {...register("method")}>{PAYMENT_METHODS.map((m) => <option key={m}>{m}</option>)}</select></Field>
        <Field label="Note" error={e.note?.message}><input className={inputCls} {...register("note")} placeholder="Optional" /></Field>
      </div>
      <p className="text-xs text-muted">Simulated payment: no real transaction is processed.</p>
      <ModalFooter>
        <Button variant="outline" onClick={() => onDone()}>Cancel</Button>
        <Button type="submit">Record payment</Button>
      </ModalFooter>
    </form>
  );
}

export function PaymentModal({ fee, onClose }: { fee: FeeRecord | null; onClose: (payment?: Payment) => void }) {
  return (
    <Modal open={!!fee} onClose={() => onClose()} title="Record payment" description={fee?.title}>
      {fee && <PaymentForm key={fee.id} fee={fee} onDone={(p) => onClose(p)} />}
    </Modal>
  );
}

