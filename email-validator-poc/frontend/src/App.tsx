import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { ServiceRoute } from "./auth/ServiceRoute";
import { AdminLayout } from "./layouts/AdminLayout";
import { AppLayout } from "./layouts/AppLayout";
import { AdminAnalyticsPage } from "./pages/admin/AdminAnalytics";
import { AdminMonitoringPage } from "./pages/admin/AdminMonitoring";
import { AdminPlansPage } from "./pages/admin/AdminPlans";
import { AdminQueriesPage } from "./pages/admin/AdminQueries";
import { AdminUsers } from "./pages/AdminUsers";
import { ApiDocs } from "./pages/ApiDocs";
import { BulkVerify } from "./pages/BulkVerify";
import { CreditsPage } from "./pages/Credits";
import { PricingPage } from "./pages/Pricing";
import { Dashboard } from "./pages/Dashboard";
import { History } from "./pages/History";
import { Login } from "./pages/Login";
import { Register } from "./pages/Register";
import { Services } from "./pages/Services";
import { Verify } from "./pages/Verify";
import { BlacklistMonitor } from "./pages/services/BlacklistMonitor";
import { DeliverabilityDashboard } from "./pages/services/DeliverabilityDashboard";
import { DmarcMonitor } from "./pages/services/DmarcMonitor";
import { EmailActivity } from "./pages/services/EmailActivity";
import { EmailFinder } from "./pages/services/EmailFinder";
import { EmailScoring } from "./pages/services/EmailScoring";
import { EmailWarmup } from "./pages/services/EmailWarmup";
import { InboxPlacement } from "./pages/services/InboxPlacement";
import { ServerTesting } from "./pages/services/ServerTesting";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      {/* End-user product workspace — admins are redirected away */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="services" element={<Services />} />
          <Route path="history" element={<History />} />
          <Route path="pricing" element={<PricingPage />} />
          <Route path="credits" element={<CreditsPage />} />
          <Route path="api-docs" element={<ApiDocs />} />

          <Route element={<ServiceRoute service="verify" />}>
            <Route path="verify" element={<Verify />} />
          </Route>
          <Route element={<ServiceRoute service="bulk" />}>
            <Route path="bulk" element={<BulkVerify />} />
          </Route>
          <Route element={<ServiceRoute service="scoring" />}>
            <Route path="services/scoring" element={<EmailScoring />} />
          </Route>
          <Route element={<ServiceRoute service="finder" />}>
            <Route path="services/finder" element={<EmailFinder />} />
          </Route>
          <Route element={<ServiceRoute service="activity" />}>
            <Route path="services/activity" element={<EmailActivity />} />
          </Route>
          <Route element={<ServiceRoute service="warmup" />}>
            <Route path="services/warmup" element={<EmailWarmup />} />
          </Route>
          <Route element={<ServiceRoute service="placement" />}>
            <Route path="services/placement" element={<InboxPlacement />} />
          </Route>
          <Route element={<ServiceRoute service="server_test" />}>
            <Route path="services/server-test" element={<ServerTesting />} />
          </Route>
          <Route element={<ServiceRoute service="blacklist" />}>
            <Route path="services/blacklist" element={<BlacklistMonitor />} />
          </Route>
          <Route element={<ServiceRoute service="dmarc" />}>
            <Route path="services/dmarc" element={<DmarcMonitor />} />
          </Route>
          <Route element={<ServiceRoute service="deliverability" />}>
            <Route path="services/deliverability" element={<DeliverabilityDashboard />} />
          </Route>
        </Route>
      </Route>

      {/* Provider console — ops only */}
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminMonitoringPage />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="plans" element={<AdminPlansPage />} />
          <Route path="analytics" element={<AdminAnalyticsPage />} />
          <Route path="queries" element={<AdminQueriesPage />} />
          <Route path="credits" element={<Navigate to="/admin/plans" replace />} />
          <Route path="sessions" element={<Navigate to="/admin" replace />} />
          <Route path="system" element={<Navigate to="/admin" replace />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
