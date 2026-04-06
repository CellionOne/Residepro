import { useState } from "react";
import AdminLayout from "@/components/layout/AdminLayout";
import {
  useListOfferings,
  useListOfferingApplications,
  useUpdateOfferingApplication,
  getListOfferingApplicationsQueryKey,
  type OfferingApplicationAdmin,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatCurrency } from "@/lib/utils";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Users } from "lucide-react";

const PLAN_LABELS: Record<string, string> = {
  full: "Full Payment",
  installment_4: "4 Installments",
  installment_12: "12 Installments",
};

const STATUS_VARIANTS: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  pending: "outline",
  approved: "default",
  paid: "secondary",
  rejected: "destructive",
};

type ReviewState = {
  app: OfferingApplicationAdmin;
  status: string;
  notes: string;
};

function ReviewDialog({
  state,
  onClose,
  onSave,
  isSaving,
}: {
  state: ReviewState;
  onClose: () => void;
  onSave: (status: string, notes: string) => void;
  isSaving: boolean;
}) {
  const [status, setStatus] = useState(state.status);
  const [notes, setNotes] = useState(state.notes);

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Review Application — {state.app.investorName ?? "Investor"}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div>
            <Label>Status</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Notes (optional)</Label>
            <Textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Any notes for this application..."
            />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={() => onSave(status, notes)} disabled={isSaving}>
            {isSaving ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function OfferingApplications() {
  const qc = useQueryClient();
  const { data: offerings } = useListOfferings();
  const [selectedOfferingId, setSelectedOfferingId] = useState<number | null>(null);
  const [reviewState, setReviewState] = useState<ReviewState | null>(null);

  const { data: applications, isLoading } = useListOfferingApplications(
    selectedOfferingId!,
    { query: { enabled: selectedOfferingId != null } }
  );

  const updateApp = useUpdateOfferingApplication();

  const handleReview = (app: OfferingApplicationAdmin) => {
    setReviewState({ app, status: app.status, notes: app.notes ?? "" });
  };

  const handleSave = async (status: string, notes: string) => {
    if (!reviewState) return;
    await updateApp.mutateAsync({
      id: reviewState.app.id,
      data: { status: status as "pending" | "approved" | "paid" | "rejected", notes: notes || undefined },
    });
    qc.invalidateQueries({ queryKey: getListOfferingApplicationsQueryKey(selectedOfferingId!) });
    setReviewState(null);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex items-center gap-2">
          <Users className="w-6 h-6" />
          <h1 className="text-2xl font-bold tracking-tight">EOI Applications</h1>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-72">
            <Select
              value={selectedOfferingId?.toString() ?? ""}
              onValueChange={(v) => setSelectedOfferingId(v ? parseInt(v) : null)}
            >
              <SelectTrigger>
                <SelectValue placeholder="Select an offering to view applications" />
              </SelectTrigger>
              <SelectContent>
                {offerings?.map((o) => (
                  <SelectItem key={o.id} value={String(o.id)}>{o.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {selectedOfferingId && applications && (
            <span className="text-sm text-gray-500">{applications.length} application{applications.length !== 1 ? "s" : ""}</span>
          )}
        </div>

        {!selectedOfferingId ? (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-10 text-center">
            <Users className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600">Select an offering above to view its applications</p>
          </div>
        ) : isLoading ? (
          <Skeleton className="w-full h-64" />
        ) : !applications?.length ? (
          <div className="bg-gray-50 border border-gray-200 rounded-xl p-10 text-center">
            <p className="text-gray-500">No applications for this offering yet.</p>
          </div>
        ) : (
          <div className="bg-white border border-gray-200 rounded-xl overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Investor</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Plan</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Beds</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Unit Price</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Status</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Trinity</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id} className="border-b border-gray-100 hover:bg-gray-50" data-testid={`app-row-${app.id}`}>
                    <td className="px-4 py-3">
                      <div className="font-medium text-gray-900">{app.investorName ?? "—"}</div>
                      {app.investorEmail && <div className="text-xs text-gray-500">{app.investorEmail}</div>}
                    </td>
                    <td className="px-4 py-3 text-gray-600">{PLAN_LABELS[app.paymentPlan] ?? app.paymentPlan}</td>
                    <td className="px-4 py-3 text-right text-gray-700">{app.bedsRequested}</td>
                    <td className="px-4 py-3 text-right text-gray-700">{formatCurrency(app.unitPriceSnapshot)}</td>
                    <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(app.totalAmount)}</td>
                    <td className="px-4 py-3">
                      <Badge variant={STATUS_VARIANTS[app.status] ?? "outline"}>{app.status}</Badge>
                    </td>
                    <td className="px-4 py-3 text-center">
                      {app.isTrinityMember ? (
                        <span className="text-xs text-emerald-700 bg-emerald-50 rounded px-1.5 py-0.5">Yes</span>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleReview(app)}
                        data-testid={`review-app-${app.id}`}
                      >
                        Review
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reviewState && (
        <ReviewDialog
          state={reviewState}
          onClose={() => setReviewState(null)}
          onSave={handleSave}
          isSaving={updateApp.isPending}
        />
      )}
    </AdminLayout>
  );
}
