import { lazy, Suspense, type ComponentType } from "react";
import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { LanguageProvider } from "@/i18n";
import Home from "@/pages/home";

// The home page loads eagerly (it is the landing page); everything else is split
// into its own chunk so first paint on a phone stays light.
const lazyPage = (loader: () => Promise<{ default: ComponentType<any> }>) => lazy(loader);
const Login = lazyPage(() => import("@/pages/login"));
const ForgotPassword = lazyPage(() => import("@/pages/forgot-password"));
const ResetPassword = lazyPage(() => import("@/pages/reset-password"));
const MyClaims = lazyPage(() => import("@/pages/my-claims"));
const Unsubscribed = lazyPage(() => import("@/pages/unsubscribed"));
const SignPoa = lazyPage(() => import("@/pages/sign-poa"));
const KitPage = lazyPage(() => import("@/pages/kit"));
const Pricing = lazyPage(() => import("@/pages/pricing"));
const AdminClaim = lazyPage(() => import("@/pages/admin-claim"));
const AdminDashboard = lazyPage(() => import("@/pages/admin-dashboard"));
const AdminSetup = lazyPage(() => import("@/pages/admin-setup"));
const Register = lazyPage(() => import("@/pages/register"));
const NotFound = lazyPage(() => import("@/pages/not-found"));
const LegalPage = lazyPage(() => import("@/pages/legal"));
const ApprGuide = lazyPage(() => import("@/pages/appr-guide").then((m) => ({ default: m.ApprGuide })));
const ConsentDemo = import.meta.env.DEV ? lazyPage(() => import("@/components/consent-demo").then((m) => ({ default: m.ConsentDemo }))) : null;

function PageFallback() {
  return (
    <div className="min-h-[50vh] grid place-items-center" role="status" aria-live="polite">
      <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      <span className="sr-only">Loading</span>
    </div>
  );
}

function Router() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Switch>
        <Route path="/admin/setup" component={AdminSetup} />
        <Route path="/admin/claims/:id" component={AdminClaim} />
        <Route path="/admin" component={AdminDashboard} />
        <Route path="/login" component={Login} />
        <Route path="/forgot-password" component={ForgotPassword} />
        <Route path="/reset-password" component={ResetPassword} />
        <Route path="/register" component={Register} />
        <Route path="/my-claims" component={MyClaims} />
        <Route path="/unsubscribed" component={Unsubscribed} />
        <Route path="/sign/:claimId" component={SignPoa} />
        <Route path="/kit/:claimId" component={KitPage} />
        <Route path="/pricing" component={Pricing} />
        <Route path="/appr-guide" component={ApprGuide} />
        <Route path="/privacy" component={LegalPage} />
        <Route path="/terms" component={LegalPage} />
        <Route path="/legal/:type" component={LegalPage} />
        {ConsentDemo && <Route path="/consent-demo" component={ConsentDemo} />}
        <Route path="/" component={Home} />
        <Route component={NotFound} />
      </Switch>
    </Suspense>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <ThemeProvider>
          <TooltipProvider>
            <div className="min-h-screen bg-background text-foreground">
              <Toaster />
              <Router />
            </div>
          </TooltipProvider>
        </ThemeProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
}

export default App;
