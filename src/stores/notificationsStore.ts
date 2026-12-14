import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Activity, AppNotification } from "@/types";
import { getSeed } from "@/lib/seed";
import { registerPersisted, safeStorage } from "./createCrudStore";

interface NotificationsState {
  items: AppNotification[];
  activities: Activity[];
  push: (n: AppNotification, activity?: Activity) => void;
  markRead: (id: string, userId: string) => void;
  markAllRead: (ids: string[], userId: string) => void;
  remove: (id: string) => void;
}

export const useNotificationsStore = create<NotificationsState>()(
  persist(
    (set) => ({
      items: getSeed().notifications,
      activities: getSeed().activities,
      push: (n, activity) =>
        set((s) => ({
          items: [n, ...s.items].slice(0, 300),
          activities: activity ? [activity, ...s.activities].slice(0, 200) : s.activities,
        })),
      markRead: (id, userId) =>
        set((s) => ({
          items: s.items.map((n) => (n.id === id && !n.readBy.includes(userId) ? { ...n, readBy: [...n.readBy, userId] } : n)),
        })),
      markAllRead: (ids, userId) =>
        set((s) => ({
          items: s.items.map((n) => (ids.includes(n.id) && !n.readBy.includes(userId) ? { ...n, readBy: [...n.readBy, userId] } : n)),
        })),
      remove: (id) => set((s) => ({ items: s.items.filter((n) => n.id !== id) })),
    }),
    {
      name: "edu-notifications",
      version: 1,
      skipHydration: true,
      storage: safeStorage(),
      partialize: (s) => ({ items: s.items, activities: s.activities }),
    },
  ),
);
registerPersisted("edu-notifications", () => useNotificationsStore.persist.rehydrate());

