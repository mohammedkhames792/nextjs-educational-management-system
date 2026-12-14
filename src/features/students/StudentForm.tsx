"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { DateField } from "@/components/ui/DateField";
import { Field, FormError, SelectOptions, inputCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { STUDENT_STATUSES } from "@/constants";
import { studentSchema, type StudentFormValues } from "@/lib/schemas";
import { todayStr } from "@/lib/utils";
import { createStudent, updateStudent, type StudentInput } from "@/services/studentService";
import { useClassesStore } from "@/stores/classesStore";
import { useStudentsStore } from "@/stores/studentsStore";
import type { Student } from "@/types";

function StudentForm({ student, defaultClassId, onDone }: { student?: Student; defaultClassId?: string; onDone: () => void }) {
  const classes = useClassesStore((s) => s.items);
  const students = useStudentsStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<StudentFormValues>({
    resolver: zodResolver(studentSchema),
    defaultValues: student
      ? {
          fullName: student.fullName,
          avatarUrl: student.avatarUrl,
          email: student.email,
          phone: student.phone,
          dob: student.dob,
          gender: student.gender,
          address: student.address,
          guardianName: student.guardian.name,
          guardianRelationship: student.guardian.relationship,
          guardianPhone: student.guardian.phone,
          guardianEmail: student.guardian.email,
          classId: student.classId,
          enrollmentDate: student.enrollmentDate,
          status: student.status,
        }
      : {
          fullName: "",
          avatarUrl: "",
          email: "",
          phone: "",
          dob: "",
          gender: "Female",
          address: "",
          guardianName: "",
          guardianRelationship: "Mother",
          guardianPhone: "",
          guardianEmail: "",
          classId: defaultClassId ?? "",
          enrollmentDate: todayStr(),
          status: "Active",
        },
  });
  const e = formState.errors;
  const classOptions = classes.map((c) => {
    const count = students.filter((s) => s.classId === c.id).length;
    return { value: c.id, label: `${c.name} · ${count}/${c.capacity}` };
  });

  const submit = handleSubmit((v) => {
    const input: StudentInput = {
      fullName: v.fullName.trim(),
      avatarUrl: v.avatarUrl.trim(),
      email: v.email.trim(),
      phone: v.phone.trim(),
      dob: v.dob,
      gender: v.gender,
      address: v.address.trim(),
      guardian: { name: v.guardianName.trim(), relationship: v.guardianRelationship.trim(), phone: v.guardianPhone.trim(), email: v.guardianEmail.trim() },
      classId: v.classId,
      enrollmentDate: v.enrollmentDate,
      status: v.status,
    };
    const res = student ? updateStudent(student.id, input) : createStudent(input);
    if (!res.ok) return setError(res.error);
    toast.success(student ? "Student updated" : "Student enrolled successfully");
    onDone();
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <FormError message={error} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Personal information</legend>
        <Field label="Full name" required error={e.fullName?.message}>
          <input className={inputCls} {...register("fullName")} placeholder="e.g. Maya Johnson" />
        </Field>
        <Field label="Email" required error={e.email?.message}>
          <input type="email" className={inputCls} {...register("email")} placeholder="maya@student.northfield.edu" />
        </Field>
        <Field label="Phone" required error={e.phone?.message}>
          <input className={inputCls} {...register("phone")} placeholder="(555) 010-2000" />
        </Field>
        <Field label="Date of birth" required error={e.dob?.message}>
          <Controller control={control} name="dob" render={({ field }) => <DateField value={field.value} onChange={field.onChange} max={todayStr()} />} />
        </Field>
        <Field label="Gender" required error={e.gender?.message}>
          <select className={inputCls} {...register("gender")}>
            <option>Female</option>
            <option>Male</option>
            <option>Other</option>
          </select>
        </Field>
        <Field label="Profile image URL" error={e.avatarUrl?.message} hint="Optional — initials are used when empty">
          <input className={inputCls} {...register("avatarUrl")} placeholder="https://…" />
        </Field>
        <Field label="Address" required error={e.address?.message} className="sm:col-span-2">
          <input className={inputCls} {...register("address")} placeholder="Street, city" />
        </Field>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Parent / guardian</legend>
        <Field label="Guardian name" required error={e.guardianName?.message}>
          <input className={inputCls} {...register("guardianName")} />
        </Field>
        <Field label="Relationship" required error={e.guardianRelationship?.message}>
          <select className={inputCls} {...register("guardianRelationship")}>
            <option>Mother</option>
            <option>Father</option>
            <option>Guardian</option>
            <option>Other</option>
          </select>
        </Field>
        <Field label="Guardian phone" required error={e.guardianPhone?.message}>
          <input className={inputCls} {...register("guardianPhone")} />
        </Field>
        <Field label="Guardian email" required error={e.guardianEmail?.message}>
          <input type="email" className={inputCls} {...register("guardianEmail")} />
        </Field>
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-3">
        <legend className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">Academic</legend>
        <Field label="Class" required error={e.classId?.message}>
          <select className={inputCls} {...register("classId")}>
            <SelectOptions options={classOptions} placeholder="Select class" />
          </select>
        </Field>
        <Field label="Enrollment date" required error={e.enrollmentDate?.message}>
          <Controller control={control} name="enrollmentDate" render={({ field }) => <DateField value={field.value} onChange={field.onChange} />} />
        </Field>
        <Field label="Status" required error={e.status?.message}>
          <select className={inputCls} {...register("status")}>
            {STUDENT_STATUSES.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </Field>
      </fieldset>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>
          Cancel
        </Button>
        <Button type="submit" loading={formState.isSubmitting}>
          {student ? "Save changes" : "Enroll student"}
        </Button>
      </ModalFooter>
    </form>
  );
}

export function StudentFormModal({ open, onClose, student, defaultClassId }: { open: boolean; onClose: () => void; student?: Student; defaultClassId?: string }) {
  return (
    <Modal open={open} onClose={onClose} title={student ? "Edit student" : "Add student"} description={student ? student.code : "Enroll a new student into a class"} size="lg">
      <StudentForm student={student} defaultClassId={defaultClassId} onDone={onClose} />
    </Modal>
  );
}

