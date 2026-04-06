import InvestorLayout from "@/components/layout/InvestorLayout";
import { useGetMyPortfolio } from "@workspace/api-client-react";
import type { InvestorPortfolio } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, Home, DollarSign, Percent } from "lucide-react";

function fmtGhs(n: number | string | null | undefined): string {
  return `GHS ${parseFloat(String(n || 0)).toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function StatCard({ label, value, icon: Icon }: { label: string; value: string; icon: React.ElementType }) {
  return (
    <div className="rounded-lg border bg-card p-5 flex items-start gap-4">
      <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
        <Icon className="w-5 h-5 text-primary" />
      </div>
      <div>
        <p className="text-sm text-muted-foreground">{label}</p>
        <p className="text-xl font-semibold">{value}</p>
      </div>
    </div>
  );
}

export default function InvestorPortfolio() {
  const { data: portfolio, isLoading } = useGetMyPortfolio();

  if (isLoading) return <InvestorLayout><Skeleton className="w-full h-64" /></InvestorLayout>;

  const item: InvestorPortfolio | undefined = portfolio as InvestorPortfolio | undefined;

  return (
    <InvestorLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">My Portfolio</h1>
          <p className="text-sm text-muted-foreground mt-1">Your bed-space investment holdings</p>
        </div>

        {!item ? (
          <div className="text-center py-16 text-muted-foreground">No portfolio holdings found.</div>
        ) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Bed Spaces" value={String(item.totalBedSpacesOwned)} icon={Home} />
              <StatCard label="Room Equivalents" value={item.roomEquivalentOwned.toFixed(2)} icon={DollarSign} />
              <StatCard label="Properties" value={String(item.residenceCount)} icon={TrendingUp} />
              <StatCard label="Statements" value={String(item.latestStatements?.length ?? 0)} icon={Percent} />
            </div>

            {item.latestStatements && item.latestStatements.length > 0 && (
              <div className="rounded-lg border bg-card p-6 space-y-3">
                <h2 className="text-lg font-medium">Recent Performance</h2>
                <div className="space-y-3">
                  {item.latestStatements.map((s) => (
                    <div key={s.id} className="flex items-center justify-between py-2 border-b last:border-0">
                      <div>
                        <p className="text-sm font-medium">{s.residenceName ?? "—"}</p>
                        <p className="text-xs text-muted-foreground">{s.periodLabel ?? "—"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-mono font-medium">{fmtGhs(s.investorAmount)}</p>
                        <p className="text-xs text-muted-foreground">{((s.occupancyRate ?? 0) * 100).toFixed(1)}% occupied</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </InvestorLayout>
  );
}
