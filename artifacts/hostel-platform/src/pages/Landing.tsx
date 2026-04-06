import { Building2, ChartBar, Users, ShieldCheck, MapPin, BedDouble, Calendar } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { useListPublicOfferings } from "@workspace/api-client-react";
import type { PublicOffering } from "@workspace/api-client-react";

const DEMO_ROLES = [
  { role: "super_admin",      label: "Super Admin",        desc: "Full platform access",              color: "bg-slate-800 hover:bg-slate-700 text-white" },
  { role: "university_admin", label: "University Admin",   desc: "All management pages",              color: "bg-blue-700 hover:bg-blue-600 text-white" },
  { role: "property_manager", label: "Property Manager",   desc: "Properties, rooms, expenses",       color: "bg-teal-700 hover:bg-teal-600 text-white" },
  { role: "finance_officer",  label: "Finance Officer",    desc: "Revenue, periods, statements",      color: "bg-green-700 hover:bg-green-600 text-white" },
  { role: "auditor",          label: "Auditor",            desc: "Read-only across all pages",        color: "bg-amber-700 hover:bg-amber-600 text-white" },
  { role: "investor",         label: "Investor",           desc: "Investor portal & statements",      color: "bg-purple-700 hover:bg-purple-600 text-white" },
] as const;

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

function offeringTypeLabel(t: string) {
  if (t === "lease") return "Lease";
  if (t === "outright") return "Outright Sale";
  return t;
}

function OfferingCard({ offering }: { offering: PublicOffering }) {
  return (
    <div className="bg-card border rounded-xl p-5 flex flex-col gap-3 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-foreground leading-snug">{offering.name}</h3>
        <span className="shrink-0 px-2 py-0.5 text-xs rounded-full bg-green-100 text-green-800 font-medium">Open</span>
      </div>
      {offering.residenceName && (
        <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
          <MapPin className="w-3.5 h-3.5 shrink-0" />
          <span>{offering.residenceName}{offering.residenceCampus ? ` — ${offering.residenceCampus}` : ""}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-3 text-sm text-muted-foreground">
        <div className="flex items-center gap-1.5">
          <BedDouble className="w-3.5 h-3.5 shrink-0" />
          <span>{offering.totalBedSpacesAvailable} bed spaces</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="px-1.5 py-0.5 text-xs rounded border border-muted-foreground/30 font-medium">
            {offeringTypeLabel(offering.offeringType)}
          </span>
        </div>
        {offering.closingDate && (
          <div className="flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5 shrink-0" />
            <span>Closes {offering.closingDate}</span>
          </div>
        )}
      </div>
      <a
        href="/investor/register"
        className="mt-auto inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
      >
        Register to Apply
      </a>
    </div>
  );
}

export default function Landing() {
  const { login } = useAuth();
  const { data: offerings } = useListPublicOfferings();

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-4 flex items-center justify-between border-b bg-card">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="font-bold text-xl tracking-tight">ResidePro</span>
        </div>
        <button
          onClick={login}
          className="inline-flex h-9 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
        >
          Log In
        </button>
      </header>

      <main className="flex-1 flex flex-col">
        <section className="py-20 px-6 max-w-5xl mx-auto flex flex-col items-center text-center">
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight text-foreground max-w-3xl mb-6">
            Institutional Asset Management for University Hostels
          </h1>
          <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mb-10">
            The financial and operational intelligence layer for bed-space investments, occupancy tracking, and investor reporting.
          </p>
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              onClick={login}
              className="inline-flex h-11 items-center justify-center rounded-md bg-primary px-8 text-sm font-medium text-primary-foreground shadow transition-colors hover:bg-primary/90"
            >
              Access Dashboard
            </button>
            <a
              href="/investor/register"
              className="inline-flex h-11 items-center justify-center rounded-md border border-primary px-8 text-sm font-medium text-primary bg-transparent shadow transition-colors hover:bg-primary/10"
            >
              Register as Investor
            </a>
          </div>
        </section>

        {offerings && offerings.length > 0 && (
          <section className="py-16 px-6 bg-muted/30 border-y">
            <div className="max-w-5xl mx-auto">
              <div className="text-center mb-10">
                <h2 className="text-2xl font-bold text-foreground mb-2">Current Investment Opportunities</h2>
                <p className="text-muted-foreground">Verified investors can apply directly through the investor portal. Register to get started.</p>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {offerings.map((o) => <OfferingCard key={o.id} offering={o} />)}
              </div>
            </div>
          </section>
        )}

        <section className="bg-muted/50 border-y py-14 px-6">
          <div className="max-w-4xl mx-auto">
            <div className="text-center mb-8">
              <h2 className="text-xl font-semibold text-foreground mb-1">Try a Demo Account</h2>
              <p className="text-sm text-muted-foreground">Click any role below to log in instantly with pre-loaded data — no sign-up required.</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {DEMO_ROLES.map(({ role, label, desc, color }) => (
                <a
                  key={role}
                  href={`${API_BASE}/demo-login/${role}`}
                  className={`flex flex-col items-start gap-1 rounded-lg px-4 py-3 text-left transition-colors ${color}`}
                >
                  <span className="text-sm font-semibold">{label}</span>
                  <span className="text-xs opacity-80">{desc}</span>
                </a>
              ))}
            </div>
          </div>
        </section>

        <section className="py-20 px-6 bg-card">
          <div className="max-w-5xl mx-auto grid md:grid-cols-3 gap-8">
            <div className="bg-background p-6 rounded-xl shadow-sm border">
              <ChartBar className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold mb-2">Financial Intelligence</h3>
              <p className="text-muted-foreground text-sm">
                Track gross revenue, net performance, and room-equivalent metrics with precision.
              </p>
            </div>
            <div className="bg-background p-6 rounded-xl shadow-sm border">
              <Users className="w-10 h-10 text-primary mb-4" />
              <h3 className="text-lg font-semibold mb-2">Investor Portfolios</h3>
              <p className="text-muted-foreground text-sm">
                Manage ownership records, distribute statements, and track Trinity Group vs public quotas.
              </p>
            </div>
            <div className="bg-background p-6 rounded-xl shadow-sm border">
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
