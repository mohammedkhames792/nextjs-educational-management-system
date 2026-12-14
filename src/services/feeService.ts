import type { FeeRecord, Payment, Result } from "@/types";
import { fail, ok } from "@/lib/result";
import { feeSummary } from "@/lib/selectors";
import { formatCurrencyExact, uid } from "@/lib/utils";
import { useFeesStore } from "@/stores/feesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import { requireAdmin } from "./guards";
import { notify } from "./notify";

export type FeeInput = Omit<FeeRecord, "id" | "payments">;

export function createFee(input: FeeInput): Result<FeeRecord> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  if (!useStudentsStore.getState().items.some((s) => s.id === input.studentId)) return fail("Student not found.");
  const fee: FeeRecord = { ...input, id: uid("fee"), payments: [] };
  useFeesStore.getState().add(fee);
  notify({ category: "Payment", title: "New fee issued", message: `${fee.title} (${formatCurrencyExact(fee.amount)}) was issued.`, roles: ["admin", "student"], studentId: fee.studentId });
  return ok(fee);
}

export function updateFee(id: string, input: FeeInput): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const fee = useFeesStore.getState().items.find((f) => f.id === id);
  if (!fee) return fail("Fee record not found.");
  const paid = fee.payments.reduce((s, p) => s + p.amount, 0);
  if (input.amount < paid) return fail(`Fee amount cannot be lower than the ${formatCurrencyExact(paid)} already paid.`);
  useFeesStore.getState().update(id, input);
  return ok(undefined);
}

export function deleteFee(id: string): Result {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  useFeesStore.getState().remove(id);
  return ok(undefined);
}

export function recordPayment(feeId: string, data: { amount: number; date: string; method: string; note: string }): Result<Payment> {
  const admin = requireAdmin();
  if (!admin.ok) return admin;
  const fee = useFeesStore.getState().items.find((f) => f.id === feeId);
  if (!fee) return fail("Fee record not found.");
  const { balance } = feeSummary(fee);
  const amount = Math.round(data.amount * 100) / 100;
  if (amount <= 0) return fail("Amount must be greater than 0.");
  if (amount > balance) return fail(`Amount cannot exceed the outstanding balance of ${formatCurrencyExact(balance)}.`);
  const all = useFeesStore.getState().items.flatMap((f) => f.payments);
  const lastNo = all.reduce((max, p) => {
    const n = parseInt(p.receiptNo.replace(/\D/g, ""), 10);
    return Number.isFinite(n) && n > max ? n : max;
  }, 100000);
  const payment: Payment = { id: uid("pay"), feeId, amount, date: data.date, method: data.method, note: data.note, receiptNo: `RCT-${lastNo + 1}` };
  useFeesStore.getState().update(feeId, { payments: [...fee.payments, payment] });
  const student = useStudentsStore.getState().items.find((s) => s.id === fee.studentId);
  notify({
    category: "Payment",
    title: "Payment recorded",
    message: `${formatCurrencyExact(amount)} received for ${fee.title}${student ? ` (${student.fullName})` : ""}.`,
    roles: ["admin", "student"],
    studentId: fee.studentId,
  });
  return ok(payment);
}

