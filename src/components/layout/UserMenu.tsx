"use client";

import { LogOut, Settings, UserCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Misc";
import { useScope } from "@/hooks/useScope";
import { useAuthStore } from "@/stores/authStore";

const ROLE_LABEL = { admin: "Administrator", teacher: "Teacher", student: "Student" };

export function UserMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const scope = useScope();
  const session = scope.session;

  useEffect(() => {
    const close = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!session) return null;
  const avatar = scope.teacher?.avatarUrl || scope.student?.avatarUrl || "";
  const item = "flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-surface2";
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} className="flex items-center gap-2 rounded-full p-0.5 pr-2 transition hover:bg-surface2" aria-label="User menu" aria-expanded={open}>
        <Avatar name={session.name} src={avatar} size={34} />
        <span className="hidden text-left leading-tight lg:block">
          <span className="block max-w-32 truncate text-sm font-medium">{session.name}</span>
          <span className="block text-[11px] text-muted">{ROLE_LABEL[session.role]}</span>
        </span>
      </button>
      {open && (
        <div className="absolute right-0 top-12 z-40 w-60 rounded-2xl border border-line bg-surface p-2 shadow-2xl">
          <div className="border-b border-line px-3 pb-2 pt-1">
            <p className="truncate text-sm font-semibold">{session.name}</p>
            <p className="truncate text-xs text-muted">{session.email}</p>
          </div>
          <div className="pt-1">
            <Link href="/profile" onClick={() => setOpen(false)} className={item}>
              <UserCircle className="h-4 w-4" /> My profile
            </Link>
            {scope.isAdmin && (
              <Link href="/settings" onClick={() => setOpen(false)} className={item}>
                <Settings className="h-4 w-4" /> Settings
              </Link>
            )}
            <button
              className={`${item} text-danger-ink`}
              onClick={() => {
                useAuthStore.getState().logout();
                toast.success("Signed out successfully");
                router.replace("/login");
              }}
            >
              <LogOut className="h-4 w-4" /> Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

