"use client";

import { formatDistanceToNow, parseISO } from "date-fns";
import { Calendar, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { Card, CardHeader } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/Misc";
import { CATEGORY_META } from "@/features/notifications/meta";
import { subjectColor } from "@/features/timetable/WeeklyGrid";
import { useIndex } from "@/hooks/useIndex";
import { useVisibleNotifications } from "@/hooks/useNotifications";
import { cn, fmtDate, formatTime, todayStr } from "@/lib/utils";
import { useExamsStore } from "@/stores/examsStore";
import { useNotificationsStore } from "@/stores/notificationsStore";
import type { Exam, TimetableEntry } from "@/types";

export function UpcomingExams({ filter, limit = 5 }: { filter?: (e: Exam) => boolean; limit?: number }) {
  const idx = useIndex();
  const exams = useExamsStore((s) => s.items);
  const list = exams.filter((e) => e.status === "Scheduled" && e.date >= todayStr() && (!filter || filter(e))).sort((a, b) => a.date.localeCompare(b.date)).slice(0, limit);
  return (
    <Card>
      <CardHeader title="Upcoming exams" description="Next scheduled assessments" />
      <ul className="divide-y divide-line">
        {list.map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-5 py-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-warning-soft text-warning-ink"><Calendar className="h-4 w-4" /></span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{e.name}</p>
              <p className="text-xs text-muted">{idx.subjects.get(e.subjectId)?.name} · Class {idx.classes.get(e.classId)?.name}</p>
            </div>
            <span className="whitespace-nowrap text-xs font-medium text-muted">{fmtDate(e.date, "MMM d")}</span>
          </li>
        ))}
        {!list.length && <li><EmptyState title="No upcoming exams" /></li>}
      </ul>
    </Card>
  );
}

export function RecentNotifications({ limit = 5 }: { limit?: number }) {
  const { list } = useVisibleNotifications();
  return (
    <Card>
      <CardHeader title="Recent notifications" action={<Link href="/notifications" className="text-xs font-medium text-primary hover:underline">View all</Link>} />
      <ul className="divide-y divide-line">
        {list.slice(0, limit).map((n) => {
          const meta = CATEGORY_META[n.category];
          return (
            <li key={n.id} className="flex gap-3 px-5 py-3">
              <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", meta.tone)}><meta.icon className="h-4 w-4" /></span>
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 truncate text-sm font-medium">{n.title}{!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}</p>
                <p className="line-clamp-1 text-xs text-muted">{n.message}</p>
              </div>
              <span className="whitespace-nowrap text-[11px] text-muted">{formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true })}</span>
            </li>
          );
        })}
        {!list.length && <li><EmptyState title="No notifications" /></li>}
      </ul>
    </Card>
  );
}

export function RecentActivities({ limit = 7 }: { limit?: number }) {
  const activities = useNotificationsStore((s) => s.activities);
  return (
    <Card>
      <CardHeader title="Recent activity" description="Latest changes across the institution" />
      <ol className="space-y-4 px-5 py-4">
        {activities.slice(0, limit).map((a) => {
          const meta = CATEGORY_META[a.type];
          return (
            <li key={a.id} className="flex gap-3">
              <span className={cn("mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full", meta.tone)}><meta.icon className="h-3.5 w-3.5" /></span>
              <div className="min-w-0">
                <p className="text-sm">{a.message}</p>
                <p className="text-xs text-muted">{a.actor} · {formatDistanceToNow(parseISO(a.createdAt), { addSuffix: true })}</p>
              </div>
            </li>
          );
        })}
        {!activities.length && <EmptyState title="No activity yet" />}
      </ol>
    </Card>
  );
}

export function TodayLessons({ entries, show }: { entries: TimetableEntry[]; show: "class" | "teacher" }) {
  const idx = useIndex();
  const day = new Date().getDay();
  const list = entries.filter((e) => e.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime));
  return (
    <Card>
      <CardHeader title="Today's schedule" description={fmtDate(todayStr(), "EEEE, MMM d")} action={<Link href="/timetable" className="text-xs font-medium text-primary hover:underline">Full timetable</Link>} />
      <ul className="divide-y divide-line">
        {list.map((e) => (
          <li key={e.id} className="flex items-center gap-3 px-5 py-3" style={{ borderLeft: `4px solid ${subjectColor(e.subjectId)}` }}>
            <div className="w-24 shrink-0 text-xs text-muted"><Clock className="mb-0.5 inline h-3 w-3" /> {formatTime(e.startTime)}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{idx.subjects.get(e.subjectId)?.name}</p>
              <p className="truncate text-xs text-muted">{show === "class" ? `Class ${idx.classes.get(e.classId)?.name}` : idx.teachers.get(e.teacherId)?.fullName}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs text-muted"><MapPin className="h-3 w-3" />{e.room}</span>
          </li>
        ))}
        {!list.length && <li><EmptyState title="No lessons today" text="Enjoy the free day — or check the weekly timetable." /></li>}
      </ul>
    </Card>
  );
}

