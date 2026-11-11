import { useState } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { ChevronDown, ChevronUp, RotateCcw, Shield, UserCheck } from 'lucide-react';
import { useAuth } from './context/AuthAndRBACContext';
import { AppShell } from './components/shell/Shell';
import { RoleBadge, cx } from './components/ui/primitives';
import Login from './screens/Login';
import Signup from './screens/Signup';
import Home from './screens/Home';
import OnboardClient from './screens/OnboardClient';
import DocxPreviewer from './screens/DocxPreviewer';
import ManageUsers from './screens/ManageUsers';
import UpdateCase from './screens/UpdateCase';
import NotificationConsole from './screens/NotificationConsole';
import AuditLogger from './screens/AuditLogger';
import RequestsQueue from './screens/RequestsQueue';

function ToastViewport() {
  const { toasts, dismissToast } = useAuth();
  if (!toasts?.length) return null;

  return (
    <div className="fixed bottom-16 right-5 z-50 flex flex-col gap-2.5 max-w-sm w-full pointer-events-none">
      {toasts.map((t) => {
        const isHigh = t.priority === 'HIGH' || t.kind === 'security';
        return (
          <div
            key={t.id}
            role="status"
            className={cx(
              'pointer-events-auto p-3.5 panel border-l-[3px] animate-rise shadow-xl flex items-start justify-between gap-3',
              isHigh
                ? 'border-l-[#B4472F] dark:border-l-[#D25A3E] bg-[#FCF1EC] dark:bg-[#1F0E0B]'
                : 'border-l-[#B5893D] dark:border-l-[#C89D4F]',
            )}
          >
            <div className="min-w-0">
              <div className={cx(
                'font-mono text-[11px] font-bold tracking-[0.1em] uppercase',
                isHigh ? 'text-[#9A3A22] dark:text-[#E58A6F]' : 'text-[#181210] dark:text-[#F4EFE6]',
              )}>
                {t.title}
              </div>
              {t.body && (
                <div className="text-[12px] text-[#5A5048] dark:text-[#9E9289] mt-0.5 leading-relaxed">
                  {t.body}
                </div>
              )}
            </div>
            <button
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss alert"
              className="text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6] p-1 text-xs"
            >
              ✕
            </button>
          </div>
        );
      })}
    </div>
  );
}

