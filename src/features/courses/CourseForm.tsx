"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, FormError, SelectOptions, inputCls, textareaCls } from "@/components/ui/Form";
import { Modal, ModalFooter } from "@/components/ui/Modal";
import { COURSE_STATUSES } from "@/constants";
import { courseSchema, type CourseFormValues } from "@/lib/schemas";
import { createCourse, updateCourse } from "@/services/courseService";
import { useClassesStore } from "@/stores/classesStore";
import { useSubjectsStore } from "@/stores/subjectsStore";
import { useTeachersStore } from "@/stores/teachersStore";
import type { Course } from "@/types";

function CourseForm({ course, onDone }: { course?: Course; onDone: () => void }) {
  const classes = useClassesStore((s) => s.items);
  const subjects = useSubjectsStore((s) => s.items);
  const teachers = useTeachersStore((s) => s.items);
  const [error, setError] = useState<string | null>(null);
  const { register, control, handleSubmit, formState } = useForm<CourseFormValues>({
    resolver: zodResolver(courseSchema),
    defaultValues: course
      ? { name: course.name, code: course.code, description: course.description, subjectId: course.subjectId, teacherId: course.teacherId, classId: course.classId, durationWeeks: course.durationWeeks, status: course.status }
      : { name: "", code: "", description: "", subjectId: "", teacherId: "", classId: "", durationWeeks: 18, status: "Upcoming" },
  });
  const e = formState.errors;
  const classId = useWatch({ control, name: "classId" });
  const subjectId = useWatch({ control, name: "subjectId" });
  const subjectOptions = useMemo(() => {
    const cls = classes.find((c) => c.id === classId);
    return subjects.filter((s) => !cls || cls.subjectIds.includes(s.id)).map((s) => ({ value: s.id, label: s.name }));
  }, [classes, subjects, classId]);
  const teacherOptions = useMemo(() => teachers.filter((t) => !subjectId || t.subjectIds.includes(subjectId)).map((t) => ({ value: t.id, label: t.fullName })), [teachers, subjectId]);

  const submit = handleSubmit((v) => {
    const res = course ? updateCourse(course.id, v) : createCourse(v);
    if (!res.ok) return setError(res.error);
    toast.success(course ? "Course updated" : "Course created");
    onDone();
  });
  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <FormError message={error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Course name" required error={e.name?.message}><input className={inputCls} {...register("name")} placeholder="e.g. Mathematics 9A" /></Field>
        <Field label="Course code" required error={e.code?.message}><input className={inputCls} {...register("code")} placeholder="e.g. MATH-9A" /></Field>
        <Field label="Class" required error={e.classId?.message}>
          <select className={inputCls} {...register("classId")}><SelectOptions placeholder="Select class" options={classes.map((c) => ({ value: c.id, label: `Class ${c.name}` }))} /></select>
        </Field>
        <Field label="Subject" required error={e.subjectId?.message} hint="Limited to the selected class's subjects">
          <select className={inputCls} {...register("subjectId")}><SelectOptions placeholder="Select subject" options={subjectOptions} /></select>
        </Field>
        <Field label="Instructor" required error={e.teacherId?.message} hint="Limited to teachers of the selected subject">
          <select className={inputCls} {...register("teacherId")}><SelectOptions placeholder="Select instructor" options={teacherOptions} /></select>
        </Field>
        <Field label="Duration (weeks)" required error={e.durationWeeks?.message}>
          <input type="number" className={inputCls} {...register("durationWeeks", { valueAsNumber: true })} />
        </Field>
        <Field label="Status" required error={e.status?.message}>
          <select className={inputCls} {...register("status")}>{COURSE_STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
        </Field>
      </div>
      <Field label="Description" required error={e.description?.message}><textarea className={textareaCls} rows={3} {...register("description")} /></Field>
      <ModalFooter>
        <Button variant="outline" onClick={onDone}>Cancel</Button>
        <Button type="submit">{course ? "Save changes" : "Create course"}</Button>
      </ModalFooter>
    </form>
  );
}

export function CourseFormModal({ open, onClose, course }: { open: boolean; onClose: () => void; course?: Course }) {
  return (
    <Modal open={open} onClose={onClose} title={course ? "Edit course" : "Create course"} size="lg">
      <CourseForm course={course} onDone={onClose} />
    </Modal>
  );
}

