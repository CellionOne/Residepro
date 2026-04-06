import { Switch, Route, Router as WouterRouter, useLocation, Redirect } from "wouter";
import { QueryClient, QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ClerkProvider, SignIn, SignUp, Show, useClerk, useUser } from "@clerk/react";
import { useEffect, useRef } from "react";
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

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

const ADMIN_ROLES = ["super_admin", "university_admin", "property_manager", "finance_officer"];
const AUDITOR_ROLES = [...ADMIN_ROLES, "auditor"];
const INVESTOR_ROLES = ["investor"];
const ALL_ROLES = [...AUDITOR_ROLES, "investor"];

function stripBase(path: string): string {
  return basePath && path.startsWith(basePath)
    ? path.slice(basePath.length) || "/"
    : path;
}

if (!clerkPubKey) {
  throw new Error("Missing VITE_CLERK_PUBLISHABLE_KEY in .env file");
}

function SignInPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <SignIn routing="path" path={`${basePath}/sign-in`} signUpUrl={`${basePath}/sign-up`} />
    </div>
  );
}

function SignUpPage() {
  return (
    <div className="flex justify-center items-center min-h-screen bg-gray-50">
      <SignUp routing="path" path={`${basePath}/sign-up`} signInUrl={`${basePath}/sign-in`} />
    </div>
  );
}

function HomeRedirect() {
  const { user } = useUser();
  const role = (user?.publicMetadata as Record<string, unknown>)?.role as string | undefined;

  return (
    <>
      <Show when="signed-in">
        {role === "investor" ? <Redirect to="/investor/dashboard" /> : <Redirect to="/dashboard" />}
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

/**
 * Guards a route: user must be signed in AND have one of the allowed roles.
 * In development, if no role is set, access is granted (mirrors backend behaviour).
 */
function RoleGuard({
  component: Component,
  allowedRoles,
}: {
  component: React.ComponentType;
  allowedRoles: string[];
}) {
  const { user, isLoaded } = useUser();

  return (
    <>
      <Show when="signed-out">
        <Redirect to="/" />
      </Show>
      <Show when="signed-in">
        {isLoaded && (() => {
          const role = (user?.publicMetadata as Record<string, unknown>)?.role as string | undefined;
          const isDev = import.meta.env.DEV;

          if (!role && isDev) {
            return <Component />;
          }

          if (role && allowedRoles.includes(role)) {
            return <Component />;
          }

          if (!role && !isDev) {
            return (
              <div className="flex justify-center items-center min-h-screen">
                <p className="text-gray-500">Your account has no role assigned. Contact your administrator.</p>
              </div>
            );
          }

          return (
            <div className="flex justify-center items-center min-h-screen">
              <p className="text-gray-500">You do not have permission to access this page.</p>
            </div>
          );
        })()}
      </Show>
    </>
  );
}

function ClerkQueryClientCacheInvalidator() {
  const { addListener } = useClerk();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const unsubscribe = addListener(({ user }) => {
      const userId = user?.id ?? null;
      if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
        qc.clear();
      }
      prevUserIdRef.current = userId;
    });
    return unsubscribe;
  }, [addListener, qc]);

  return null;
}

function ClerkProviderWithRoutes() {
  const [, setLocation] = useLocation();

  return (
    <ClerkProvider
      publishableKey={clerkPubKey}
      proxyUrl={clerkProxyUrl}
      routerPush={(to) => setLocation(stripBase(to))}
      routerReplace={(to) => setLocation(stripBase(to), { replace: true })}
    >
      <QueryClientProvider client={queryClient}>
        <ClerkQueryClientCacheInvalidator />
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in/*?" component={SignInPage} />
          <Route path="/sign-up/*?" component={SignUpPage} />
          <Route path="/login"><Redirect to="/sign-in" /></Route>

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
            <RoleGuard component={InvestorDashboard} allowedRoles={INVESTOR_ROLES} />
          </Route>

          <Route path="/investor/portfolio">
            <RoleGuard component={InvestorPortfolio} allowedRoles={INVESTOR_ROLES} />
          </Route>

          <Route path="/investor/statements">
            <RoleGuard component={InvestorStatements} allowedRoles={INVESTOR_ROLES} />
          </Route>

          <Route component={NotFound} />
        </Switch>
      </QueryClientProvider>
    </ClerkProvider>
  );
}

function App() {
  return (
    <TooltipProvider>
      <WouterRouter base={basePath}>
        <ClerkProviderWithRoutes />
      </WouterRouter>
      <Toaster />
    </TooltipProvider>
  );
}

export default App;