function DevRoleSwitcher() {
  const { db, user, impersonate, resetDemo, runtimeConfig, devMode, refreshRuntimeEnv, toast } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);

  if (!user || !devMode) return null;
  if (String(runtimeConfig?.VITE_ENABLE_DEV_ROLE_SWITCHER || 'true').toLowerCase() === 'false') return null;

  return (
    <div className="fixed bottom-2 left-5 z-40">
      {open ? (
        <div className="panel p-3.5 w-80 shadow-2xl animate-rise border-[#C59B52] dark:border-[#9E7B3B]">
          <div className="flex items-center justify-between pb-2.5 mb-2.5 border-b border-[#EFEAE1] dark:border-[#261B18]">
            <span className="font-mono text-[10px] font-bold tracking-[0.14em] uppercase text-[#7A5A22] dark:text-[#C89D4F] flex items-center gap-1.5">
              <Shield size={12} /> Dev RBAC Role Switcher
            </span>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6]"
              aria-label="Collapse Dev Role Switcher"
            >
              <ChevronDown size={14} />
            </button>
          </div>
          <div className="space-y-1.5 max-h-60 overflow-y-auto">
            {db.users.map((u) => {
              const active = user?.id === u.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  id={`switch-role-${u.id}`}
                  onClick={() => {
                    impersonate(u.id);
                    if (!u.active) nav('/login');
                  }}
                  className={cx(
                    'w-full text-left px-2.5 py-2 border flex items-center justify-between gap-2 transition-colors',
                    active
                      ? 'border-[#C59B52] bg-[#FBF5E8] dark:border-[#C89D4F] dark:bg-[#1F1610]'
                      : 'border-[#E6DFD1] bg-white hover:border-[#C59B52] dark:border-[#261B18] dark:bg-[#140D0B]',
                  )}
                >
                  <div className="min-w-0">
                    <div className="text-[12px] font-semibold truncate">
                      {u.name} {!u.active && <span className="text-[#9A3A22] dark:text-[#E58A6F]">(Deactivated)</span>}
                    </div>
                    <div className="font-mono text-[9px] text-[#7A7067] dark:text-[#8A7E74] truncate">{u.role}</div>
                  </div>
                  <RoleBadge role={u.role} short />
                </button>
              );
            })}
          </div>
          <div className="mt-2.5 pt-2.5 border-t border-[#EFEAE1] dark:border-[#261B18] space-y-2">
            <div className="subpanel p-2 font-mono text-[9px] text-[#6E655F] dark:text-[#8A7E74]">
              <div className="flex items-center justify-between">
                <span className="uppercase text-[#7A5A22] dark:text-[#C89D4F]">Runtime env.prod API:</span>
                <button
                  type="button"
                  onClick={async () => {
                    const cfg = await refreshRuntimeEnv();
                    toast({
                      title: 'Runtime env.prod Reloaded',
                      body: `API Base URL: ${cfg.VITE_API_BASE_URL}`,
                    });
                  }}
                  className="underline hover:text-[#181210] dark:hover:text-[#F4EFE6]"
                >
                  Reload env.prod
                </button>
              </div>
              <div className="truncate mt-0.5 text-[#181210] dark:text-[#F4EFE6]">
                {runtimeConfig?.VITE_API_BASE_URL}
              </div>
            </div>
            <div className="flex justify-between items-center">
              <button
                type="button"
                onClick={() => { resetDemo(); nav('/login'); }}
                className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#9A3A22] dark:text-[#E58A6F] hover:underline flex items-center gap-1"
              >
                <RotateCcw size={11} /> Reset Demo DB
              </button>
              <span className="micro !text-[9px]">4 RBAC Tiers</span>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          id="dev-role-switcher-btn"
          onClick={() => setOpen(true)}
          className="h-8 px-3 panel border-[#C59B52] dark:border-[#9E7B3B] font-mono text-[10px] tracking-[0.14em] uppercase flex items-center gap-2 text-[#7A5A22] dark:text-[#C89D4F] shadow-lg"
        >
          <UserCheck size={12} /> Role: {user.role} <ChevronUp size={12} />
        </button>
      )}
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

export default function App() {
  const { user } = useAuth();

  return (
    <>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/home" replace /> : <Login />} />
        <Route path="/signup" element={user ? <Navigate to="/home" replace /> : <Signup />} />
        <Route
          path="/home"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/onboard"
          element={
            <ProtectedRoute>
              <OnboardClient />
            </ProtectedRoute>
          }
        />
        <Route
          path="/docx"
          element={
            <ProtectedRoute>
              <DocxPreviewer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/docx/:caseId"
          element={
            <ProtectedRoute>
              <DocxPreviewer />
            </ProtectedRoute>
          }
        />
        <Route
          path="/users"
          element={
            <ProtectedRoute>
              <ManageUsers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cases"
          element={
            <ProtectedRoute>
              <UpdateCase />
            </ProtectedRoute>
          }
        />
        <Route
          path="/cases/:caseId"
          element={
            <ProtectedRoute>
              <UpdateCase />
            </ProtectedRoute>
          }
        />
        <Route
          path="/requests"
          element={
            <ProtectedRoute>
              <RequestsQueue />
            </ProtectedRoute>
          }
        />
        <Route
          path="/audit"
          element={
            <ProtectedRoute>
              <AuditLogger />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notifications"
          element={
            <ProtectedRoute>
              <NotificationConsole />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<Navigate to={user ? '/home' : '/login'} replace />} />
      </Routes>
      <DevRoleSwitcher />
      <ToastViewport />
    </>
  );
}
