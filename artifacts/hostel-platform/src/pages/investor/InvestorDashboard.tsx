import { useUser } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import AdminLayout from "@/components/layout/AdminLayout";

const BASE = import.meta.env.BASE_URL;

interface OwnershipRecord {
  id: number;
  residenceName: string | null;
  bedSpacesOwned: number;
  roomEquivalentOwned: number;
  amount: number | null;
  purchaseDate: string | null;
  status: string;
}

interface Portfolio {
  investorId: number;
  investorName: string;
  totalBedSpacesOwned: number;
  roomEquivalentOwned: number;
  residenceCount: number;
  ownershipRecords: OwnershipRecord[];
}

interface Statement {
  id: number;
  periodLabel: string;
  residenceName: string;
  bedSpacesOwned: number;
  ownershipSharePercent: number;
  occupancyRate: number;
  grossRevenue: number;
  totalDeductions: number;
  netDistributable: number;
  investorAmount: number;
  status: string;
  generatedAt: string;
}

interface OccupancyRow {
  residenceName: string;
  reportingPeriod: string;
  occupiedCount: number;
  vacantCount: number;
  occupancyRate: number;
}

function fmtGhs(n: number) {
  return `GHS ${n.toLocaleString("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function fmtPct(n: number) {
  return `${(n * 100).toFixed(1)}%`;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    active: "bg-green-100 text-green-800",
    draft: "bg-yellow-100 text-yellow-800",
    distributed: "bg-blue-100 text-blue-800",
    paid: "bg-green-100 text-green-800",
    inactive: "bg-gray-100 text-gray-600",
  };
  return (
    <span className={`px-2 py-0.5 text-xs rounded-full font-medium ${colors[status] ?? "bg-gray-100 text-gray-600"}`}>
      {status}
    </span>
  );
}

export default function InvestorDashboard() {
  const { user } = useUser();

  const portfolio = useQuery<Portfolio>({
    queryKey: ["investor-me-portfolio"],
    queryFn: async () => {
      const r = await fetch(`${BASE}api/investor/me/portfolio`);
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error((e as { error?: string }).error ?? "Failed to load portfolio");
      }
      return r.json();
    },
  });

  const statements = useQuery<Statement[]>({
    queryKey: ["investor-me-statements"],
    queryFn: async () => {
      const r = await fetch(`${BASE}api/investor/me/statements`);
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error((e as { error?: string }).error ?? "Failed to load statements");
      }
      return r.json();
    },
  });

  const occupancy = useQuery<OccupancyRow[]>({
    queryKey: ["investor-me-occupancy"],
    queryFn: async () => {
      const r = await fetch(`${BASE}api/investor/me/occupancy`);
      if (!r.ok) {
        const e = await r.json().catch(() => ({}));
        throw new Error((e as { error?: string }).error ?? "Failed to load occupancy");
      }
      return r.json();
    },
  });

  const isLoading = portfolio.isLoading;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Investor Portal</h1>
          <p className="text-sm text-gray-500 mt-1">
            Welcome back, {user?.firstName || "Investor"}. Review your portfolio and financial statements.
          </p>
        </div>

        {isLoading ? (
          <div className="text-sm text-gray-500">Loading portfolio...</div>
        ) : portfolio.error ? (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-sm text-red-700">
            {(portfolio.error as Error).message}
          </div>
        ) : portfolio.data ? (
          <>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wide">My Bed Spaces</p>
                <p className="text-3xl font-semibold text-gray-900 mt-1">
                  {portfolio.data.totalBedSpacesOwned}
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Room Equivalent</p>
                <p className="text-3xl font-semibold text-gray-900 mt-1">
                  {portfolio.data.roomEquivalentOwned.toFixed(1)}
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Properties</p>
                <p className="text-3xl font-semibold text-gray-900 mt-1">
                  {portfolio.data.residenceCount}
                </p>
              </div>
              <div className="bg-white border border-gray-200 rounded-lg p-5">
                <p className="text-xs text-gray-500 uppercase tracking-wide">Latest Payout</p>
                <p className="text-2xl font-semibold text-gray-900 mt-1">
                  {statements.data && statements.data.length > 0
                    ? fmtGhs(statements.data[0].investorAmount)
                    : "—"}
                </p>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h2 className="text-sm font-medium text-gray-700 mb-4">My Holdings</h2>
              {portfolio.data.ownershipRecords.length === 0 ? (
                <p className="text-sm text-gray-400">No ownership records found.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-gray-100">
                      <th className="text-left py-2 pr-4 font-medium text-gray-600">Residence</th>
                      <th className="text-right py-2 pr-4 font-medium text-gray-600">Bed Spaces</th>
                      <th className="text-right py-2 pr-4 font-medium text-gray-600">Room Equiv.</th>
                      <th className="text-right py-2 pr-4 font-medium text-gray-600">Amount Paid</th>
                      <th className="text-left py-2 font-medium text-gray-600">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {portfolio.data.ownershipRecords.map((rec) => (
                      <tr key={rec.id} className="border-b border-gray-50 hover:bg-gray-50">
                        <td className="py-2 pr-4 text-gray-900">{rec.residenceName || "—"}</td>
                        <td className="py-2 pr-4 text-right text-gray-700">{rec.bedSpacesOwned}</td>
                        <td className="py-2 pr-4 text-right text-gray-700">
                          {(rec.bedSpacesOwned / 6).toFixed(1)}
                        </td>
                        <td className="py-2 pr-4 text-right text-gray-700">
                          {rec.amount != null ? fmtGhs(rec.amount) : "—"}
                        </td>
                        <td className="py-2">
                          <StatusBadge status={rec.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </>
        ) : null}

        {occupancy.data && occupancy.data.length > 0 && (
          <div className="bg-white border border-gray-200 rounded-lg p-6">
            <h2 className="text-sm font-medium text-gray-700 mb-4">Occupancy Snapshot</h2>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 font-medium text-gray-600">Residence</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-600">Period</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Occupied</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Vacant</th>
                  <th className="text-right py-2 font-medium text-gray-600">Rate</th>
                </tr>
              </thead>
              <tbody>
                {occupancy.data.map((row, i) => (
                  <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 pr-4 text-gray-900">{row.residenceName}</td>
                    <td className="py-2 pr-4 text-gray-700">{row.reportingPeriod}</td>
                    <td className="py-2 pr-4 text-right text-gray-700">{row.occupiedCount}</td>
                    <td className="py-2 pr-4 text-right text-gray-700">{row.vacantCount}</td>
                    <td className="py-2 text-right text-gray-700">{fmtPct(row.occupancyRate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="bg-white border border-gray-200 rounded-lg p-6">
          <h2 className="text-sm font-medium text-gray-700 mb-4">Financial Statements</h2>
          {statements.isLoading ? (
            <p className="text-sm text-gray-400">Loading statements...</p>
          ) : !statements.data || statements.data.length === 0 ? (
            <p className="text-sm text-gray-400">
              No statements available yet. Statements are generated by the Finance team at period close.
            </p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 pr-4 font-medium text-gray-600">Period</th>
                  <th className="text-left py-2 pr-4 font-medium text-gray-600">Residence</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Gross Revenue</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Net Distributable</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Your Payout</th>
                  <th className="text-right py-2 pr-4 font-medium text-gray-600">Occupancy</th>
                  <th className="text-left py-2 font-medium text-gray-600">Status</th>
                </tr>
              </thead>
              <tbody>
                {statements.data.map((stmt) => (
                  <tr key={stmt.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 pr-4 text-gray-900">{stmt.periodLabel}</td>
                    <td className="py-2 pr-4 text-gray-700">{stmt.residenceName}</td>
                    <td className="py-2 pr-4 text-right text-gray-700">{fmtGhs(stmt.grossRevenue)}</td>
                    <td className="py-2 pr-4 text-right text-gray-700">{fmtGhs(stmt.netDistributable)}</td>
                    <td className="py-2 pr-4 text-right font-medium text-gray-900">{fmtGhs(stmt.investorAmount)}</td>
                    <td className="py-2 pr-4 text-right text-gray-700">{fmtPct(stmt.occupancyRate)}</td>
                    <td className="py-2">
                      <StatusBadge status={stmt.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
