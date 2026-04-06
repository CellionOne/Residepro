import { Building2, ChartBar, Users, ShieldCheck } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";

export default function Landing() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between border-b bg-card">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tight">ResidePro</span>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={login}
            className="text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
          >
            Log In
          </button>
          <button
            onClick={login}
            className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
          >
            Get Started
          </button>
        </div>
      </header>

      <main className="flex-1 flex flex-col">
        <section className="py-24 px-6 max-w-5xl mx-auto flex flex-col items-center text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground max-w-3xl mb-6">
            Institutional Asset Management for University Hostels
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10">
            The financial and operational intelligence layer for bed-space investments, occupancy tracking, and investor reporting.
          </p>
          <div className="flex gap-4">
            <button
              onClick={login}
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              Access Dashboard
            </button>
            <button
              onClick={login}
              className="inline-flex h-11 items-center justify-center rounded-md border border-input bg-background px-8 text-sm font-medium shadow-sm transition-colors hover:bg-accent hover:text-accent-foreground"
            >
              Request Demo
            </button>
          </div>
        </section>

        <section className="bg-muted py-24 px-6">
          <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8">
            <div className="bg-card p-6 rounded-xl shadow-sm border">
              <ChartBar className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold mb-2">Financial Intelligence</h3>
              <p className="text-muted-foreground text-sm">
                Track gross revenue, net performance, and room-equivalent metrics with precision.
              </p>
            </div>
            <div className="bg-card p-6 rounded-xl shadow-sm border">
              <Users className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold mb-2">Investor Portfolios</h3>
              <p className="text-muted-foreground text-sm">
                Manage ownership records, distribute statements, and track exco vs public quotas.
              </p>
            </div>
            <div className="bg-card p-6 rounded-xl shadow-sm border">
              <ShieldCheck className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold mb-2">Operational Authority</h3>
              <p className="text-muted-foreground text-sm">
                Maintain accurate bed-space inventory, occupancy snapshots, and facility status.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground bg-card">
        <p>&copy; {new Date().getFullYear()} ResidePro. All rights reserved.</p>
      </footer>
    </div>
  );
}
