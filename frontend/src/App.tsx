import { useEffect } from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./components/AuthContext";
import { ThemeProvider } from "./components/ThemeContext";
import AdminRoute from "./components/AdminRoute";
import CandidateRoute from "./components/CandidateRoute";
import Layout from "./components/Layout";
import PortalLayout from "./components/PortalLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { ToastProvider } from "./components/Toast";
import { setUnauthorizedHandler } from "./api";
import ApplicationDetail from "./pages/ApplicationDetail";
import CandidateProfile from "./pages/CandidateProfile";
import Candidates from "./pages/Candidates";
import Dashboard from "./pages/Dashboard";
import JobDetail from "./pages/JobDetail";
import Jobs from "./pages/Jobs";
import Login from "./pages/Login";
import Pipeline from "./pages/Pipeline";
import Register from "./pages/Register";
import Reports from "./pages/Reports";
import AdminUsers from "./pages/AdminUsers";
import PortalApplications from "./pages/portal/PortalApplications";
import PortalJobDetail from "./pages/portal/PortalJobDetail";
import PortalJobs from "./pages/portal/PortalJobs";
import PortalLogin from "./pages/portal/PortalLogin";
import PortalRegister from "./pages/portal/PortalRegister";

function AuthEvents() {
  const { logout, isCandidate } = useAuth();

  useEffect(() => {
    setUnauthorizedHandler(() => {
      logout();
      window.location.href = isCandidate ? "/portal/login" : "/login";
    });
  }, [logout, isCandidate]);

  return null;
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/portal/login" element={<PortalLogin />} />
      <Route path="/portal/register" element={<PortalRegister />} />
      <Route path="/portal" element={<Navigate to="/portal/jobs" replace />} />

      <Route element={<PortalLayout />}>
        <Route path="/portal/jobs" element={<PortalJobs />} />
        <Route path="/portal/jobs/:id" element={<PortalJobDetail />} />
        <Route element={<CandidateRoute />}>
          <Route path="/portal/applications" element={<PortalApplications />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/jobs" element={<Jobs />} />
          <Route path="/jobs/:id" element={<JobDetail />} />
          <Route path="/candidates" element={<Candidates />} />
          <Route path="/candidates/:id" element={<CandidateProfile />} />
          <Route path="/pipeline" element={<Pipeline />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/applications/:id" element={<ApplicationDetail />} />
          <Route element={<AdminRoute />}>
            <Route path="/admin/users" element={<AdminUsers />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <BrowserRouter>
        <ToastProvider>
          <AuthProvider>
            <AuthEvents />
            <AppRoutes />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ThemeProvider>
  );
}
