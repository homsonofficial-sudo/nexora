"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { OAuthButtons } from "@/components/auth/oauth-buttons";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import {
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from "@/lib/validations/auth";
import {
  forgotPasswordAction,
  loginAction,
  registerAction,
  resetPasswordAction,
  type ActionResult,
} from "@/actions/auth";

type Mode = "login" | "register" | "forgot" | "reset";

const CONFIG = {
  login: { title: "Sign in to NEXORA", submit: "Sign in", schema: loginSchema },
  register: { title: "Create your account", submit: "Create account", schema: registerSchema },
  forgot: { title: "Reset your password", submit: "Send reset link", schema: forgotPasswordSchema },
  reset: { title: "Choose a new password", submit: "Update password", schema: resetPasswordSchema },
} as const;

export function AuthForm({ mode, next, notice }: { mode: Mode; next?: string; notice?: string }) {
  const config = CONFIG[mode];
  const [result, setResult] = useState<ActionResult | null>(null);
  const form = useForm<Record<string, string>>({
    resolver: zodResolver(config.schema as never) as unknown as Resolver<Record<string, string>>,
  });
  const errors = form.formState.errors;

  async function onSubmit(values: Record<string, string>) {
    setResult(null);
    const res =
      mode === "login"
        ? await loginAction(values, next)
        : mode === "register"
          ? await registerAction(values, next)
          : mode === "forgot"
            ? await forgotPasswordAction(values)
            : await resetPasswordAction(values);
    if (res) setResult(res);
  }

  return (
    <main className="relative flex w-full flex-1 flex-col items-center justify-center overflow-hidden px-6 py-16">
      {/* Minimal themed backdrop: dot grid fading at the edges, two soft
          colour washes in the brand accent and success tones. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_45%,black,transparent)]" />
        <div className="absolute -top-32 left-1/2 h-72 w-72 -translate-x-[85%] rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute -bottom-40 left-1/2 h-80 w-80 translate-x-[15%] rounded-full bg-success/10 blur-3xl" />
        {/* Faint product motifs: a Kanban column with task cards on the
            left, an analytics line chart on the right, small rings and
            plus marks scattered between. Hidden on small screens. */}
        <svg className="absolute left-[6%] top-1/2 hidden -translate-y-1/2 lg:block" width="190" height="340" viewBox="0 0 190 340" fill="none">
          <rect x="1" y="1" width="188" height="338" rx="14" stroke="var(--border)" strokeDasharray="5 6" />
          <circle cx="26" cy="30" r="5" fill="var(--accent)" opacity="0.35" />
          <rect x="42" y="25" width="70" height="9" rx="4.5" fill="var(--border)" />
          {[0, 1, 2].map((i) => (
            <g key={i} opacity={1 - i * 0.28}>
              <rect x="18" y={58 + i * 92} width="154" height="76" rx="10" fill="var(--surface)" stroke="var(--border)" />
              <rect x="32" y={74 + i * 92} width="86" height="8" rx="4" fill="var(--border)" />
              <rect x="32" y={92 + i * 92} width="56" height="8" rx="4" fill="var(--border)" opacity="0.7" />
              <rect x="32" y={112 + i * 92} width="34" height="10" rx="5" fill="var(--accent)" opacity="0.22" />
              <circle cx="150" cy={117 + i * 92} r="8" fill="var(--success)" opacity="0.25" />
            </g>
          ))}
        </svg>
        <svg className="absolute right-[6%] top-1/2 hidden -translate-y-1/2 lg:block" width="210" height="300" viewBox="0 0 210 300" fill="none">
          <rect x="1" y="1" width="208" height="188" rx="14" fill="var(--surface)" fillOpacity="0.55" stroke="var(--border)" strokeDasharray="5 6" />
          <rect x="22" y="24" width="74" height="9" rx="4.5" fill="var(--border)" />
          <polyline points="24,150 62,118 96,132 130,86 164,64 188,44" stroke="var(--accent)" strokeOpacity="0.45" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 150 L62 118 L96 132 L130 86 L164 64 L188 44 L188 168 L24 168 Z" fill="var(--accent)" opacity="0.07" />
          {[24, 62, 96, 130, 164, 188].map((x, i) => (
            <circle key={x} cx={x} cy={[150, 118, 132, 86, 64, 44][i]} r="4" fill="var(--surface)" stroke="var(--accent)" strokeOpacity="0.55" strokeWidth="2" />
          ))}
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={22 + i * 46} y={232 - i * 14} width="26" height={52 + i * 14} rx="6" fill={i === 3 ? "var(--success)" : "var(--accent)"} opacity={0.14 + i * 0.07} />
          ))}
        </svg>
        <svg className="absolute left-[24%] top-[14%] hidden md:block" width="54" height="54" viewBox="0 0 54 54" fill="none">
          <circle cx="27" cy="27" r="24" stroke="var(--accent)" strokeOpacity="0.28" strokeWidth="2" strokeDasharray="4 6" />
          <circle cx="27" cy="27" r="4" fill="var(--accent)" opacity="0.35" />
        </svg>
        <svg className="absolute bottom-[13%] right-[25%] hidden md:block" width="40" height="40" viewBox="0 0 40 40" fill="none">
          <circle cx="20" cy="20" r="17" stroke="var(--success)" strokeOpacity="0.35" strokeWidth="2" />
        </svg>
        <span className="absolute left-[31%] bottom-[18%] hidden select-none text-xl font-light text-accent/35 md:block">+</span>
        <span className="absolute right-[32%] top-[16%] hidden select-none text-xl font-light text-success/40 md:block">+</span>
        <span className="absolute left-[16%] top-[10%] hidden select-none text-base font-light text-muted-foreground/40 lg:block">+</span>
        <span className="absolute bottom-[9%] right-[15%] hidden select-none text-base font-light text-accent/30 lg:block">+</span>
      </div>
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-surface p-8 shadow-[0_8px_40px_-12px_rgba(23,28,43,0.18)]">
      <Link href="/" className="mb-8 flex items-center gap-2.5 text-lg font-semibold tracking-tight">
        <span className="flex size-8 items-center justify-center rounded-[9px] bg-accent text-sm font-bold text-accent-foreground">
          N
        </span>
        NEXORA
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">{config.title}</h1>
      {notice && (
        <p role="alert" className="mt-4 rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          {notice}
        </p>
      )}
      <form onSubmit={form.handleSubmit(onSubmit)} className="mt-8 space-y-4" noValidate>
        {mode === "register" && (
          <div className="space-y-2">
            <Label htmlFor="fullName">Full name</Label>
            <Input id="fullName" autoComplete="name" {...form.register("fullName")} />
            {errors.fullName && <p className="text-sm text-red-600">{String(errors.fullName.message)}</p>}
          </div>
        )}
        {mode !== "reset" && (
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" {...form.register("email")} />
            {errors.email && <p className="text-sm text-red-600">{String(errors.email.message)}</p>}
          </div>
        )}
        {mode !== "forgot" && (
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              {...form.register("password")}
            />
            {errors.password && <p className="text-sm text-red-600">{String(errors.password.message)}</p>}
          </div>
        )}
        {result && !result.ok && (
          <p role="alert" className="rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            {result.error}
          </p>
        )}
        {result?.ok && result.message && (
          <p role="status" className="rounded-[10px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
            {result.message}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={form.formState.isSubmitting}>
          {form.formState.isSubmitting ? "Please wait…" : config.submit}
        </Button>
      </form>
      {(mode === "login" || mode === "register") && (
        <div className="mt-6">
          <OAuthButtons next={next} />
        </div>
      )}
      <div className="mt-6 space-y-2 text-sm text-muted-foreground">
        {mode === "login" && (
          <>
            <p>
              New to NEXORA?{" "}
              <Link className="font-medium text-accent" href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"}>
                Create an account
              </Link>
            </p>
            <p>
              <Link className="font-medium text-accent" href="/forgot-password">
                Forgot your password?
              </Link>
            </p>
          </>
        )}
        {mode === "register" && (
          <p>
            Already have an account?{" "}
            <Link className="font-medium text-accent" href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"}>
              Sign in
            </Link>
          </p>
        )}
        {(mode === "forgot" || mode === "reset") && (
          <p>
            <Link className="font-medium text-accent" href="/login">
              Back to sign in
            </Link>
          </p>
        )}
      </div>
      </div>
    </main>
  );
}
