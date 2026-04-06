import AdminLayout from "@/components/layout/AdminLayout";
import { useGetInvestorPortfolio, getGetInvestorPortfolioQueryKey } from "@workspace/api-client-react";
import { useParams } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, ArrowLeft, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "wouter";
import { formatCurrency } from "@/lib/utils";
const currency = formatCurrency;

function statusVariant(s: string) {
  if (["active", "published"].includes(s)) return "default";
  if (["pending", "draft"].includes(s)) return "outline";
  return "secondary";
}

export default function InvestorDetail() {
  const params = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const id = parseInt(params.id || "0");
  const { data: portfolio, isLoading } = useGetInvestorPortfolio(id);

  if (isLoading) return <AdminLayout><Skeleton className="w-full h-64" /></AdminLayout>;
  if (!portfolio) return <AdminLayout><p className="text-muted-foreground">Investor not found.</p></AdminLayout>;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-3 flex-wrap">
          <Button variant="ghost" size="sm" onClick={() => navigate("/investors")} data-testid="back-to-investors"><ArrowLeft className="w-4 h-4 mr-1" />Investors</Button>
          <Users className="w-6 h-6" />
          <h1 className="text-2xl font-bold tracking-tight" data-testid="investor-name">{portfolio.investorName}</h1>
          {portfolio.isTrinityMember && (
            <Badge variant="default" className="gap-1 bg-purple-600 hover:bg-purple-700 text-sm" data-testid="trinity-badge">
              <ShieldCheck className="w-3.5 h-3.5" /> Trinity Group
            </Badge>
          )}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card><CardHeader><CardTitle className="text-sm">Bed Spaces Owned</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold" data-testid="total-beds">{portfolio.totalBedSpacesOwned}</p></CardContent></Card>
          <Card><CardHeader><CardTitle className="text-sm">Room Equivalents</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold" data-testid="room-eq">{portfolio.roomEquivalentOwned.toFixed(2)}</p><p className="text-xs text-muted-foreground">= beds / 6</p></CardContent></Card>
          <Card><CardHeader><CardTitle className="text-sm">Residences</CardTitle></CardHeader><CardContent><p className="text-3xl font-bold" data-testid="residence-count">{portfolio.residenceCount}</p></CardContent></Card>
        </div>

        <Card>
          <CardHeader><CardTitle>Ownership Records</CardTitle></CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Residence</TableHead>
                  <TableHead>Bed Spaces</TableHead>
                  <TableHead>Room Equiv.</TableHead>
                  <TableHead>Purchase Date</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {portfolio.ownershipRecords.map((r) => (
                  <TableRow key={r.id} data-testid={`ownership-row-${r.id}`}>
                    <TableCell className="font-medium">{r.residenceName || "-"}</TableCell>
                    <TableCell>{r.bedSpacesOwned}</TableCell>
                    <TableCell>{(r.bedSpacesOwned / 6).toFixed(2)}</TableCell>
                    <TableCell>{r.purchaseDate}</TableCell>
                    <TableCell><Badge variant="outline">{r.sourceType}</Badge></TableCell>
                    <TableCell>{r.amount ? currency(r.amount) : "-"}</TableCell>
                    <TableCell><Badge variant={statusVariant(r.status)}>{r.status}</Badge></TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {portfolio.latestStatements.length > 0 && (
          <Card>
            <CardHeader><CardTitle>Latest Statements</CardTitle></CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Residence</TableHead>
                    <TableHead>Period</TableHead>
                    <TableHead>Investor Amount</TableHead>
                    <TableHead>Share %</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {portfolio.latestStatements.map((s) => (
                    <TableRow key={s.id}>
                      <TableCell>{s.residenceName || "-"}</TableCell>
                      <TableCell>{s.periodLabel || "-"}</TableCell>
                      <TableCell>{currency(s.investorAmount)}</TableCell>
                      <TableCell>{(parseFloat(String(s.ownershipSharePercent)) * 100).toFixed(2)}%</TableCell>
                      <TableCell><Badge variant={statusVariant(s.status)}>{s.status}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}
