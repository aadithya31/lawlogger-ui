import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthAndRBACContext';
import { AppShell } from './components/shell/Shell';
import Login from './screens/Login';

function ToastViewport() {
  const { toasts, dismissToast } = useAuth();
  if (!toasts?.length) return null;

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => (
        <div
          key={t.id}
          className="pointer-events-auto p-3.5 panel border-l-[3px] border-l-[#B5893D] dark:border-l-[#C89D4F] animate-rise shadow-xl flex items-start justify-between gap-3"
        >
          <div className="min-w-0">
            <div className="font-mono text-[11px] font-bold tracking-[0.1em] uppercase text-[#181210] dark:text-[#F4EFE6]">{t.title}</div>
            {t.body && <div className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5 leading-relaxed">{t.body}</div>}
          </div>
          <button
            onClick={() => dismissToast(t.id)}
            aria-label="Dismiss alert"
            className="text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6] p-1 text-xs"
          >
            ✕
          </button>
        </div>
      ))}
    </div>
  );
}

function ProtectedRoute({ children }) {
  const { user } = useAuth();
  if (!user) {
    return <Navigate to="/login" replace />;
  }
  return <AppShell>{children}</AppShell>;
}

function PlaceholderScreen({ title, subtitle }) {
  return (
    <div className="panel p-8">
      <div className="micro mb-2">Module Under Construction</div>
      <h2 className="text-[22px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">{title}</h2>
      <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-2">{subtitle}</p>
    </div>
  );
}

export default function App() {
  const { user } = useAuth();

  return (
    <>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/home" replace /> : <Login />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="What's on your Mind" subtitle="Case Logger Terminal Home Module" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cases"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="Cases & Settlements" subtitle="Manage and view assigned cases and settlement agreements" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/onboard"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="Onboard Client" subtitle="Register a new case or loan settlement profile" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="Manage Users" subtitle="Signatory user credentials and role access control" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="Requests & Approvals" subtitle="Pending approvals and associate assignment requests" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/audit"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="Audit Logger" subtitle="Enclave tamper-evident chronological event log" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <PlaceholderScreen title="Notification Console" subtitle="Configure personalized event subscription triggers" />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={user ? "/home" : "/login"} replace />} />
      </Routes>
      <ToastViewport />
    </>
  );
}
