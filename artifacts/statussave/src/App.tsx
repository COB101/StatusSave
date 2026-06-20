import { useEffect, useRef } from "react";
import { Switch, Route, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { setAuthTokenGetter, useGetMyProfile, getGetMyProfileQueryKey } from "@workspace/api-client-react";
import { supabase } from "./lib/supabase";
import { AuthProvider, useAuth } from "./lib/auth-context";

import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";

import LandingPage from "./pages/landing";
import SignInPage from "./pages/sign-in";
import SignUpPage from "./pages/sign-up";
import ForgotPasswordPage from "./pages/forgot-password";
import ResetPasswordPage from "./pages/reset-password";
import VerifyEmailPage from "./pages/verify-email";
import OnboardingPage from "./pages/onboarding";
import NotFound from "./pages/not-found";
import StorePage from "./pages/store";
import ProductPage from "./pages/product";

import { DashboardLayout } from "./components/layout/dashboard-layout";
import DashboardHome from "./pages/dashboard";
import ProductsPage from "./pages/dashboard/products";
import NewProductPage from "./pages/dashboard/products/new";
import EditProductPage from "./pages/dashboard/products/edit";
import AnalyticsPage from "./pages/dashboard/analytics";
import SettingsPage from "./pages/dashboard/settings";

const basePath = import.meta.env.BASE_URL.replace(/\/$/, "");

setAuthTokenGetter(async () => {
  const { data } = await supabase.auth.getSession();
  return data.session?.access_token ?? null;
});

function HomeRedirect() {
  const { user, isLoaded } = useAuth();
  if (!isLoaded) return null;
  if (user) return <Redirect to="/dashboard" />;
  return <LandingPage />;
}

function AuthRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoaded } = useAuth();
  if (!isLoaded) return null;
  if (!user) return <Redirect to="/" />;
  if (!user.email_confirmed_at) return <VerifyEmailPage />;
  return <Component />;
}

function DashboardRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoaded } = useAuth();
  const [, setLocation] = useLocation();
  const { data: profile, isLoading: profileLoading, isError: profileError } = useGetMyProfile({
    query: {
      queryKey: getGetMyProfileQueryKey(),
      enabled: isLoaded && !!user,
      retry: false,
    },
  });

  if (!isLoaded) return null;
  if (!user) return <Redirect to="/" />;
  if (!user.email_confirmed_at) return <VerifyEmailPage />;

  if (profileLoading) return null;

  const needsOnboarding =
    profileError ||
    !profile?.storeSlug ||
    !profile?.whatsappNumber;

  if (needsOnboarding) {
    if (setLocation) setLocation("/onboarding");
    return <Redirect to="/onboarding" />;
  }

  return (
    <DashboardLayout>
      <Component />
    </DashboardLayout>
  );
}

function AuthCacheInvalidator() {
  const { user } = useAuth();
  const qc = useQueryClient();
  const prevUserIdRef = useRef<string | null | undefined>(undefined);

  useEffect(() => {
    const userId = user?.id ?? null;
    if (prevUserIdRef.current !== undefined && prevUserIdRef.current !== userId) {
      qc.clear();
    }
    prevUserIdRef.current = userId;
  }, [user, qc]);

  return null;
}

function AppRoutes() {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthCacheInvalidator />
      <TooltipProvider>
        <Switch>
          <Route path="/" component={HomeRedirect} />
          <Route path="/sign-in" component={SignInPage} />
          <Route path="/sign-up" component={SignUpPage} />
          <Route path="/forgot-password" component={ForgotPasswordPage} />
          <Route path="/reset-password" component={ResetPasswordPage} />
          <Route path="/onboarding" component={() => <AuthRoute component={OnboardingPage} />} />
          <Route path="/dashboard" component={() => <DashboardRoute component={DashboardHome} />} />
          <Route path="/dashboard/products/new" component={() => <DashboardRoute component={NewProductPage} />} />
          <Route path="/dashboard/products/:id/edit" component={() => <DashboardRoute component={EditProductPage} />} />
          <Route path="/dashboard/products" component={() => <DashboardRoute component={ProductsPage} />} />
          <Route path="/dashboard/analytics" component={() => <DashboardRoute component={AnalyticsPage} />} />
          <Route path="/dashboard/settings" component={() => <DashboardRoute component={SettingsPage} />} />
          <Route path="/store/:storeSlug" component={StorePage} />
          <Route path="/product/:slug" component={ProductPage} />
          <Route component={NotFound} />
        </Switch>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

function App() {
  return (
    <ThemeProvider defaultTheme="system" storageKey="statussave-theme">
      <WouterRouter base={basePath}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </WouterRouter>
      <Toaster />
    </ThemeProvider>
  );
}

export default App;
