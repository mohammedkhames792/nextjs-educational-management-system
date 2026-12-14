"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { Field, FormError, SelectOptions, inputCls, textareaCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { useIndex } from "@/hooks/useIndex";
import { useScope } from "@/hooks/useScope";
import { assignmentSchema, type AssignmentFormValues } from "@/lib/schemas";
import { todayStr } from "@/lib/utils";
import { createAssignment, updateAssignment } from "@/services/assignmentService";
import { useCoursesStore } from "@/stores/coursesStore";
import type { Assignment } from "@/types";

function AssignmentForm({ assignment, onDone }: { assignment?: Assignment; onDone: () => void }) {
  const scope = useScope();
  const idx = useIndex();
  const courses = useCoursesStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<AssignmentFormValues>({
    resolver: zodResolver(assignmentSchema),
    defaultValues: assignment
      ? { title: assignment.title, description: assignment.description, courseId: assignment.courseId, dueDate: assignment.dueDate, maxScore: assignment.maxScore, status: assignment.status }
      : { title: "", description: "", courseId: "", dueDate: "", maxScore: 100, status: "Published" },
  });
  const e = formState.errors;
  const courseId = useWatch({ control, name: "courseId" });
  const options = courses
    .filter((c) => scope.isAdmin || c.teacherId === scope.teacher?.id)
    .map((c) => ({ value: c.id, label: `${c.name} (${c.code})` }));
  const selected = courses.find((c) => c.id === courseId);

  const submit = handleSubmit((v) => {
    const res = assignment ? updateAssignment(assignment.id, v) : createAssignment(v);
    if (!res.ok) return setError(res.error);
    toast.success(assignment ? "Assignment updated" : v.status === "Published" ? "Assignment published" : "Draft saved");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <Field label="Title" required error={e.title?.message}><input className={inputCls} {...register("title")} placeholder="e.g. Chapter 4 problem set" /></Field>
      <Field label="Instructions" required error={e.description?.message}><textarea className={textareaCls} rows={4} {...register("description")} /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course" required error={e.courseId?.message} hint={selected ? `Assigned to Class ${idx.classes.get(selected.classId)?.name} · ${idx.teachers.get(selected.teacherId)?.fullName}` : "Class and teacher come from the course"}>
          <select className={inputCls} {...register("courseId")}><SelectOptions placeholder="Select course" options={options} /></select>
        </Field>
        <Field label="Status" required error={e.status?.message}>
          <select className={inputCls} {...register("status")}><option>Published</option><option>Draft</option></select>
        </Field>
        <Field label="Due date" required error={e.dueDate?.message}>
          <Controller control={control} name="dueDate" render={({ field }) => <DateField value={field.value} onChange={field.onChange} min={assignment ? undefined : todayStr()} />} />
        </Field>
        <Field label="Maximum score" required error={e.maxScore?.message}><input type="number" step="any" className={inputCls} {...register("maxScore", { valueAsNumber: true })} /></Field>
      </div>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit">{assignment ? "Save changes" : "Create assignment"}</Button>
      </ModalFooter>
    </form>
  );
}

export function AssignmentFormModal({ open, onClose, assignment }: { open: boolean; onClose: () => void; assignment?: Assignment }) {
  return (
    <Modal open={open} onClose={onClose} title={assignment ? "Edit assignment" : "Create assignment"} size="lg">
      <AssignmentForm assignment={assignment} onDone={onClose} />
    </Modal>
  );
}

