import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import {
  createBrowserRouter,
  Navigate,
  Outlet,
  redirect,
  RouterProvider,
} from "react-router-dom";

import ProtectedRoute from "../features/auth/ProtectedRoute";
import { restoreSession } from "../features/auth/session";
import { guard } from "../features/auth/guards";
import Mailbox from "../features/auth/pages/Mailbox";
import Loader from "../shared/components/Loader";
import {
  AccessDenied,
  Maintenance,
  NotFound,
  RouteError,
} from "../shared/routes/UtilityPages";
import {
  dashboardLoader,
  meterDetailLoader,
  reportsLoader,
} from "../features/zone/services/zoneLoaders";
import Records from "../features/workspace/Records";
import Analytics from "../features/workspace/Analytics";
import { Profile, Settings } from "../features/workspace/Account";
import CustomerDetails from "../features/workspace/CustomerDetails";
import Overview from "../features/end-user/pages/Overview";
import Bill from "../features/workspace/Bill";

const Login = lazy(() =>
  import("../features/auth/pages/AuthPages").then((pages) => ({
    default: pages.Login,
  })),
);
const ForgotPassword = lazy(() =>
  import("../features/auth/pages/AuthPages").then((pages) => ({
    default: pages.ForgotPassword,
  })),
);
const ResetPassword = lazy(() =>
  import("../features/auth/pages/AuthPages").then((pages) => ({
    default: pages.ResetPassword,
  })),
);

const ZoneDashboard = lazy(() => import("../features/zone/pages/Dashboard"));
const MeterDetails = lazy(() => import("../features/zone/pages/MeterDetails"));
const ZoneReports = lazy(() => import("../features/zone/pages/Reports"));

const EnterpriseDashboard = lazy(
  () => import("../features/enterprise/pages/Dashboard"),
);
const ZoneDetails = lazy(
  () => import("../features/enterprise/pages/ZoneDetails"),
);

function loadPage(element: ReactNode) {
  return <Suspense fallback={<Loader />}>{element}</Suspense>;
}

function AuthLayout() {
  return (
    <main className="md-center">
      <section className="md-panel md-stack md-auth">
        <p className="md-brand">
          MDMS <span>Meter Data Management System</span>
        </p>
        <Outlet />
      </section>
    </main>
  );
}

const enterprisePages = [
  { path: "profile", element: <Profile /> },
  { path: "dashboard", element: loadPage(<EnterpriseDashboard />) },
  { path: "zones", element: <Records key="zones" collection="zones" /> },
  { path: "zones/:id", element: loadPage(<ZoneDetails />) },
  { path: "meters", element: <Records key="meters" collection="meters" /> },
  { path: "users", element: <Records key="users" collection="users" /> },
  { path: "reports", element: <Analytics title="Enterprise reports" /> },
  { path: "alerts", element: <Records key="alerts" collection="alerts" /> },
  {
    path: "audit-logs",
    element: <Records key="auditLogs" collection="auditLogs" />,
  },
  { path: "settings", element: <Settings /> },
];

const router = createBrowserRouter([
  {
    errorElement: <RouteError />,
    hydrateFallbackElement: (
      <main className="md-center">
        <Loader />
      </main>
    ),
    children: [
      { index: true, element: <Navigate to="/login" replace /> },
      {
        element: <AuthLayout />,
        children: [
          {
            path: "login",
            loader: async () => {
              const user = await restoreSession();
              return user ? redirect("/" + user.area + "/dashboard") : null;
            },
            element: loadPage(<Login />),
          },
          { path: "dev/mailbox", element: <Mailbox /> },
          { path: "forgot-password", element: loadPage(<ForgotPassword />) },
          {
            path: "reset-password/:token",
            element: loadPage(<ResetPassword />),
          },
        ],
      },
      {
        path: "zone",
        loader: guard("zone"),
        element: <ProtectedRoute role="zone" />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "profile", element: <Profile /> },
          {
            path: "dashboard",
            loader: guard("zone", dashboardLoader),
            element: loadPage(<ZoneDashboard />),
          },
          {
            path: "meters",
            element: <Records key="meters" collection="meters" />,
          },
          {
            path: "meters/:meterId",
            loader: guard("zone", meterDetailLoader),
            element: loadPage(<MeterDetails />),
          },
          { path: "users/:id", element: <CustomerDetails /> },
          {
            path: "users",
            element: <Records key="users" collection="users" />,
          },
          {
            path: "reports",
            loader: guard("zone", reportsLoader),
            element: loadPage(<ZoneReports />),
          },
          {
            path: "alerts",
            element: <Records key="alerts" collection="alerts" />,
          },
          { path: "settings", element: <Settings /> },
        ],
      },
      {
        path: "enterprise",
        loader: guard("enterprise"),
        element: <ProtectedRoute role="enterprise" />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          ...enterprisePages,
        ],
      },
      {
        path: "user",
        loader: guard("user"),
        element: <ProtectedRoute role="user" />,
        children: [
          { index: true, element: <Navigate to="dashboard" replace /> },
          { path: "profile", element: <Profile /> },
          {
            path: "bills",
            element: <Records key="bills" collection="bills" />,
          },
          { path: "bills/:id", element: <Bill /> },
          {
            path: "alerts",
            element: <Records key="alerts" collection="alerts" />,
          },
          { path: "meter-data", element: <Analytics title="Meter data" /> },
          { path: "dashboard", element: <Overview /> },
        ],
      },
      // Keep the enterprise branch's older bookmarks working.
      {
        path: "profile",
        loader: async () => {
          const user = await restoreSession();
          return redirect(
            user ? "/" + user.area + "/profile" : "/login?next=/profile",
          );
        },
      },
      ...enterprisePages
        .filter((page) => page.path !== "profile")
        .map(({ path }) => ({
          path,
          loader: ({ request }: { request: Request }) => {
            const url = new URL(request.url);
            return redirect("/enterprise" + url.pathname + url.search);
          },
        })),
      { path: "maintenance", element: <Maintenance /> },
      { path: "access-denied", element: <AccessDenied /> },
      { path: "*", element: <NotFound /> },
    ],
  },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
