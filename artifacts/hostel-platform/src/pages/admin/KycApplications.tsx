import { useState } from "react";
import { useListKycApplications, useReviewKycApplication } from "@workspace/api-client-react";
import type { InvestorRegistration } from "@workspace/api-client-react";
import AdminLayout from "@/components/layout/AdminLayout";
import { CheckCircle, XCircle, Clock, Eye, ChevronDown, ChevronUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

const STATUS_CONFIG: Record<string, { label: string; color: string; icon: React.ReactNode }> = {
  pending:  { label: "Pending Review", color: "bg-amber-100 text-amber-800",  icon: <Clock className="w-3 h-3" /> },
  verified: { label: "Verified",       color: "bg-green-100 text-green-800",  icon: <CheckCircle className="w-3 h-3" /> },
  rejected: { label: "Rejected",       color: "bg-red-100 text-red-800",      icon: <XCircle className="w-3 h-3" /> },
};

const ID_TYPE_LABELS: Record<string, string> = {
  national_id:     "National ID Card",
  passport:        "International Passport",
  drivers_license: "Driver's Licence",
  voters_card:     "Voter's Card",
};

function StatusBadge({ status }: { status: string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, color: "bg-gray-100 text-gray-600", icon: null };
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs rounded-full font-medium ${cfg.color}`}>
      {cfg.icon}{cfg.label}
    </span>
  );
}

function ApplicationRow({ app, onRefresh }: { app: InvestorRegistration; onRefresh: () => void }) {
  const [expanded, setExpanded] = useState(false);
  const [kycNotes, setKycNotes] = useState("");
  const reviewMutation = useReviewKycApplication();
  const { toast } = useToast();

  async function handleReview(action: "approve" | "reject") {
    try {
      await reviewMutation.mutateAsync({
        id: app.id,
        data: { action, kycNotes: kycNotes || undefined },
      });
      toast({
        title: action === "approve" ? "Application Approved" : "Application Rejected",
        description: `${app.fullName}'s KYC application has been ${action === "approve" ? "approved" : "rejected"}.`,
      });
      onRefresh();
    } catch {
      toast({ title: "Error", description: "Failed to process application.", variant: "destructive" });
    }
  }

  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <div
        className="flex items-center justify-between px-5 py-4 bg-white cursor-pointer hover:bg-gray-50"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center gap-4">
          <div>
            <p className="font-medium text-gray-900">{app.fullName}</p>
            <p className="text-xs text-gray-500">{app.email}</p>
          </div>
          <StatusBadge status={app.kycStatus} />
        </div>
        <div className="flex items-center gap-4">
          <p className="text-xs text-gray-400 hidden sm:block">
            {new Date(app.createdAt).toLocaleDateString("en-NG", { dateStyle: "medium" })}
          </p>
          {expanded ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </div>
      </div>

      {expanded && (
        <div className="px-5 pb-5 bg-gray-50 border-t border-gray-100 space-y-4">
          <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm pt-3">
            <Detail label="Phone" value={app.phone ?? "—"} />
            <Detail label="Investor Type" value={app.investorType === "corporate" ? "Corporate" : "Individual"} />
            {app.organisationName && <Detail label="Organisation" value={app.organisationName} />}
            <Detail label="Address" value={app.address ?? "—"} />
            {app.nin && (
              <Detail label="NIN" value={
                <span className="font-mono text-sm">
                  {app.nin.slice(0, 4) + "•".repeat(Math.max(0, app.nin.length - 4))}
                </span>
              } />
            )}
            <Detail label="ID Type" value={ID_TYPE_LABELS[app.idDocumentType] ?? app.idDocumentType} />
            <Detail label="ID Document" value={
              <a
                href={`/api/storage${app.idDocumentPath}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-primary hover:underline"
              >
                <Eye className="w-3 h-3" /> View Document
              </a>
            } />
            {app.reviewedBy && <Detail label="Reviewed By" value={app.reviewedBy} />}
            {app.reviewedAt && <Detail label="Reviewed At" value={new Date(app.reviewedAt).toLocaleDateString("en-NG", { dateStyle: "medium" })} />}
            {app.kycNotes && <Detail label="KYC Notes" value={app.kycNotes} />}
          </div>

          {app.kycStatus === "pending" && (
            <div className="space-y-3 pt-2 border-t border-gray-200">
              <label className="text-sm font-medium text-gray-700">Review Notes (optional)</label>
              <textarea
                className="flex min-h-[70px] w-full rounded-md border border-input bg-white px-3 py-2 text-sm shadow-sm resize-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={kycNotes}
                onChange={e => setKycNotes(e.target.value)}
                placeholder="Add a note for this applicant..."
              />
              <div className="flex gap-3">
                <Button
                  size="sm"
                  variant="outline"
                  className="border-red-300 text-red-700 hover:bg-red-50"
                  disabled={reviewMutation.isPending}
                  onClick={() => handleReview("reject")}
                >
                  <XCircle className="w-4 h-4 mr-1" />
                  Reject
                </Button>
                <Button
                  size="sm"
                  className="bg-green-600 hover:bg-green-700"
                  disabled={reviewMutation.isPending}
                  onClick={() => handleReview("approve")}
                >
                  <CheckCircle className="w-4 h-4 mr-1" />
                  Approve
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-gray-400 uppercase tracking-wide">{label}</p>
      <p className="text-gray-800 mt-0.5">{value}</p>
    </div>
  );
}

export default function KycApplications() {
  const [statusFilter, setStatusFilter] = useState<string>("pending");

  const { data: applications, isLoading, refetch } = useListKycApplications(
    statusFilter ? { status: statusFilter } : {},
  );

  const counts = {
    pending:  (applications ?? []).filter(a => a.kycStatus === "pending").length,
    verified: (applications ?? []).filter(a => a.kycStatus === "verified").length,
    rejected: (applications ?? []).filter(a => a.kycStatus === "rejected").length,
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">KYC Applications</h1>
          <p className="text-sm text-gray-500 mt-1">Review and process investor identity verification applications.</p>
        </div>

        <div className="flex gap-2 flex-wrap">
          {(["pending", "verified", "rejected", ""] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${statusFilter === s ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:bg-muted/80"}`}
            >
              {s === "" ? "All" : s === "verified" ? "Verified" : s.charAt(0).toUpperCase() + s.slice(1)}
              {s === "pending" && counts.pending > 0 && (
                <span className="ml-1.5 bg-amber-500 text-white text-xs px-1.5 py-0.5 rounded-full">{counts.pending}</span>
              )}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="text-sm text-gray-400">Loading applications...</div>
        ) : !applications?.length ? (
          <div className="bg-white border border-gray-200 rounded-lg p-10 text-center">
            <p className="text-gray-400 text-sm">No {statusFilter || ""} applications found.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map(app => (
              <ApplicationRow key={app.id} app={app} onRefresh={refetch} />
            ))}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
