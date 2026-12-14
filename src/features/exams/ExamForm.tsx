"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { Field, FormError, SelectOptions, inputCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { EXAM_STATUSES } from "@/constants";
import { useScope } from "@/hooks/useScope";
import { examSchema, type ExamFormValues } from "@/lib/schemas";
import { todayStr } from "@/lib/utils";
import { createExam, gradeCount, updateExam } from "@/services/examService";
import { useClassesStore } from "@/stores/classesStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import type { Exam } from "@/types";

function ExamForm({ exam, onDone }: { exam?: Exam; onDone: () => void }) {
  const scope = useScope();
  const classes = useClassesStore((s) => s.items);
  const subjects = useSubjectsStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const locked = exam ? gradeCount(exam.id) > 0 : false;
  const { register, control, handleSubmit, formState } = useForm<ExamFormValues>({
    resolver: zodResolver(examSchema),
    defaultValues: exam
      ? { name: exam.name, subjectId: exam.subjectId, classId: exam.classId, date: exam.date, maxScore: exam.maxScore, passScore: exam.passScore, status: exam.status }
      : { name: "", subjectId: "", classId: "", date: todayStr(), maxScore: 100, passScore: 40, status: "Scheduled" },
  });
  const e = formState.errors;
  const classId = useWatch({ control, name: "classId" });
  const classOptions = classes.filter((c) => scope.canSeeClass(c.id)).map((c) => ({ value: c.id, label: `Class ${c.name}` }));
  const subjectOptions = useMemo(() => {
    const cls = classes.find((c) => c.id === classId);
    return subjects
      .filter((s) => (!cls || cls.subjectIds.includes(s.id)) && (!scope.teacher || scope.teacher.subjectIds.includes(s.id)))
      .map((s) => ({ value: s.id, label: s.name }));
  }, [classes, subjects, classId, scope.teacher]);

  const submit = handleSubmit((v) => {
    const res = exam ? updateExam(exam.id, v) : createExam(v);
    if (!res.ok) return setError(res.error);
    toast.success(exam ? "Exam updated" : "Exam scheduled");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      {locked && <p className="rounded-lg bg-warning-soft px-3 py-2 text-xs text-warning-ink">Grades exist for this exam, so class and subject are locked.</p>}
      <Field label="Exam name" required error={e.name?.message}><input className={inputCls} {...register("name")} placeholder="e.g. Physics Final Exam" /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Class" required error={e.classId?.message}>
          <select className={inputCls} disabled={locked} {...register("classId")}><SelectOptions placeholder="Select class" options={classOptions} /></select>
        </Field>
        <Field label="Subject" required error={e.subjectId?.message}>
          <select className={inputCls} disabled={locked} {...register("subjectId")}><SelectOptions placeholder="Select subject" options={subjectOptions} /></select>
        </Field>
        <Field label="Exam date" required error={e.date?.message}>
          <Controller control={control} name="date" render={({ field }) => <DateField value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Status" required error={e.status?.message}>
          <select className={inputCls} {...register("status")}>{EXAM_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
        <Field label="Maximum score" required error={e.maxScore?.message}><input type="number" step="any" className={inputCls} {...register("maxScore", { valueAsNumber: true })} /></Field>
        <Field label="Passing score" required error={e.passScore?.message}><input type="number" step="any" className={inputCls} {...register("passScore", { valueAsNumber: true })} /></Field>
      </div>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit">{exam ? "Save changes" : "Schedule exam"}</Button>
      </ModalFooter>
    </form>
  );
}

export function ExamFormModal({ open, onClose, exam }: { open: boolean; onClose: () => void; exam?: Exam }) {
  return (
    <Modal open={open} onClose={onClose} title={exam ? "Edit exam" : "Schedule exam"}>
      <ExamForm exam={exam} onDone={onClose} />
    </Modal>
  );
}

