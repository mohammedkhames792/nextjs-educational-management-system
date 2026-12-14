"use client";

import { useMemo } from "react";
import { useNotificationsStore } from "@/stores/notificationsStore";
import { useScope } from "./useScope";

/** Notifications visible to the signed-in user (role, class and student targeting applied). */
export function useVisibleNotifications() {
  const items = useNotificationsStore((s) => s.items);
  const scope = useScope();
  return useMemo(() => {
    const userId = scope.session?.userId ?? "";
    const list = items
      .filter((n) => {
        if (!n.roles.includes(scope.role)) return false;
        if (scope.isStudent && n.studentId && n.studentId !== scope.session?.refId) return false;
        if (n.classId && !scope.canSeeClass(n.classId)) return false;
        return true;
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((n) => ({ ...n, read: n.readBy.includes(userId) }));
    return { list, unread: list.filter((n) => !n.read).length, userId };
  }, [items, scope]);
}

