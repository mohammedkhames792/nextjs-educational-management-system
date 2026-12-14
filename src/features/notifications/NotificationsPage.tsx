"use client";

import { formatDistanceToNow, parseISO } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, PageHeader, Tabs } from "@/components/ui/Misc";
import { useVisibleNotifications } from "@/hooks/useNotifications";
import { useScope } from "@/hooks/useScope";
import { cn, fmtDate } from "@/lib/utils";
import { useNotificationsStore } from "@/stores/notificationsStore";
import type { NotificationCategory } from "@/types";
import { CATEGORY_META, NOTIFICATION_CATEGORIES } from "./meta";

export function NotificationsPage() {
  const scope = useScope();
  const { list, unread, userId } = useVisibleNotifications();
  const activities = useNotificationsStore((s) => s.activities);
  const [tab, setTab] = useState<"inbox" | "activity">("inbox");
  const [category, setCategory] = useState<"All" | NotificationCategory>("All");
  const [unreadOnly, setUnreadOnly] = useState(false);

  const filtered = useMemo(() => list.filter((n) => (category === "All" || n.category === category) && (!unreadOnly || !n.read)), [list, category, unreadOnly]);
  const grouped = useMemo(() => {
    const out: { day: string; items: typeof filtered }[] = [];
    filtered.forEach((n) => {
      const day = n.createdAt.slice(0, 10);
      const g = out.find((x) => x.day === day);
      if (g) g.items.push(n);
      else out.push({ day, items: [n] });
    });
    return out;
  }, [filtered]);

  return (
    <>
      <PageHeader
        title="Notifications"
        description={unread ? `${unread} unread` : "You're all caught up"}
        actions={<Button variant="outline" disabled={!unread} onClick={() => useNotificationsStore.getState().markAllRead(list.map((n) => n.id), userId)}><CheckCheck className="h-4 w-4" /> Mark all as read</Button>}
      />
      {scope.isAdmin && <Tabs tabs={[{ id: "inbox", label: "Inbox" }, { id: "activity", label: "Activity timeline" }]} value={tab} onChange={setTab} />}
      {tab === "inbox" ? (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(["All", ...NOTIFICATION_CATEGORIES] as const).map((c) => (
              <button key={c} onClick={() => setCategory(c)} className={cn("rounded-full border px-3 py-1.5 text-xs font-medium transition", category === c ? "border-primary bg-primary text-white" : "border-line bg-surface text-muted hover:text-ink")}>{c}</button>
            ))}
            <label className="ml-auto flex items-center gap-2 text-xs text-muted"><input type="checkbox" className="accent-[var(--primary)]" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only</label>
          </div>
          {grouped.length ? grouped.map((g) => (
            <div key={g.day}>
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{fmtDate(g.day, "EEEE, MMM d")}</p>
              <Card className="divide-y divide-line overflow-hidden">
                {g.items.map((n) => {
                  const meta = CATEGORY_META[n.category];
                  return (
                    <button key={n.id} onClick={() => useNotificationsStore.getState().markRead(n.id, userId)} className={cn("flex w-full gap-4 px-5 py-4 text-left transition hover:bg-surface2/50", !n.read && "bg-primary-soft/40")}>
                      <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", meta.tone)}><meta.icon className="h-5 w-5" /></span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-2"><span className="text-sm font-semibold">{n.title}</span>{!n.read && <span className="h-2 w-2 rounded-full bg-primary" aria-label="Unread" />}<span className="rounded-full bg-surface2 px-2 py-0.5 text-[10px] font-medium text-muted">{n.category}</span></span>
                        <span className="mt-0.5 block text-sm text-muted">{n.message}</span>
                      </span>
                      <span className="whitespace-nowrap text-xs text-muted">{formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true })}</span>
                    </button>
                  );
                })}
              </Card>
            </div>
          )) : <Card><EmptyState icon={Bell} title="No notifications" text="Nothing matches your filters." /></Card>}
        </div>
      ) : (
        <Card className="mt-5 p-5">
          <ol className="relative space-y-5 border-l border-line pl-6">
            {activities.slice(0, 60).map((a) => {
              const meta = CATEGORY_META[a.type];
              return (
                <li key={a.id} className="relative">
                  <span className={cn("absolute -left-[37px] grid h-7 w-7 place-items-center rounded-full", meta.tone)}><meta.icon className="h-3.5 w-3.5" /></span>
                  <p className="text-sm font-medium">{a.message}</p>
                  <p className="text-xs text-muted">{a.actor} · {fmtDate(a.createdAt, "MMM d, h:mm a")}</p>
                </li>
              );
            })}
          </ol>
          {!activities.length && <EmptyState title="No activity yet" />}
        </Card>
      )}
    </>
  );
}

