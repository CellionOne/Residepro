import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import { useListAuditLogs } from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Activity } from "lucide-react";

export default function Audit() {
  const [entityType, setEntityType] = useState("");
  const [limit, setLimit] = useState("50");

  const { data: logs, isLoading } = useListAuditLogs({
    entityType: entityType || undefined,
    limit: parseInt(limit),
  });

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2"><Activity className="w-6 h-6" /><h1 className="text-2xl font-bold tracking-tight">Audit Log</h1></div>

        <div className="flex gap-3 items-center">
          <div className="w-48">
            <Input placeholder="Filter by entity type" value={entityType} onChange={(e) => setEntityType(e.target.value)} data-testid="filter-entity-type" />
          </div>
          <Select value={limit} onValueChange={setLimit}>
            <SelectTrigger className="w-28" data-testid="filter-limit"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="10">10</SelectItem>
              <SelectItem value="25">25</SelectItem>
              <SelectItem value="50">50</SelectItem>
              <SelectItem value="100">100</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {isLoading ? <Skeleton className="w-full h-64" /> : (
          <Table>
            <TableHeader>
              <TableRow><TableHead>Entity Type</TableHead><TableHead>Entity ID</TableHead><TableHead>Action</TableHead><TableHead>Summary</TableHead><TableHead>Timestamp</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {logs?.map((log) => (
                <TableRow key={log.id} data-testid={`audit-row-${log.id}`}>
                  <TableCell className="font-medium">{log.entityType}</TableCell>
                  <TableCell>{log.entityId || "-"}</TableCell>
                  <TableCell>{log.action}</TableCell>
                  <TableCell className="text-muted-foreground">{log.summary || "-"}</TableCell>
                  <TableCell className="text-sm text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>
    </AdminLayout>
  );
}
