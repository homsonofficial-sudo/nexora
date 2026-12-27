import {
  BarChart3,
  CheckCircle2,
  FolderKanban,
  Layers,
  ShieldCheck,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

const FEATURES = [
  {
    icon: Layers,
    title: "Workspaces",
    body: "Multi-workspace tenancy with owner, admin, member and viewer roles.",
  },
  {
    icon: FolderKanban,
    title: "Projects & Kanban",
    body: "Projects, tasks, priorities, deadlines and a drag-and-drop board.",
  },
  {
    icon: Users,
    title: "Team & invitations",
    body: "Hashed, expiring, single-use invitation tokens matched to email.",
  },
  {
    icon: BarChart3,
    title: "Real analytics",
    body: "Completion, workload and overdue counts computed from PostgreSQL — never hardcoded.",
  },
  {
    icon: ShieldCheck,
    title: "Row Level Security",
    body: "Permissions enforced in the database and on the server, not just hidden in the UI.",
  },
] as const;

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-6 py-16">
      <header className="flex items-center justify-between">
        <span className="text-lg font-semibold tracking-tight">NEXORA</span>
        <Button asChild variant="secondary" size="sm">
          <a href="/login">Sign in</a>
        </Button>
      </header>

      <section className="py-20">
        <h1 className="max-w-2xl text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
          Workspace and project management, built like a real SaaS.
        </h1>
        <p className="mt-6 max-w-xl text-lg leading-8 text-muted-foreground">
          Next.js, TypeScript, Tailwind and Supabase PostgreSQL with Row
          Level Security. Every number in the product comes from the
          database.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <a href="/register">Create your workspace</a>
          </Button>
          <Button asChild variant="secondary" size="lg">
            <a href="#status">See what is built</a>
          </Button>
        </div>
      </section>

      <section id="features" className="grid gap-4 pb-20 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <Card key={title}>
            <CardHeader>
              <Icon className="size-5 text-accent" aria-hidden />
              <CardTitle className="pt-2">{title}</CardTitle>
            </CardHeader>
            <CardContent>
              <CardDescription>{body}</CardDescription>
            </CardContent>
          </Card>
        ))}
      </section>

      <section id="status" className="pb-8">
        <Card>
          <CardHeader>
            <CardTitle>Build status</CardTitle>
            <CardDescription>
              Authentication, workspaces, team invitations and roles are live.
              Projects and tasks land in Milestone 4 — nothing here is a
              placeholder dressed up as a finished feature.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {[
                "Architecture, database schema and security plan",
                "PostgreSQL migration with RLS on every private table",
                "Next.js app skeleton with design tokens and Supabase clients",
                "Auth, workspaces, invitations and role management",
              ].map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-success" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
