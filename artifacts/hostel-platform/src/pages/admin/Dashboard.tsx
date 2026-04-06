import { useGetDashboardSummary, useGetOccupancyByResidence, useGetRevenueByResidence, useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer } from "recharts";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Skeleton } from "@/components/ui/skeleton";
import AdminLayout from "@/components/layout/AdminLayout";

export function Dashboard() {
  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary();
  const { data: occupancy } = useGetOccupancyByResidence();
  const { data: revenue } = useGetRevenueByResidence();
  const { data: activity } = useGetRecentActivity();

  if (isLoadingSummary || !summary) {
    return <Skeleton className="w-full h-[400px]" />;
  }

  return (
    <AdminLayout>
    <div className="space-y-6">
      <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card><CardHeader><CardTitle>Total Residences</CardTitle></CardHeader><CardContent>{summary.totalResidences}</CardContent></Card>
        <Card><CardHeader><CardTitle>Total Rooms</CardTitle></CardHeader><CardContent>{summary.totalRooms}</CardContent></Card>
        <Card><CardHeader><CardTitle>Total Bed Spaces</CardTitle></CardHeader><CardContent>{summary.totalBedSpaces}</CardContent></Card>
        <Card><CardHeader><CardTitle>Occupied Bed Spaces</CardTitle></CardHeader><CardContent>{summary.occupiedBedSpaces}</CardContent></Card>
        <Card><CardHeader><CardTitle>Vacant Bed Spaces</CardTitle></CardHeader><CardContent>{summary.vacantBedSpaces}</CardContent></Card>
        <Card><CardHeader><CardTitle>Occupancy Rate</CardTitle></CardHeader><CardContent>{(summary.occupancyRate * 100).toFixed(1)}%</CardContent></Card>
        <Card><CardHeader><CardTitle>Total Investors</CardTitle></CardHeader><CardContent>{summary.totalInvestors}</CardContent></Card>
        <Card><CardHeader><CardTitle>Bed Spaces Sold</CardTitle></CardHeader><CardContent>{summary.totalBedSpacesSold}</CardContent></Card>
        <Card><CardHeader><CardTitle>Room Equivalent Sold</CardTitle></CardHeader><CardContent>{summary.totalRoomEquivalentSold}</CardContent></Card>
        <Card><CardHeader><CardTitle>Gross Revenue</CardTitle></CardHeader><CardContent>{summary.currentPeriodGrossRevenue?.toLocaleString("en-GH", { style: "currency", currency: "GHS" })}</CardContent></Card>
        <Card><CardHeader><CardTitle>Net Revenue</CardTitle></CardHeader><CardContent>{summary.currentPeriodNetRevenue?.toLocaleString("en-GH", { style: "currency", currency: "GHS" })}</CardContent></Card>
        <Card><CardHeader><CardTitle>Pending Expenses</CardTitle></CardHeader><CardContent>{summary.pendingExpenseApprovals}</CardContent></Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Occupancy by Residence</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={occupancy}>
                <XAxis dataKey="residenceName" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="occupiedBedSpaces" fill="hsl(var(--primary))" name="Occupied" />
                <Bar dataKey="vacantBedSpaces" fill="hsl(var(--muted))" name="Vacant" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader><CardTitle>Revenue by Residence</CardTitle></CardHeader>
          <CardContent className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={revenue}>
                <XAxis dataKey="residenceName" />
                <YAxis />
                <Tooltip />
                <Bar dataKey="grossRevenue" fill="hsl(var(--chart-1))" name="Gross" />
                <Bar dataKey="totalExpenses" fill="hsl(var(--chart-2))" name="Expenses" />
                <Bar dataKey="netRevenue" fill="hsl(var(--chart-3))" name="Net" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Type</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Summary</TableHead>
                <TableHead>Date</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {activity?.map(log => (
                <TableRow key={log.id}>
                  <TableCell>{log.entityType}</TableCell>
                  <TableCell>{log.action}</TableCell>
                  <TableCell>{log.summary}</TableCell>
                  <TableCell>{new Date(log.createdAt).toLocaleDateString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
    </AdminLayout>
  );
}

export default Dashboard;
