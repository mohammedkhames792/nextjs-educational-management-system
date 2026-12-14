"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { GraduationCap } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { Toaster } from "sonner";
import { useAuthStore } from "@/stores/authStore";
import { hydrateAllStores } from "@/stores/createCrudStore";
import { useUiStore } from "@/stores/uiStore";

export function Splash() {
  return (
    <div className="grid min-h-screen place-items-center bg-bg">
      <div className="flex flex-col items-center gap-3">
        <div className="grid h-12 w-12 animate-pulse place-items-center rounded-2xl bg-primary text-white shadow-lg">
          <GraduationCap className="h-6 w-6" />
        </div>
        <p className="text-sm text-muted">Loading your workspace…</p>
      </div>
    </div>
  );
}

export function Providers({ children }: { children: ReactNode }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false } } }));
  const ready = useAuthStore((s) => s.ready);
  const theme = useUiStore((s) => s.theme);

  useEffect(() => {
    let active = true;
    hydrateAllStores().then(() => {
      if (active) useAuthStore.getState().hydrate();
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (ready) document.documentElement.classList.toggle("dark", theme === "dark");
  }, [ready, theme]);

  return (
    <QueryClientProvider client={client}>
      {ready ? children : <Splash />}
      <Toaster position="top-right" richColors closeButton theme={theme} />
    </QueryClientProvider>
  );
}

