import { useState, useRef } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import { useSubmitInvestorRegistration, useGetMyRegistration } from "@workspace/api-client-react";
import type { InvestorRegistration } from "@workspace/api-client-react";
import { Building2, CheckCircle, Clock, XCircle, Upload, ChevronRight, ChevronLeft, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? "/api";

const ID_TYPES = [
  { value: "national_id", label: "National ID Card" },
  { value: "passport", label: "International Passport" },
  { value: "drivers_license", label: "Driver's Licence" },
  { value: "voters_card", label: "Voter's Card" },
] as const;

function StatusScreen({
  reg,
  onResubmit,
}: {
  reg: InvestorRegistration;
  onResubmit?: () => void;
}) {
  if (reg.kycStatus === "pending") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-card border rounded-2xl p-8 text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center">
              <Clock className="w-8 h-8 text-amber-600" />
            </div>
          </div>
          <h2 className="text-xl font-semibold">Application Under Review</h2>
          <p className="text-muted-foreground text-sm">
            Your KYC application has been submitted and is currently being reviewed by our team.
            You will be notified once a decision is made.
          </p>
          <div className="bg-muted rounded-lg p-4 text-left text-sm space-y-1">
            <p><span className="font-medium">Name:</span> {reg.fullName}</p>
            <p><span className="font-medium">Email:</span> {reg.email}</p>
            <p><span className="font-medium">ID Type:</span> {ID_TYPES.find(t => t.value === reg.idDocumentType)?.label ?? reg.idDocumentType}</p>
            <p><span className="font-medium">Submitted:</span> {new Date(reg.createdAt).toLocaleDateString("en-NG", { dateStyle: "long" })}</p>
          </div>
        </div>
      </div>
    );
  }

  if (reg.kycStatus === "verified") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-card border rounded-2xl p-8 text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <h2 className="text-xl font-semibold">KYC Approved!</h2>
          <p className="text-muted-foreground text-sm">
            Your identity has been verified. Your investor account is now active.
          </p>
          <Button asChild className="w-full">
            <a href="/investor/dashboard">Go to My Dashboard</a>
          </Button>
        </div>
      </div>
    );
  }

  // Rejected state — show reason and allow resubmission
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-card border rounded-2xl p-8 text-center space-y-4">
        <div className="flex justify-center">
          <div className="w-16 h-16 rounded-full bg-red-100 flex items-center justify-center">
            <XCircle className="w-8 h-8 text-red-600" />
          </div>
        </div>
        <h2 className="text-xl font-semibold">Application Rejected</h2>
        <p className="text-muted-foreground text-sm">
          Your application was not approved.
        </p>
        {reg.kycNotes && (
          <div className="bg-red-50 border border-red-100 rounded-lg p-3 text-left text-sm text-red-800">
            <p className="font-medium mb-1">Reason from reviewer:</p>
            <p>{reg.kycNotes}</p>
          </div>
        )}
        <p className="text-muted-foreground text-sm">
          Please correct the issues noted above and re-submit your application with valid documents.
        </p>
        <Button variant="outline" onClick={onResubmit} className="w-full">
          Re-submit Application
        </Button>
      </div>
    </div>
  );
}

interface FormState {
  fullName: string;
  email: string;
  phone: string;
  address: string;
  investorType: "individual" | "corporate";
  organisationName: string;
  nin: string;
  idDocumentType: "national_id" | "passport" | "drivers_license" | "voters_card";
  idDocumentPath: string;
}

const INITIAL_FORM: FormState = {
  fullName: "",
  email: "",
  phone: "",
  address: "",
  investorType: "individual",
  organisationName: "",
  nin: "",
  idDocumentType: "national_id",
  idDocumentPath: "",
};

const STEPS = ["Personal Details", "Investor Type", "ID Verification", "Review & Submit"];

