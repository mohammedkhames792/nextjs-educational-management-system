"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { Card } from "@/components/ui/Card";
import { DateField } from "@/components/ui/DateField";
import { EmptyState, PageHeader, Tabs } from "@/components/ui/Misc";
import { Field, inputCls } from "@/components/ui/Form";
import { useScope } from "@/hooks/useScope";
import { useClassesStore } from "@/stores/classesStore";
import { todayStr } from "@/lib/utils";
import { AttendanceHistory } from "./AttendanceHistory";
import { DailyAttendance } from "./DailyAttendance";
import { StudentAttendance } from "./StudentAttendance";

export function AttendancePage() {
  const scope = useScope();
  const params = useSearchParams();
  const classes = useClassesStore((s) => s.items);
  const myClasses = useMemo(() => classes.filter((c) => scope.canSeeClass(c.id)), [classes, scope]);
  const initial = params.get("classId");
  const [classId, setClassId] = useState(initial && myClasses.some((c) => c.id === initial) ? initial : (myClasses[0]?.id ?? ""));
  const [date, setDate] = useState(todayStr());
  const [tab, setTab] = useState<"daily" | "history">("daily");

  if (scope.isStudent) return scope.student ? <StudentAttendance studentId={scope.student.id} /> : <EmptyState title="Student record not found" />;
  const effectiveClass = myClasses.some((c) => c.id === classId) ? classId : (myClasses[0]?.id ?? "");

  return (
    <>
      <PageHeader title="Attendance" description="Record daily attendance, edit past registers and analyse trends." />
      <Tabs tabs={[{ id: "daily", label: "Daily register" }, { id: "history", label: "History & analytics" }]} value={tab} onChange={setTab} />
      <div className="mt-5 space-y-5">
        {tab === "daily" ? (
          myClasses.length ? (
            <>
              <Card className="grid gap-4 p-4 sm:grid-cols-2 lg:max-w-2xl">
                <Field label="Class">
                  <select className={inputCls} value={effectiveClass} onChange={(e) => setClassId(e.target.value)} aria-label="Select class">
                    {myClasses.map((c) => <option key={c.id} value={c.id}>Class {c.name}</option>)}
                  </select>
                </Field>
                <Field label="Date">
                  <DateField value={date} onChange={setDate} max={todayStr()} />
                </Field>
              </Card>
              <DailyAttendance key={`${effectiveClass}-${date}`} classId={effectiveClass} date={date} />
            </>
          ) : (
            <Card><EmptyState title="No classes assigned" text="You have no classes to record attendance for." /></Card>
          )
        ) : (
          <AttendanceHistory
            onEdit={(cid, d) => {
              setClassId(cid);
              setDate(d);
              setTab("daily");
            }}
          />
        )}
      </div>
    </>
  );
}

