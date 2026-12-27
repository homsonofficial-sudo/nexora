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

export function AuthForm({ mode, next }: { mode: Mode; next?: string }) {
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
          ? await registerAction(values)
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
      </div>
      <div className="relative w-full max-w-sm rounded-2xl border border-border bg-surface p-8 shadow-[0_8px_40px_-12px_rgba(23,28,43,0.18)]">
      <Link href="/" className="mb-8 flex items-center gap-2.5 text-lg font-semibold tracking-tight">
        <span className="flex size-8 items-center justify-center rounded-[9px] bg-accent text-sm font-bold text-accent-foreground">
          N
        </span>
        NEXORA
      </Link>
      <h1 className="text-2xl font-semibold tracking-tight">{config.title}</h1>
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
