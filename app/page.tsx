import {
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  FolderKanban,
  Layers,
  MessageSquare,
  ShieldCheck,
  SquareKanban,
  Users,
} from "lucide-react";
import { Reveal } from "@/components/landing/reveal";
import { Button } from "@/components/ui/button";

const BENEFITS = [
  {
    icon: Layers,
    title: "One home for every team",
    body: "Create a workspace for your startup, your class project, or your freelance clients. Everything for that team lives in one place — nothing scattered across chats and spreadsheets.",
  },
  {
    icon: SquareKanban,
    title: "See work move, not stall",
    body: "Drag tasks from To do to Done on a board everyone can read at a glance. Priorities, deadlines and owners are on every card, so standups take minutes, not meetings.",
  },
  {
    icon: Users,
    title: "Invite people in seconds",
    body: "Send an email invitation, choose their role, done. Owners and admins run the workspace, members get work done, viewers can follow along without touching anything.",
  },
  {
    icon: BarChart3,
    title: "Know if you're actually on track",
    body: "Completion rates, who's overloaded, what's overdue, what's due this week — your dashboard answers it from your real work, updated the moment anything changes.",
  },
  {
    icon: MessageSquare,
    title: "Discuss where the work is",
    body: "Comments live on the task itself, not buried in a chat thread. Decisions, questions and context stay attached to the thing they were about.",
  },
  {
    icon: Bell,
    title: "Never miss your next move",
    body: "Get notified the moment a task lands on you or someone replies. Your inbox keeps every assignment and update in one calm list.",
  },
] as const;

const STEPS = [
  {
    title: "Create your workspace",
    body: "Sign up with email or Google and name your workspace. You're in within a minute — no setup calls, no credit card.",
  },
  {
    title: "Invite your team",
    body: "Add teammates by email and pick what each person can do. They join with one click from their inbox.",
  },
  {
    title: "Plan, assign, ship",
    body: "Break projects into tasks, assign owners and deadlines, and watch progress on the board and dashboard.",
  },
] as const;

const BOARD_PREVIEW = [
  {
    column: "To do",
    dot: "bg-muted-foreground/50",
    cards: [
      { title: "Design onboarding flow", tag: "High", tagClass: "bg-amber-100 text-amber-800" },
      { title: "Write launch announcement", tag: "Medium", tagClass: "bg-accent/10 text-accent" },
    ],
  },
  {
    column: "In progress",
    dot: "bg-accent",
    cards: [
      { title: "Build billing page", tag: "Urgent", tagClass: "bg-red-100 text-red-700" },
      { title: "Interview 3 beta users", tag: "Medium", tagClass: "bg-accent/10 text-accent" },
    ],
  },
  {
    column: "Done",
    dot: "bg-success",
    cards: [
      { title: "Ship workspace invites", tag: "Done", tagClass: "bg-emerald-100 text-emerald-800" },
      { title: "Set up analytics", tag: "Done", tagClass: "bg-emerald-100 text-emerald-800" },
    ],
  },
] as const;

