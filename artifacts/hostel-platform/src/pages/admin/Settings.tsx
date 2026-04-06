import { useState, useEffect } from "react";
import { useAuth } from "@workspace/replit-auth-web";
import AdminLayout from "@/components/layout/AdminLayout";
import { useGetPaymentPlanSettings, useUpdatePaymentPlanSettings } from "@workspace/api-client-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Settings2 } from "lucide-react";

export default function Settings() {
  const { user } = useAuth();

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "—";
  const isFinanceOrAdmin = user?.role && ["super_admin", "university_admin", "finance_officer"].includes(user.role);

  const { data: paymentPlans } = useGetPaymentPlanSettings({ query: { enabled: !!isFinanceOrAdmin } });
  const updatePlans = useUpdatePaymentPlanSettings();

  const [surcharge4x, setSurcharge4x] = useState<string>("");
  const [surcharge12x, setSurcharge12x] = useState<string>("");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (paymentPlans) {
      setSurcharge4x(String(paymentPlans.surcharge4x));
      setSurcharge12x(String(paymentPlans.surcharge12x));
    }
  }, [paymentPlans]);

  const handleSavePaymentPlans = async () => {
    await updatePlans.mutateAsync({
      data: {
        surcharge4x: parseFloat(surcharge4x) || 0,
        surcharge12x: parseFloat(surcharge12x) || 0,
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">Settings</h1>
          <p className="text-sm text-gray-500 mt-1">Manage your account and platform preferences.</p>
        </div>

        <div className="bg-white border border-gray-200 rounded-lg divide-y divide-gray-100">
          <div className="px-6 py-5">
            <h2 className="text-sm font-medium text-gray-700 mb-4">Account Information</h2>
            <div className="space-y-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-500 w-28">Full Name</span>
                <span className="text-gray-900">{displayName}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500 w-28">Email</span>
                <span className="text-gray-900">{user?.email ?? "—"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500 w-28">Role</span>
                <span className="text-gray-900 capitalize">
                  {user?.role ?? "Not assigned"}
                </span>
              </div>
            </div>
          </div>

          {isFinanceOrAdmin && (
            <div className="px-6 py-5">
              <div className="flex items-center gap-2 mb-1">
                <Settings2 className="w-4 h-4 text-gray-600" />
                <h2 className="text-sm font-medium text-gray-700">Payment Plans — Installment Surcharges</h2>
              </div>
              <p className="text-xs text-gray-500 mb-4">
                Set the percentage surcharge applied to installment payment plans. Trinity Group members are always exempt from surcharges.
              </p>
              <div className="grid grid-cols-2 gap-4 max-w-sm">
                <div>
                  <Label className="text-xs">4-Installment Surcharge (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={surcharge4x}
                    onChange={(e) => setSurcharge4x(e.target.value)}
                    className="mt-1"
                    data-testid="surcharge-4x"
                  />
                </div>
                <div>
                  <Label className="text-xs">12-Installment Surcharge (%)</Label>
                  <Input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={surcharge12x}
                    onChange={(e) => setSurcharge12x(e.target.value)}
                    className="mt-1"
                    data-testid="surcharge-12x"
                  />
                </div>
              </div>
              <div className="mt-3 flex items-center gap-3">
                <Button
                  size="sm"
                  onClick={handleSavePaymentPlans}
                  disabled={updatePlans.isPending}
                  data-testid="save-payment-plans"
                >
                  {updatePlans.isPending ? "Saving…" : "Save Payment Plan Settings"}
                </Button>
                {saved && <span className="text-xs text-green-600 font-medium">Saved!</span>}
              </div>
              <div className="mt-4 rounded-md bg-gray-50 border border-gray-200 px-3 py-2 text-xs text-gray-600">
                <p className="font-medium mb-1">How surcharges work:</p>
                <ul className="space-y-1 list-disc list-inside">
                  <li>Full payment: no surcharge (base price)</li>
                  <li>4 installments: base price + {surcharge4x || "—"}% premium</li>
                  <li>12 installments: base price + {surcharge12x || "—"}% premium</li>
                  <li>Trinity Group members: always base price, regardless of plan</li>
                </ul>
              </div>
            </div>
          )}

          <div className="px-6 py-5">
            <h2 className="text-sm font-medium text-gray-700 mb-2">Platform Version</h2>
            <p className="text-sm text-gray-500">ResidePro v1.0 — Hostel Investment Platform</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
