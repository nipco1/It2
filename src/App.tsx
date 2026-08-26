import { useEffect } from "react";
import { StoreProvider, useStore } from "./state/store";
import { Shell } from "./components/layout";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import { EquipmentList, EquipmentDetail } from "./pages/Equipment";
import { WorkOrdersPage, NewRequestPage } from "./pages/WorkOrders";
import DailyControl from "./pages/Daily";
import Planning from "./pages/Planning";
import Parts from "./pages/Parts";
import { ReportsCatalog, ReportDetail } from "./pages/Reports";
import Admin, { NotificationsPage } from "./pages/Admin";

/** applies theme + organization accent color to CSS variables */
function ThemeSync() {
  const { s } = useStore();
  useEffect(() => {
    const el = document.documentElement;
    el.classList.toggle("dark", s.settings.theme === "dark");
    el.style.setProperty("--color-accent", s.settings.login.accent);
  }, [s.settings.theme, s.settings.login.accent]);
  return null;
}

function Router() {
  const { user, route } = useStore();
  if (!user) return <Login />;

  let page: React.ReactNode;
  switch (route.page) {
    case "daily": page = <DailyControl param={route.param} />; break;
    case "newrequest": page = <NewRequestPage param={route.param} />; break;
    case "workorders": page = <WorkOrdersPage param={route.param} />; break;
    case "equipment": page = <EquipmentList />; break;
    case "equipment-detail": page = <EquipmentDetail id={route.param || ""} />; break;
    case "planning": page = <Planning />; break;
    case "parts": page = <Parts />; break;
    case "reports": page = <ReportsCatalog />; break;
    case "report-detail": page = <ReportDetail id={route.param || "em"} />; break;
    case "notifications": page = <NotificationsPage />; break;
    case "admin": page = user.role === "admin" || user.role === "manager" ? <Admin /> : <Dashboard />; break;
    default: page = <Dashboard />;
  }
  return <Shell>{page}</Shell>;
}

export default function App() {
  return (
    <StoreProvider>
      <ThemeSync />
      <Router />
    </StoreProvider>
  );
}
