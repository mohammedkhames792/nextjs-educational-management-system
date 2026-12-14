import type { Activity, AppNotification, NotificationCategory, Role } from "@/types";
import { uid } from "@/lib/utils";
import { useAuthStore } from "@/stores/authStore";
import { useNotificationsStore } from "@/stores/notificationsStore";

interface NotifyInput {
  category: NotificationCategory;
  title: string;
  message: string;
  roles: Role[];
  classId?: string;
  studentId?: string;
  /** Also append to the activity timeline (default true) */
  log?: boolean;
}

export function notify(input: NotifyInput): void {
  const now = new Date().toISOString();
  const actor = useAuthStore.getState().session?.name ?? "System";
  const n: AppNotification = {
    id: uid("ntf"),
    title: input.title,
    message: input.message,
    category: input.category,
    createdAt: now,
    roles: input.roles,
    classId: input.classId,
    studentId: input.studentId,
    readBy: [],
  };
  const activity: Activity | undefined =
    input.log === false ? undefined : { id: uid("act"), message: input.title, actor, type: input.category, createdAt: now };
  useNotificationsStore.getState().push(n, activity);
}