export default function Home() {
  return (
    <main className="relative flex-1 overflow-hidden">
      {/* Backdrop */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--border)_1px,transparent_0)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_80%_50%_at_50%_0%,black,transparent)]" />
        <div className="absolute -top-40 left-1/2 h-96 w-96 -translate-x-[90%] rounded-full bg-accent/15 blur-3xl" />
        <div className="absolute -top-24 left-1/2 h-80 w-80 translate-x-[20%] rounded-full bg-success/10 blur-3xl" />
      </div>

      <div className="relative mx-auto w-full max-w-6xl px-6">
        <header className="flex items-center justify-between py-6">
          <span className="flex items-center gap-2.5 text-lg font-semibold tracking-tight">
            <span className="flex size-8 items-center justify-center rounded-[9px] bg-accent text-sm font-bold text-accent-foreground">
              N
            </span>
            NEXORA
          </span>
          <nav className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <a href="#features">Features</a>
            </Button>
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <a href="#how">How it works</a>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <a href="/login">Sign in</a>
            </Button>
            <Button asChild size="sm">
              <a href="/register">Get started</a>
            </Button>
          </nav>
        </header>

        {/* Hero */}
        <section className="pb-16 pt-14 text-center sm:pt-20">
          <Reveal>
          <p className="mx-auto inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-muted-foreground">
            <span className="size-1.5 rounded-full bg-success" aria-hidden />
            Free to start · No credit card required
          </p>
          </Reveal>
          <Reveal delay={100}>
          <h1 className="mx-auto mt-6 max-w-3xl text-4xl font-semibold leading-tight tracking-tight sm:text-6xl">
            Your team&apos;s work, finally{" "}
            <span className="text-accent">in one clear place</span>
          </h1>
          </Reveal>
          <Reveal delay={200}>
          <p className="mx-auto mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            NEXORA brings your projects, tasks and teammates together in a
            calm workspace that shows you exactly what&apos;s happening —
            what&apos;s due, who&apos;s on it, and whether you&apos;re on
            track. Less chasing updates. More getting things done.
          </p>
          </Reveal>
          <Reveal delay={300}>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Button asChild size="lg">
              <a href="/register">
                Create your workspace <ArrowRight aria-hidden />
              </a>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <a href="#features">See what you get</a>
            </Button>
          </div>
          </Reveal>
          <Reveal delay={400}>
          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-muted-foreground">
            {["Set up in a minute", "Invite by email", "Works on phone and desktop"].map(
              (item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Check className="size-4 text-success" aria-hidden /> {item}
                </li>
              ),
            )}
          </ul>
          </Reveal>
        </section>

        {/* Product preview */}
        <section aria-label="NEXORA board preview" className="pb-24">
          <Reveal>
          <div className="mx-auto max-w-4xl rounded-2xl border border-border bg-surface p-4 shadow-[0_24px_70px_-24px_rgba(23,28,43,0.28)] sm:p-6">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div className="flex items-center gap-2">
                <FolderKanban className="size-4 text-accent" aria-hidden />
                <span className="text-sm font-semibold">Product launch</span>
              </div>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                68% complete
              </span>
            </div>
            <div className="grid gap-4 pt-5 sm:grid-cols-3">
              {BOARD_PREVIEW.map(({ column, dot, cards }) => (
                <div key={column}>
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    <span className={`size-2 rounded-full ${dot}`} aria-hidden />
                    {column}
                    <span className="font-normal">{cards.length}</span>
                  </p>
                  <div className="mt-3 space-y-3">
                    {cards.map((card) => (
                      <div
                        key={card.title}
                        className="rounded-[12px] border border-border bg-background p-3.5"
                      >
                        <p className="text-sm font-medium leading-snug">{card.title}</p>
                        <span
                          className={`mt-2.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${card.tagClass}`}
                        >
                          {card.tag}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-muted-foreground">
            A glimpse of the board — your real projects, tasks and deadlines live here.
          </p>
          </Reveal>
        </section>

        {/* Benefits */}
        <section id="features" className="scroll-mt-10 pb-24">
          <Reveal>
          <h2 className="mx-auto max-w-2xl text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Everything a small team needs, nothing it doesn&apos;t
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-center text-muted-foreground">
            Built for teams that would rather ship than manage their
            management tool.
          </p>
          </Reveal>
          <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {BENEFITS.map(({ icon: Icon, title, body }, i) => (
              <Reveal key={title} delay={(i % 3) * 120}>
              <article className="h-full rounded-[14px] border border-border bg-surface p-6">
                <span className="flex size-10 items-center justify-center rounded-[10px] bg-accent/10">
                  <Icon className="size-5 text-accent" aria-hidden />
                </span>
                <h3 className="mt-4 font-semibold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
              </article>
              </Reveal>
            ))}
          </div>
        </section>

        {/* How it works */}
        <section id="how" className="scroll-mt-10 pb-24">
          <Reveal>
          <h2 className="text-center text-3xl font-semibold tracking-tight sm:text-4xl">
            Up and running in three steps
          </h2>
          </Reveal>
          <ol className="mt-12 grid gap-4 sm:grid-cols-3">
            {STEPS.map((step, i) => (
              <Reveal key={step.title} delay={i * 140}>
              <li className="h-full rounded-[14px] border border-border bg-surface p-6">
                <span className="flex size-9 items-center justify-center rounded-full bg-accent text-sm font-semibold text-accent-foreground">
                  {i + 1}
                </span>
                <h3 className="mt-4 font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.body}</p>
              </li>
              </Reveal>
            ))}
          </ol>
        </section>

        {/* Privacy */}
        <section className="pb-24">
          <Reveal>
          <div className="flex flex-col items-start gap-5 rounded-2xl border border-border bg-surface p-8 sm:flex-row sm:items-center">
            <span className="flex size-12 shrink-0 items-center justify-center rounded-[12px] bg-success/10">
              <ShieldCheck className="size-6 text-success" aria-hidden />
            </span>
            <div>
              <h2 className="text-xl font-semibold tracking-tight">
                Your workspace is private by default
              </h2>
              <p className="mt-1.5 max-w-2xl text-sm leading-6 text-muted-foreground">
                Only people you invite can see your projects and tasks, and
                each person sees exactly what their role allows. Viewers
                can&apos;t change anything, and nobody outside your workspace
                can peek in. Your team&apos;s work stays your team&apos;s.
              </p>
            </div>
          </div>
          </Reveal>
        </section>

        {/* Final CTA */}
        <section className="pb-24 text-center">
          <Reveal>
          <h2 className="mx-auto max-w-2xl text-3xl font-semibold tracking-tight sm:text-4xl">
            Give your team a calmer way to get things done
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
            Create your workspace today and invite your first teammate before
            your coffee gets cold.
          </p>
          <div className="mt-8">
            <Button asChild size="lg">
              <a href="/register">
                Create your workspace <ArrowRight aria-hidden />
              </a>
            </Button>
          </div>
          </Reveal>
        </section>

        <footer className="flex flex-col items-center justify-between gap-3 border-t border-border py-8 text-sm text-muted-foreground sm:flex-row">
          <span className="flex items-center gap-2 font-semibold text-foreground">
            <span className="flex size-6 items-center justify-center rounded-md bg-accent text-[11px] font-bold text-accent-foreground">
              N
            </span>
            NEXORA
          </span>
          <p>Workspaces, projects and tasks — clear, calm, together.</p>
          <a href="/login" className="font-medium text-accent hover:underline">
            Sign in
          </a>
        </footer>
      </div>
    </main>
  );
}
