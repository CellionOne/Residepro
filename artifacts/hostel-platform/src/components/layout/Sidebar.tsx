import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import {
  Building2,
  LayoutDashboard,
  Home,
  Bed,
  Users,
  Briefcase,
  FileText,
  PieChart,
  LogOut,
  BellRing,
  Activity,
  CreditCard,
  Receipt,
  Calendar,
  ClipboardList,
  ShieldCheck,
  Settings,
  UserCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const adminNavItems = [
  { icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { icon: Building2, label: "Residences", href: "/residences" },
  { icon: Home, label: "Rooms", href: "/rooms" },
  { icon: Bed, label: "Bed Spaces", href: "/bed-spaces" },
  { icon: Users, label: "Investors", href: "/investors" },
  { icon: UserCheck, label: "KYC Applications", href: "/kyc-applications" },
  { icon: Briefcase, label: "Offerings", href: "/offerings" },
  { icon: Users, label: "EOI Applications", href: "/offering-applications" },
  { icon: FileText, label: "Ownership", href: "/ownership" },
  { icon: Activity, label: "Occupancy", href: "/occupancy" },
  { icon: CreditCard, label: "Revenue", href: "/revenue" },
  { icon: Receipt, label: "Expenses", href: "/expenses" },
  { icon: Calendar, label: "Periods", href: "/periods" },
  { icon: ClipboardList, label: "Statements", href: "/statements" },
  { icon: PieChart, label: "Reports", href: "/reports" },
  { icon: BellRing, label: "Notices", href: "/notices" },
  { icon: ShieldCheck, label: "Audit", href: "/audit" },
  { icon: Settings, label: "Settings", href: "/settings" },
];

export default function Sidebar() {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Admin User";
  const initial = displayName.charAt(0).toUpperCase();

  return (
    <aside className="w-64 bg-sidebar border-r border-sidebar-border flex flex-col h-screen fixed left-0 top-0">
      <div className="h-16 flex items-center px-6 border-b border-sidebar-border/50">
        <div className="flex items-center gap-2 text-sidebar-foreground">
          <div className="bg-sidebar-primary text-sidebar-primary-foreground p-1 rounded">
            <Building2 className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">ResidePro</span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto py-4 px-3 space-y-1 custom-scrollbar">
        <div className="px-3 mb-2 text-xs font-semibold text-sidebar-foreground/50 uppercase tracking-wider">
          Management
        </div>
        {adminNavItems.map((item) => {
          const isActive = location === item.href || location.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors",
                isActive
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground"
              )}
            >
              <item.icon className="w-4 h-4" />
              {item.label}
            </Link>
          );
        })}
      </div>

      <div className="p-4 border-t border-sidebar-border/50">
        <div className="flex items-center gap-3 px-3 py-2 text-sidebar-foreground mb-4">
          <div className="w-8 h-8 rounded-full bg-sidebar-accent flex items-center justify-center text-xs font-medium">
            {initial}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{displayName}</p>
            <p className="text-xs text-sidebar-foreground/50 truncate">{user?.email ?? ""}</p>
          </div>
        </div>
        <button
          onClick={logout}
          className="w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium text-sidebar-foreground/70 hover:bg-sidebar-accent/50 hover:text-sidebar-foreground transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Log Out
        </button>
      </div>
    </aside>
  );
}
