import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";

const noopStorage: StateStorage = { getItem: () => null, setItem: () => undefined, removeItem: () => undefined };
const safeStorage = () => createJSONStorage(() => (typeof window === "undefined" ? noopStorage : window.localStorage));

const rehydrators: Array<() => Promise<void> | void> = [];
const storageKeys: string[] = [];

export function registerPersisted(key: string, rehydrate: () => Promise<void> | void) {
  storageKeys.push(key);
  rehydrators.push(rehydrate);
}

export async function hydrateAllStores(): Promise<void> {
  await Promise.all(rehydrators.map((r) => Promise.resolve(r()).catch(() => undefined)));
}

/** Wipes every persisted store (and the session) from localStorage. */
export function clearPersistedData(): void {
  storageKeys.forEach((k) => window.localStorage.removeItem(k));
}

export interface CrudState<T extends { id: string }> {
  items: T[];
  add: (item: T) => void;
  addMany: (items: T[]) => void;
  update: (id: string, patch: Partial<T>) => void;
  remove: (id: string) => void;
  removeWhere: (predicate: (item: T) => boolean) => void;
  /** Insert or replace by the store key (defaults to id). Prevents duplicate records. */
  upsertMany: (items: T[]) => void;
  updateWhere: (predicate: (item: T) => boolean, patch: (item: T) => Partial<T>) => void;
}

export function createCrudStore<T extends { id: string }>(name: string, initial: () => T[], keyOf: (item: T) => string = (i) => i.id) {
  const store = create<CrudState<T>>()(
    persist(
      (set) => ({
        items: initial(),
        add: (item) => set((s) => ({ items: [...s.items, item] })),
        addMany: (items) => set((s) => ({ items: [...s.items, ...items] })),
        update: (id, patch) => set((s) => ({ items: s.items.map((i) => (i.id === id ? { ...i, ...patch } : i)) })),
        remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
        removeWhere: (predicate) => set((s) => ({ items: s.items.filter((i) => !predicate(i)) })),
        updateWhere: (predicate, patch) =>
          set((s) => ({ items: s.items.map((i) => (predicate(i) ? { ...i, ...patch(i) } : i)) })),
        upsertMany: (incoming) =>
          set((s) => {
            const map = new Map(s.items.map((i) => [keyOf(i), i]));
            incoming.forEach((i) => {
              const existing = map.get(keyOf(i));
              map.set(keyOf(i), existing ? { ...i, id: existing.id } : i);
            });
            return { items: Array.from(map.values()) };
          }),
      }),
      { name, version: 1, skipHydration: true, storage: safeStorage(), partialize: (s) => ({ items: s.items }) },
    ),
  );
  registerPersisted(name, () => store.persist.rehydrate());
  return store;
}

export { safeStorage };

