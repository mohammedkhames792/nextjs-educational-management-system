"use client";

import { motion } from "framer-motion";
import { ShieldAlert } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { Splash } from "@/components/Providers";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/Misc";
import { ROUTE_ROLES } from "@/constants";
import { useAuthStore } from "@/stores/authStore";
import { useUiStore } from "@/stores/uiStore";
import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

/** Protected-route wrapper. Frontend-only guard: demo simulation, not real security. */
export function AppShell({ children }: { children: ReactNode }) {
  const session = useAuthStore((s) => s.session);
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (!session) router.replace("/login");
  }, [session, router]);

  useEffect(() => {
    useUiStore.getState().setSidebarOpen(false);
  }, [pathname]);

  if (!session) return <Splash />;
  const segment = pathname.split("/")[1] ?? "";
  const allowed = ROUTE_ROLES[segment]?.includes(session.role) ?? true;

  return (
    <div className="min-h-screen">
      <Sidebar />
      <div className="lg:pl-64">
        <Topbar />
        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6">
          {allowed ? (
            <motion.div key={pathname} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
              {children}
            </motion.div>
          ) : (
            <EmptyState
              icon={ShieldAlert}
              title="Access restricted"
              text={`Your ${session.role} role doesn't have permission to open this page.`}
              action={
                <Link href="/dashboard">
                  <Button>Back to overview</Button>
                </Link>
              }
            />
          )}
        </main>
      </div>
    </div>
  );
}

