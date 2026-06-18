import { useEffect, useRef } from "react";
import { Switch, Route, Redirect, useLocation, Router as WouterRouter } from "wouter";
import { QueryClientProvider, useQueryClient } from "@tanstack/react-query";
import { queryClient } from "./lib/queryClient";
import { setAuthTokenGetter } from "@workspace/api-client-react";
import { supabase } from "./lib/supabase";
import { AuthProvider, useAuth } from "./lib/auth-context";

import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";

import LandingPage from "./pages/landing";
import SignInPage from "./pages/sign-in";
import SignUpPage from "./pages/sign-up";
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

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoaded } = useAuth();
  if (!isLoaded) return null;
  if (!user) return <Redirect to="/" />;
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
          <Route path="/dashboard" component={() => <ProtectedRoute component={DashboardHome} />} />
          <Route path="/dashboard/products/new" component={() => <ProtectedRoute component={NewProductPage} />} />
          <Route path="/dashboard/products/:id/edit" component={() => <ProtectedRoute component={EditProductPage} />} />
          <Route path="/dashboard/products" component={() => <ProtectedRoute component={ProductsPage} />} />
          <Route path="/dashboard/analytics" component={() => <ProtectedRoute component={AnalyticsPage} />} />
          <Route path="/dashboard/settings" component={() => <ProtectedRoute component={SettingsPage} />} />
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