export default function InvestorRegister() {
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [form, setForm] = useState<FormState>({
    ...INITIAL_FORM,
    fullName: [user?.firstName, user?.lastName].filter(Boolean).join(" "),
    email: user?.email ?? "",
  });
  const [uploadState, setUploadState] = useState<"idle" | "uploading" | "done" | "error">("idle");
  const [uploadFileName, setUploadFileName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [resubmitting, setResubmitting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: existingReg, isLoading: regLoading } = useGetMyRegistration({
    query: { retry: false },
  });

  const submitMutation = useSubmitInvestorRegistration();

  if (regLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading...</p>
      </div>
    );
  }

  // Show status screen for all existing registrations.
  // For rejected applications, allow the user to click "Re-submit" to enter the form.
  if (existingReg && !resubmitting) {
    return (
      <StatusScreen
        reg={existingReg}
        onResubmit={existingReg.kycStatus === "rejected" ? () => setResubmitting(true) : undefined}
      />
    );
  }

  if (submitted) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-card border rounded-2xl p-8 text-center space-y-4">
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
          </div>
          <h2 className="text-xl font-semibold">Application Submitted!</h2>
          <p className="text-muted-foreground text-sm">
            Your KYC application has been submitted for review. We will notify you once it is processed.
          </p>
        </div>
      </div>
    );
  }

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function handleFileUpload(file: File) {
    setUploadState("uploading");
    setUploadFileName(file.name);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/storage/uploads/request-url`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!res.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await res.json();

      const uploadRes = await fetch(uploadURL, {
        method: "PUT",
        headers: { "Content-Type": file.type },
        body: file,
      });
      if (!uploadRes.ok) throw new Error("Upload to storage failed");

      set("idDocumentPath", objectPath);
      setUploadState("done");
    } catch (err) {
      setUploadState("error");
      setError((err as Error).message || "Upload failed");
    }
  }

  async function handleSubmit() {
    setError(null);
    if (!form.idDocumentPath) {
      setError("Please upload your ID document before submitting.");
      return;
    }
    try {
      await submitMutation.mutateAsync({
        data: {
          fullName: form.fullName,
          email: form.email,
          phone: form.phone || undefined,
          address: form.address || undefined,
          investorType: form.investorType,
          organisationName: form.organisationName || undefined,
          nin: form.nin || undefined,
          idDocumentType: form.idDocumentType,
          idDocumentPath: form.idDocumentPath,
        },
      } as Parameters<typeof submitMutation.mutateAsync>[0]);
      setSubmitted(true);
    } catch (err: unknown) {
      const e = err as { message?: string; response?: { data?: { error?: string } } };
      setError(e?.response?.data?.error ?? e?.message ?? "Submission failed. Please try again.");
    }
  }

  function canProceed() {
    if (step === 0) return !!(form.fullName && form.email);
    if (step === 2) return uploadState === "done";
    return true;
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <header className="px-6 py-4 border-b bg-card flex items-center gap-3">
        <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
          <Building2 className="w-5 h-5" />
        </div>
        <span className="font-bold text-lg">ResidePro — Investor Registration</span>
      </header>

      <main className="flex-1 flex items-start justify-center p-6 pt-12">
        <div className="max-w-lg w-full space-y-8">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {STEPS.map((s, i) => (
                <div key={i} className="flex items-center gap-2">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-semibold transition-colors ${i < step ? "bg-green-500 text-white" : i === step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                    {i < step ? "✓" : i + 1}
                  </div>
                  {i < STEPS.length - 1 && <div className={`h-0.5 w-8 ${i < step ? "bg-green-500" : "bg-muted"}`} />}
                </div>
              ))}
            </div>
            <p className="text-sm text-muted-foreground">Step {step + 1} of {STEPS.length}: <span className="font-medium text-foreground">{STEPS[step]}</span></p>
          </div>

          <div className="bg-card border rounded-xl p-6 space-y-5">
            {step === 0 && (
              <>
                <h2 className="text-lg font-semibold">Personal Details</h2>
                <Field label="Full Legal Name *">
                  <Input value={form.fullName} onChange={e => set("fullName", e.target.value)} placeholder="As it appears on your ID" />
                </Field>
                <Field label="Email Address *">
                  <Input type="email" value={form.email} onChange={e => set("email", e.target.value)} placeholder="your@email.com" />
                </Field>
                <Field label="Phone Number">
                  <Input value={form.phone} onChange={e => set("phone", e.target.value)} placeholder="+234 000 000 0000" />
                </Field>
                <Field label="Residential Address">
                  <textarea className="flex min-h-[80px] w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm resize-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring" value={form.address} onChange={e => set("address", e.target.value)} placeholder="Full address" />
                </Field>
              </>
            )}

            {step === 1 && (
              <>
                <h2 className="text-lg font-semibold">Investor Type</h2>
                <div className="grid grid-cols-2 gap-3">
                  {(["individual", "corporate"] as const).map(type => (
                    <button
                      key={type}
                      onClick={() => set("investorType", type)}
                      className={`rounded-lg border p-4 text-left transition-colors ${form.investorType === type ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"}`}
                    >
                      <p className="font-medium capitalize">{type}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {type === "individual" ? "Personal investment" : "Company or institution"}
                      </p>
                    </button>
                  ))}
                </div>
                {form.investorType === "corporate" && (
                  <Field label="Organisation Name *">
                    <Input value={form.organisationName} onChange={e => set("organisationName", e.target.value)} placeholder="Registered company name" />
                  </Field>
                )}
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="text-lg font-semibold">Identity Verification</h2>
                <p className="text-sm text-muted-foreground">Upload a clear photo or scan of a valid government-issued ID.</p>

                <Field label="National Identification Number (NIN)">
                  <Input value={form.nin} onChange={e => set("nin", e.target.value)} placeholder="e.g. 12345678901" maxLength={20} />
                </Field>

                <Field label="ID Document Type *">
                  <select
                    className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                    value={form.idDocumentType}
                    onChange={e => set("idDocumentType", e.target.value as FormState["idDocumentType"])}
                  >
                    {ID_TYPES.map(t => (
                      <option key={t.value} value={t.value}>{t.label}</option>
                    ))}
                  </select>
                </Field>

                <div
                  className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-colors ${uploadState === "done" ? "border-green-400 bg-green-50" : "border-muted-foreground/30 hover:border-primary/50"}`}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*,.pdf"
                    className="hidden"
                    onChange={e => e.target.files?.[0] && handleFileUpload(e.target.files[0])}
                  />
                  {uploadState === "idle" && (
                    <>
                      <Upload className="w-8 h-8 mx-auto text-muted-foreground mb-2" />
                      <p className="text-sm font-medium">Click to upload your ID document</p>
                      <p className="text-xs text-muted-foreground mt-1">JPG, PNG or PDF — max 10MB</p>
                    </>
                  )}
                  {uploadState === "uploading" && (
                    <>
                      <div className="w-8 h-8 mx-auto mb-2 border-2 border-primary border-t-transparent rounded-full animate-spin" />
                      <p className="text-sm">Uploading {uploadFileName}...</p>
                    </>
                  )}
                  {uploadState === "done" && (
                    <>
                      <CheckCircle className="w-8 h-8 mx-auto text-green-600 mb-2" />
                      <p className="text-sm font-medium text-green-700">Uploaded: {uploadFileName}</p>
                      <p className="text-xs text-muted-foreground mt-1">Click to replace</p>
                    </>
                  )}
                  {uploadState === "error" && (
                    <>
                      <XCircle className="w-8 h-8 mx-auto text-red-500 mb-2" />
                      <p className="text-sm font-medium text-red-600">Upload failed. Click to retry.</p>
                    </>
                  )}
                </div>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="text-lg font-semibold">Review & Submit</h2>
                <div className="bg-muted/50 rounded-lg p-4 text-sm space-y-2">
                  <Row label="Full Name" value={form.fullName} />
                  <Row label="Email" value={form.email} />
                  {form.phone && <Row label="Phone" value={form.phone} />}
                  {form.address && <Row label="Address" value={form.address} />}
                  <Row label="Investor Type" value={form.investorType === "individual" ? "Individual" : "Corporate"} />
                  {form.organisationName && <Row label="Organisation" value={form.organisationName} />}
                  {form.nin && <Row label="NIN" value={form.nin} />}
                  <Row label="ID Type" value={ID_TYPES.find(t => t.value === form.idDocumentType)?.label ?? ""} />
                  <Row label="ID Document" value={uploadFileName || "Uploaded"} />
                </div>
                <div className="flex items-start gap-2 text-sm text-muted-foreground bg-blue-50 border border-blue-100 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 text-blue-500 mt-0.5 flex-shrink-0" />
                  <p>By submitting, you confirm that all information is accurate and you consent to identity verification for investment purposes.</p>
                </div>
              </>
            )}

            {error && (
              <div className="flex items-center gap-2 text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg p-3">
                <XCircle className="w-4 h-4 flex-shrink-0" />
                {error}
              </div>
            )}
          </div>

          <div className="flex justify-between">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep(s => s - 1)}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Back
            </Button>
            {step < STEPS.length - 1 ? (
              <Button onClick={() => setStep(s => s + 1)} disabled={!canProceed()}>
                Next <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={submitMutation.isPending}>
                {submitMutation.isPending ? "Submitting..." : "Submit Application"}
              </Button>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-medium text-right">{value}</span>
    </div>
  );
}
