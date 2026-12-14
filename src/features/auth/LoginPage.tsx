"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { Eye, EyeOff, GraduationCap, Lock, Mail, ShieldCheck, UserRound, Users } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { Button } from "@/components/ui/Button";
import { Field, FormError, inputCls } from "@/components/ui/Form";
import { DEMO_ACCOUNTS, DEMO_PASSWORD, SCHOOL_NAME } from "@/constants";
import { loginSchema, type LoginFormValues } from "@/lib/schemas";
import { authenticate } from "@/services/authService";
import { useAuthStore } from "@/stores/authStore";
import type { Role, Session } from "@/types";

const ICONS: Record<Role, typeof Users> = { admin: ShieldCheck, teacher: UserRound, student: Users };

export function LoginPage() {
  const router = useRouter();
  const session = useAuthStore((s) => s.session);
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const form = useForm<LoginFormValues>({ resolver: zodResolver(loginSchema), defaultValues: { email: "", password: "", remember: true } });
  const { register, handleSubmit, setValue, formState } = form;

  useEffect(() => {
    if (session) router.replace("/dashboard");
  }, [session, router]);

  const login = useMutation({
    mutationFn: async (v: LoginFormValues): Promise<{ session: Session; remember: boolean }> => {
      await new Promise((r) => setTimeout(r, 450)); // simulated network latency
      const res = authenticate(v.email, v.password);
      if (!res.ok) throw new Error(res.error);
      return { session: res.data, remember: v.remember };
    },
    onSuccess: ({ session: s, remember }) => {
      useAuthStore.getState().login(s, remember);
      toast.success(`Welcome back, ${s.name.split(" ")[0]}!`);
      router.replace("/dashboard");
    },
    onError: (e: Error) => setError(e.message),
  });

  const submit = handleSubmit((v) => {
    setError(null);
    login.mutate(v);
  });

  const quickLogin = (email: string) => {
    setValue("email", email, { shouldValidate: true });
    setValue("password", DEMO_PASSWORD, { shouldValidate: true });
    setError(null);
    login.mutate({ email, password: DEMO_PASSWORD, remember: form.getValues("remember") });
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#312e81] via-primary to-secondary p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute -bottom-32 -left-20 h-96 w-96 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-white/15 backdrop-blur">
            <GraduationCap className="h-6 w-6" />
          </div>
          <span className="text-lg font-semibold">{SCHOOL_NAME}</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-4xl font-semibold leading-tight">Run your whole institution from one calm workspace.</h1>
          <p className="mt-4 text-white/80">Students, teachers, classes, attendance, grades, timetables and fees — all connected, all in your browser.</p>
          <ul className="mt-8 space-y-3 text-sm text-white/90">
            {["Role-based experiences for admins, teachers & students", "Conflict-free timetable scheduling", "Live analytics across every module"].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-white/70" /> {t}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative text-xs text-white/60">Frontend portfolio simulation · no real authentication or data storage.</p>
      </div>

      <div className="flex items-center justify-center px-4 py-10 sm:px-8">
        <motion.div className="w-full max-w-md" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
          <div className="mb-8 flex items-center gap-2 lg:hidden">
            <div className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-white">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="font-semibold">{SCHOOL_NAME}</span>
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted">Use a demo account below or enter its credentials.</p>

          <div className="mt-6 grid gap-2 sm:grid-cols-3">
            {DEMO_ACCOUNTS.map((a) => {
              const Icon = ICONS[a.role];
              return (
                <button key={a.role} type="button" onClick={() => quickLogin(a.email)} disabled={login.isPending} className="group rounded-xl border border-line bg-surface p-3 text-left transition hover:border-primary hover:shadow-md disabled:opacity-60">
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-primary-soft text-primary">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="mt-2 block text-sm font-semibold">{a.label}</span>
                  <span className="block text-[11px] leading-snug text-muted">{a.blurb}</span>
                </button>
              );
            })}
          </div>

          <div className="my-6 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            <FormError message={error} />
            <Field label="Email" error={formState.errors.email?.message}>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input type="email" autoComplete="email" placeholder="you@northfield.edu" className={`${inputCls} pl-9`} {...register("email")} />
              </div>
            </Field>
            <Field label="Password" error={formState.errors.password?.message}>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input type={show ? "text" : "password"} autoComplete="current-password" placeholder="••••••••" className={`${inputCls} px-9`} {...register("password")} />
                <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-ink" aria-label={show ? "Hide password" : "Show password"}>
                  {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm text-muted">
              <input type="checkbox" className="h-4 w-4 rounded border-line accent-[var(--primary)]" {...register("remember")} /> Remember me on this device
            </label>
            <Button type="submit" className="w-full" loading={login.isPending}>
              Sign in
            </Button>
          </form>
          <p className="mt-6 rounded-lg bg-surface2 p-3 text-xs text-muted">
            Demo password for every account: <code className="font-semibold text-ink">{DEMO_PASSWORD}</code>. Teachers and students created by an administrator can sign in with their email too.
          </p>
        </motion.div>
      </div>
    </div>
  );
}

