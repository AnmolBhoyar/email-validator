import { Navigate, Route, Routes } from "react-router-dom";
import { AppLayout } from "./layouts/AppLayout";
import { ApiDocs } from "./pages/ApiDocs";
import { BulkVerify } from "./pages/BulkVerify";
import { Dashboard } from "./pages/Dashboard";
import { History } from "./pages/History";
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
