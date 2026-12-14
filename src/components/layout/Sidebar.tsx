"use client";

import { AnimatePresence, motion } from "framer-motion";
import { GraduationCap, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NAV, SCHOOL_NAME } from "@/constants";
import { useScope } from "@/hooks/useScope";
import { useVisibleNotifications } from "@/hooks/useNotifications";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/uiStore";

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const scope = useScope();
  const { unread } = useVisibleNotifications();
  return (
    <nav className="scroll-thin flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Main navigation">
      {NAV[scope.role].map((item) => {
        const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href + "/"));
        return (
          <Link
            key={item.label}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition",
              active ? "bg-primary text-white shadow-sm" : "text-muted hover:bg-surface2 hover:text-ink",
            )}
          >
            <item.icon className="h-[18px] w-[18px] shrink-0" />
            <span className="flex-1 truncate">{item.label}</span>
            {item.href === "/notifications" && unread > 0 && (
              <span className={cn("rounded-full px-1.5 text-[10px] font-semibold", active ? "bg-white/25" : "bg-danger text-white")}>{unread}</span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex h-16 items-center gap-3 border-b border-line px-5">
      <div className="grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-primary to-secondary text-white shadow">
        <GraduationCap className="h-5 w-5" />
      </div>
      <div className="leading-tight">
        <p className="text-sm font-semibold">{SCHOOL_NAME}</p>
        <p className="text-[11px] text-muted">Education Management</p>
      </div>
    </div>
  );
}

function Footer() {
  return (
    <div className="border-t border-line p-4">
      <div className="rounded-xl bg-primary-soft p-3 text-xs text-primary">
        <p className="font-semibold">Local demo environment</p>
        <p className="mt-0.5 opacity-80">Data is simulated and stored in your browser only.</p>
      </div>
    </div>
  );
}

export function Sidebar() {
  const { sidebarOpen, setSidebarOpen } = useUiStore();
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-line bg-surface lg:flex">
        <Brand />
        <NavList />
        <Footer />
      </aside>
      <AnimatePresence>
        {sidebarOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div className="absolute inset-0 bg-black/50" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setSidebarOpen(false)} />
            <motion.aside
              className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col border-r border-line bg-surface shadow-2xl"
              initial={{ x: -300 }}
              animate={{ x: 0 }}
              exit={{ x: -300 }}
              transition={{ type: "tween", duration: 0.2 }}
            >
              <button className="absolute right-3 top-4 rounded-lg p-1 text-muted hover:bg-surface2" onClick={() => setSidebarOpen(false)} aria-label="Close navigation">
                <X className="h-5 w-5" />
              </button>
              <Brand />
              <NavList onNavigate={() => setSidebarOpen(false)} />
              <Footer />
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}

