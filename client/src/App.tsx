import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/theme-provider";
import { useAuth } from "@/hooks/useAuth";
import NotFound from "@/pages/not-found";
import Landing from "@/pages/landing";
import Register from "@/pages/register";
import AdminLayout from "@/pages/admin/layout";
import Dashboard from "@/pages/admin/dashboard";
import Students from "@/pages/admin/students";
import StudentDetail from "@/pages/admin/student-detail";
import StudentForm from "@/pages/admin/student-form";
import PendingFees from "@/pages/admin/pending-fees";
import FeePlans from "@/pages/admin/fee-plans";
import Settings from "@/pages/admin/settings";

function AdminRoutes() {
  return (
    <AdminLayout>
      <Switch>
        <Route path="/admin" component={Dashboard} />
        <Route path="/admin/students" component={Students} />
        <Route path="/admin/students/new" component={StudentForm} />
        <Route path="/admin/students/:id/edit" component={StudentForm} />
        <Route path="/admin/students/:id" component={StudentDetail} />
        <Route path="/admin/pending" component={PendingFees} />
        <Route path="/admin/fee-plans" component={FeePlans} />
        <Route path="/admin/settings" component={Settings} />
        <Route component={NotFound} />
      </Switch>
    </AdminLayout>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  return (
    <Switch>
      <Route path="/register" component={Register} />
      {isLoading || !isAuthenticated ? (
        <Route path="/" component={Landing} />
      ) : (
        <>
          <Route path="/" component={() => {
            window.location.href = "/admin";
            return null;
          }} />
        </>
      )}
      <Route path="/admin/:rest*" component={AdminRoutes} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider defaultTheme="light" storageKey="kalari-ui-theme">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

export default App;
