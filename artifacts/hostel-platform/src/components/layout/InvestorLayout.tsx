import { Link, useLocation } from "wouter";
import { LayoutDashboard, TrendingUp, FileText, LogOut, ShoppingBag, Briefcase } from "lucide-react";
import { useAuth } from "@workspace/replit-auth-web";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";

const NAV = [
  { to: "/investor/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/investor/portfolio", label: "My Portfolio", icon: TrendingUp },
  { to: "/investor/statements", label: "Statements", icon: FileText },
  { to: "/investor/offerings", label: "Invest Now", icon: Briefcase },
  { to: "/investor/marketplace", label: "Marketplace", icon: ShoppingBag },
];

export default function InvestorLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { user, logout } = useAuth();

  const displayName = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || "Investor";
  const initials = displayName.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);

  return (
    <div className="flex min-h-screen bg-background">
      <aside className="w-60 flex flex-col border-r bg-card">
        <div className="flex items-center gap-2 px-6 py-5">
          <div className="w-8 h-8 rounded bg-primary flex items-center justify-center">
            <TrendingUp className="w-4 h-4 text-primary-foreground" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-semibold">ResidePro</p>
            <p className="text-xs text-muted-foreground">Investor Portal</p>
          </div>
        </div>
        <Separator />
        <nav className="flex-1 px-3 py-4 space-y-1">
          {NAV.map(({ to, label, icon: Icon }) => {
            const isActive = location === to || location.startsWith(to + "/");
            return (
              <Link
                key={to}
                href={to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="w-4 h-4" />
                {label}
              </Link>
            );
          })}
        </nav>
        <Separator />
        <div className="p-4 flex items-center gap-3">
          <Avatar className="w-8 h-8">
            <AvatarFallback className="text-xs">{initials}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium truncate">{displayName}</p>
            <p className="text-xs text-muted-foreground truncate">{user?.email ?? ""}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} title="Log out">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </aside>
      <main className="flex-1 p-8 overflow-auto">{children}</main>
    </div>
  );
}
