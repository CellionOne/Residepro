import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { useGetMyRegistration } from "@workspace/api-client-react";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/Landing";
import Dashboard from "@/pages/admin/Dashboard";
import Residences from "@/pages/admin/Residences";
import ResidenceDetail from "@/pages/admin/ResidenceDetail";
import Rooms from "@/pages/admin/Rooms";
import BedSpaces from "@/pages/admin/BedSpaces";
import Investors from "@/pages/admin/Investors";
import InvestorDetail from "@/pages/admin/InvestorDetail";
import Offerings from "@/pages/admin/Offerings";
import Ownership from "@/pages/admin/Ownership";
import Occupancy from "@/pages/admin/Occupancy";
import Revenue from "@/pages/admin/Revenue";
import Expenses from "@/pages/admin/Expenses";
import Periods from "@/pages/admin/Periods";
import Statements from "@/pages/admin/Statements";
import Reports from "@/pages/admin/Reports";
import Notices from "@/pages/admin/Notices";
import Audit from "@/pages/admin/Audit";
import Settings from "@/pages/admin/Settings";
import InvestorDashboard from "@/pages/investor/InvestorDashboard";
import InvestorPortfolio from "@/pages/investor/InvestorPortfolio";
import InvestorStatements from "@/pages/investor/InvestorStatements";
import InvestorRegister from "@/pages/investor/InvestorRegister";
import InvestorMarketplace from "@/pages/investor/InvestorMarketplace";
import InvestorOfferingDetail from "@/pages/investor/InvestorOfferingDetail";
import InvestorOfferings from "@/pages/investor/InvestorOfferings";
import KycApplications from "@/pages/admin/KycApplications";
import OfferingApplications from "@/pages/admin/OfferingApplications";

const queryClient = new QueryClient();

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const ADMIN_ROLES = ["super_admin", "university_admin", "property_manager", "finance_officer"];
const AUDITOR_ROLES = [...ADMIN_ROLES, "auditor"];
const INVESTOR_ROLES = ["investor"];
const ALL_ROLES = [...AUDITOR_ROLES, "investor"];

function HomeRedirect() {
  const { user, isLoading, isAuthenticated } = useAuth();

  if (isLoading) return null;

  if (!isAuthenticated) {
    return <Landing />;
  }

  const role = user?.role ?? null;
  if (role === "investor") {
    return <Redirect to="/investor/dashboard" />;
  }
  return <Redirect to="/dashboard" />;
}

function InvestorRegisterGuard() {
  const { isLoading, isAuthenticated, login } = useAuth();
  if (isLoading) return null;
  if (!isAuthenticated) { login(); return null; }
  return <InvestorRegister />;
}

/**
 * Wraps investor portal pages (dashboard, portfolio, marketplace, etc.).
 * If the user's KYC registration is not "verified", redirects them to
 * the InvestorRegister page which shows the appropriate status screen.
 */
function InvestorKycGuard({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading, isAuthenticated, login } = useAuth();

  const isInvestor = user?.role === "investor";
  const { data: registration, isLoading: kycLoading, error: kycError } = useGetMyRegistration({
    query: { enabled: isAuthenticated && isInvestor, retry: false },
  });

  if (isLoading) return null;
  if (!isAuthenticated) { login(); return null; }

  if (!isInvestor) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-gray-500">You do not have permission to access this page.</p>
      </div>
    );
  }

  if (kycLoading) return null;

  // No registration found (404) or status is not "verified" → redirect to register
  const kycStatus = registration?.kycStatus;
  if (kycError || !registration || kycStatus !== "verified") {
    return <Redirect to="/investor/register" />;
  }

  return <Component />;
}

function RoleGuard({
  component: Component,
  allowedRoles,
}: {
  component: React.ComponentType;
  allowedRoles: string[];
}) {
  const { user, isLoading, isAuthenticated, login } = useAuth();

  if (isLoading) return null;

  if (!isAuthenticated) {
    login();
    return null;
  }

  const role = user?.role ?? null;

  if (!role) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-gray-500">Your account has no role assigned. Contact your administrator.</p>
      </div>
    );
  }

  if (!allowedRoles.includes(role)) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <p className="text-gray-500">You do not have permission to access this page.</p>
      </div>
    );
  }

  return <Component />;
}

function AppRoutes() {
  return (
    <Switch>
      <Route path="/" component={HomeRedirect} />

      <Route path="/dashboard">
        <RoleGuard component={Dashboard} allowedRoles={AUDITOR_ROLES} />
      </Route>
      <Route path="/residences">
        <RoleGuard component={Residences} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/residences/:id">
        <RoleGuard component={ResidenceDetail} allowedRoles={AUDITOR_ROLES} />
      </Route>
      <Route path="/rooms">
        <RoleGuard component={Rooms} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/bed-spaces">
        <RoleGuard component={BedSpaces} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/investors">
        <RoleGuard component={Investors} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/investors/:id">
        <RoleGuard component={InvestorDetail} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/offerings">
        <RoleGuard component={Offerings} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/ownership">
        <RoleGuard component={Ownership} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/occupancy">
        <RoleGuard component={Occupancy} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/revenue">
        <RoleGuard component={Revenue} allowedRoles={["super_admin", "university_admin", "finance_officer"]} />
      </Route>
      <Route path="/expenses">
        <RoleGuard component={Expenses} allowedRoles={["super_admin", "university_admin", "finance_officer", "property_manager"]} />
      </Route>
      <Route path="/periods">
        <RoleGuard component={Periods} allowedRoles={["super_admin", "university_admin", "finance_officer"]} />
      </Route>
      <Route path="/statements">
        <RoleGuard component={Statements} allowedRoles={["super_admin", "university_admin", "finance_officer"]} />
      </Route>
      <Route path="/reports">
        <RoleGuard component={Reports} allowedRoles={AUDITOR_ROLES} />
      </Route>
      <Route path="/notices">
        <RoleGuard component={Notices} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/audit">
        <RoleGuard component={Audit} allowedRoles={["super_admin", "auditor"]} />
      </Route>
      <Route path="/settings">
        <RoleGuard component={Settings} allowedRoles={ALL_ROLES} />
      </Route>

      <Route path="/investor/dashboard">
        <InvestorKycGuard component={InvestorDashboard} />
      </Route>
      <Route path="/investor/portfolio">
        <InvestorKycGuard component={InvestorPortfolio} />
      </Route>
      <Route path="/investor/statements">
        <InvestorKycGuard component={InvestorStatements} />
      </Route>
      <Route path="/investor/register">
        <InvestorRegisterGuard />
      </Route>
      <Route path="/investor/marketplace">
        <InvestorKycGuard component={InvestorMarketplace} />
      </Route>
      <Route path="/investor/marketplace/:id">
        <InvestorKycGuard component={InvestorOfferingDetail} />
      </Route>
      <Route path="/investor/offerings">
        <InvestorKycGuard component={InvestorOfferings} />
      </Route>

      <Route path="/kyc-applications">
        <RoleGuard component={KycApplications} allowedRoles={ADMIN_ROLES} />
      </Route>
      <Route path="/offering-applications">
        <RoleGuard component={OfferingApplications} allowedRoles={ADMIN_ROLES} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <QueryClientProvider client={queryClient}>
          <AppRoutes />
        </QueryClientProvider>
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
