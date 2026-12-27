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
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center px-6 py-16">
      <Link href="/" className="mb-8 text-lg font-semibold tracking-tight">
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
    </main>
  );
}
