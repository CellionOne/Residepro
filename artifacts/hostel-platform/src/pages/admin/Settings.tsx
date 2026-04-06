import { useUser } from "@clerk/react";
import AdminLayout from "@/components/layout/AdminLayout";

export default function Settings() {
  const { user } = useUser();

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
                <span className="text-gray-900">{user?.fullName || "—"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500 w-28">Email</span>
                <span className="text-gray-900">{user?.primaryEmailAddress?.emailAddress || "—"}</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-gray-500 w-28">Role</span>
                <span className="text-gray-900 capitalize">
                  {((user?.publicMetadata as Record<string, unknown>)?.role as string) || "Not assigned"}
                </span>
              </div>
            </div>
          </div>

          <div className="px-6 py-5">
            <h2 className="text-sm font-medium text-gray-700 mb-2">Platform Version</h2>
            <p className="text-sm text-gray-500">ResidePro v1.0 — Hostel Investment Platform</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
