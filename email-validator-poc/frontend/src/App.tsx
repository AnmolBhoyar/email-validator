import { Navigate, Route, Routes } from "react-router-dom";
import { ProtectedRoute } from "./auth/ProtectedRoute";
import { AdminLayout } from "./layouts/AdminLayout";
import { AppLayout } from "./layouts/AppLayout";
import { AdminOverviewPage } from "./pages/admin/AdminOverview";
import { AdminSessionsPage } from "./pages/admin/AdminSessions";
import { AdminSystemPage } from "./pages/admin/AdminSystem";
import { AdminUsers } from "./pages/AdminUsers";
import { ApiDocs } from "./pages/ApiDocs";
import { BulkVerify } from "./pages/BulkVerify";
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

      {/* End-user product workspace */}
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<Dashboard />} />
          <Route path="services" element={<Services />} />
          <Route path="verify" element={<Verify />} />
          <Route path="bulk" element={<BulkVerify />} />
          <Route path="history" element={<History />} />
          <Route path="api-docs" element={<ApiDocs />} />
          <Route path="services/scoring" element={<EmailScoring />} />
          <Route path="services/finder" element={<EmailFinder />} />
          <Route path="services/activity" element={<EmailActivity />} />
          <Route path="services/warmup" element={<EmailWarmup />} />
          <Route path="services/placement" element={<InboxPlacement />} />
          <Route path="services/server-test" element={<ServerTesting />} />
          <Route path="services/blacklist" element={<BlacklistMonitor />} />
          <Route path="services/dmarc" element={<DmarcMonitor />} />
          <Route path="services/deliverability" element={<DeliverabilityDashboard />} />
        </Route>
      </Route>

      {/* Separate admin console — ops only, not validation suite */}
      <Route element={<ProtectedRoute adminOnly />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="sessions" element={<AdminSessionsPage />} />
          <Route path="system" element={<AdminSystemPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
