import { useAuth } from "../contexts/useAuth.js";
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import RequireAuth from "./RequireAuth.jsx";
import { AuthProvider } from "../contexts/AuthContext.jsx";
import { AppDataProvider } from "../contexts/AppDataContext.jsx";
import AppLayout from "../layouts/AppLayout.jsx";
import LoginPage from "../pages/LoginPage.jsx";

const DashboardPage = lazy(() => import("../pages/DashboardPage.jsx"));
const WorkoutSelectionPage = lazy(() => import("../pages/WorkoutSelectionPage.jsx"));
const LiveWorkoutPage = lazy(() => import("../pages/LiveWorkoutPage.jsx"));
const WorkoutHistoryPage = lazy(() => import("../pages/WorkoutHistoryPage.jsx"));
const AnalyticsPage = lazy(() => import("../pages/AnalyticsPage.jsx"));
const PlannerPage = lazy(() => import("../pages/PlannerPage.jsx"));
const SettingsPage = lazy(() => import("../pages/SettingsPage.jsx"));
const HelpPage = lazy(() => import("../pages/HelpPage.jsx"));
const NotFoundPage = lazy(() => import("../pages/NotFoundPage.jsx"));

const AdminPage = lazy(() => import("../pages/AdminPage.jsx"));
function Home() {
  const { role } = useAuth();
  return role === "admin" ? <AdminPage /> : <DashboardPage />;
}
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense
          fallback={
            <div className="mx-auto max-w-7xl px-5 py-12 text-sm text-muted" role="status">
              Loading FitForm…
            </div>
          }
        >
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route element={<RequireAuth />}>
              <Route
                element={
                  <AppDataProvider>
                    <AppLayout />
                  </AppDataProvider>
                }
              >
                <Route index element={<Home />} />
                <Route path="workout" element={<WorkoutSelectionPage />} />
                <Route path="workout/:exerciseId" element={<LiveWorkoutPage />} />
                <Route path="history" element={<WorkoutHistoryPage />} />
                <Route path="analytics" element={<AnalyticsPage />} />
                <Route path="planner" element={<PlannerPage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="help" element={<HelpPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Route>
            </Route>
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  );
}
