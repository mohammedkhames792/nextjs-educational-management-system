"use client";

import { formatDistanceToNow, parseISO } from "date-fns";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CATEGORY_META } from "@/features/notifications/meta";
import { useVisibleNotifications } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import { useNotificationsStore } from "@/stores/notificationsStore";
import { Button } from "@/components/ui/Button";

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { list, unread, userId } = useVisibleNotifications();
  const { markRead, markAllRead } = useNotificationsStore.getState();

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);

  return (
    <div className="relative" ref={ref}>
      <Button variant="ghost" size="icon" onClick={() => setOpen((o) => !o)} aria-label={`Notifications (${unread} unread)`} aria-expanded={open}>
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">{unread > 9 ? "9+" : unread}</span>
        )}
      </Button>
      {open && (
        <div className="fixed inset-x-3 top-16 z-40 overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-11 sm:w-96">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="text-sm font-semibold">Notifications</p>
            <Button variant="ghost" size="sm" disabled={!unread} onClick={() => markAllRead(list.map((n) => n.id), userId)}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </Button>
          </div>
          <ul className="scroll-thin max-h-96 overflow-y-auto">
            {list.slice(0, 7).map((n) => {
              const meta = CATEGORY_META[n.category];
              return (
                <li key={n.id}>
                  <button onClick={() => markRead(n.id, userId)} className={cn("flex w-full gap-3 px-4 py-3 text-left transition hover:bg-surface2/60", !n.read && "bg-primary-soft/40")}>
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-lg", meta.tone)}>
                      <meta.icon className="h-4 w-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-center gap-2">
                        <span className="truncate text-sm font-medium">{n.title}</span>
                        {!n.read && <span className="h-2 w-2 shrink-0 rounded-full bg-primary" />}
                      </span>
                      <span className="line-clamp-2 text-xs text-muted">{n.message}</span>
                      <span className="mt-1 block text-[11px] text-muted">{formatDistanceToNow(parseISO(n.createdAt), { addSuffix: true })}</span>
                    </span>
                  </button>
                </li>
              );
            })}
            {!list.length && <li className="px-4 py-10 text-center text-sm text-muted">You&apos;re all caught up.</li>}
          </ul>
          <Link href="/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-2.5 text-center text-sm font-medium text-primary hover:bg-surface2/60">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  );
}

