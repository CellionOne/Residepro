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

const queryClient = new QueryClient();

const clerkPubKey = import.meta.env.VITE_CLERK_PUBLISHABLE_KEY;
const clerkProxyUrl = import.meta.env.VITE_CLERK_PROXY_URL;
const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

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
  return (
    <>
      <Show when="signed-in">
        <Redirect to="/dashboard" />
      </Show>
      <Show when="signed-out">
        <Landing />
      </Show>
    </>
  );
}

function AdminRoute({ component: Component }: { component: React.ComponentType }) {
  return (
    <>
      <Show when="signed-in">
        <Component />
      </Show>
      <Show when="signed-out">
        <Redirect to="/" />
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

          <Route path="/dashboard"><AdminRoute component={Dashboard} /></Route>
          <Route path="/residences"><AdminRoute component={Residences} /></Route>
          <Route path="/residences/:id"><AdminRoute component={ResidenceDetail} /></Route>
          <Route path="/rooms"><AdminRoute component={Rooms} /></Route>
          <Route path="/bed-spaces"><AdminRoute component={BedSpaces} /></Route>
          <Route path="/investors"><AdminRoute component={Investors} /></Route>
          <Route path="/investors/:id"><AdminRoute component={InvestorDetail} /></Route>
          <Route path="/offerings"><AdminRoute component={Offerings} /></Route>
          <Route path="/ownership"><AdminRoute component={Ownership} /></Route>
          <Route path="/occupancy"><AdminRoute component={Occupancy} /></Route>
          <Route path="/revenue"><AdminRoute component={Revenue} /></Route>
          <Route path="/expenses"><AdminRoute component={Expenses} /></Route>
          <Route path="/periods"><AdminRoute component={Periods} /></Route>
          <Route path="/statements"><AdminRoute component={Statements} /></Route>
          <Route path="/reports"><AdminRoute component={Reports} /></Route>
          <Route path="/notices"><AdminRoute component={Notices} /></Route>
          <Route path="/audit"><AdminRoute component={Audit} /></Route>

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
