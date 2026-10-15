import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_CASES, SEED_REQUESTS, SEED_USERS, seedAudit, defaultPrefs, EVENT_TYPES } from '../data/seed';
import { applyChanges, diffCase } from '../data/fields';
import { can, canDecide, ROLES } from '../lib/rbac';
import { verifyTotp } from '../lib/totp';

const DB_KEY = 'cl.db.v2';
const SESSION_KEY = 'cl.session.v1';

const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();

const freshDb = () => ({
  users: SEED_USERS,
  cases: SEED_CASES,
  requests: SEED_REQUESTS,
  audit: seedAudit(),
  notifications: [
    { id: 'n01', userId: 'u01', ts: new Date(Date.now() - 420 * 60000).toISOString(), priority: 'HIGH', title: 'Document downloaded', body: 'Priya Iyer downloaded Settlement Proposal — VCA/OTS/2026/0142', read: false },
    { id: 'n02', userId: 'u01', ts: new Date(Date.now() - 160 * 60000).toISOString(), priority: 'NORMAL', title: 'Approval required', body: 'Karan Shah requested Associate assignment — VCA/OTS/2026/0171', read: false },
  ],
  prefs: {},
  caseSeq: 190,
});

const load = () => {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) return JSON.parse(raw);
  } catch { /* fall through */ }
  return freshDb();
};

const EVENT_LABEL = Object.fromEntries(EVENT_TYPES.map((e) => [e.key, e.label]));
EVENT_LABEL.MFA_VERIFIED = 'MFA verified';

// Append an audit entry and fan out notifications to MP / Admin according to their trigger preferences.
function withAudit(db, entry) {
  const log = { id: uid('a'), ts: now(), status: 'SUCCESS', clientName: '', caseNo: '', detail: '', ...entry };
  const notifs = [];
  for (const r of db.users) {
    if (!r.active || (r.role !== ROLES.MP && r.role !== ROLES.ADMIN)) continue;
    const prefs = db.prefs[r.id] || defaultPrefs();
    const forcedDocx = entry.action === 'DOCUMENT_DOWNLOAD' && r.role === ROLES.MP;
    if (forcedDocx || (r.id !== entry.actorId && prefs[entry.action])) {
      notifs.push({
        id: uid('n'), userId: r.id, ts: log.ts, read: false,
        priority: forcedDocx || entry.action === 'DELETE_REQUEST' || entry.action === 'LOGIN_BLOCKED' ? 'HIGH' : 'NORMAL',
        title: forcedDocx ? 'SECURITY ALERT' : EVENT_LABEL[entry.action] || entry.action,
        body: forcedDocx
          ? `Document ${entry.fileName} downloaded by ${entry.actorName} (${entry.role})${log.caseNo ? ' — ' + log.caseNo : ''}`
          : `${entry.actorName} · ${log.detail}${log.caseNo ? ' — ' + log.caseNo : ''}`,
      });
    }
  }
  return { ...db, audit: [log, ...db.audit].slice(0, 2000), notifications: [...notifs, ...db.notifications] };
}

const Ctx = createContext(null);

export function AuthAndRBACProvider({ children }) {
  const [db, setDbState] = useState(load);
  const dbRef = useRef(db);
  const [session, setSession] = useState(() => {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY)) || null; } catch { return null; }
  });
  const [toasts, setToasts] = useState([]);
  const [flash, setFlash] = useState(null);

  const commit = useCallback((next) => {
    dbRef.current = next;
    setDbState(next);
  }, []);

  useEffect(() => { localStorage.setItem(DB_KEY, JSON.stringify(db)); }, [db]);
  useEffect(() => {
    if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    else localStorage.removeItem(SESSION_KEY);
  }, [session]);

  const user = useMemo(() => (session ? db.users.find((u) => u.id === session.userId) || null : null), [db.users, session]);
  const role = user?.role;
  const userById = useCallback((id) => dbRef.current.users.find((u) => u.id === id), []);
  const actor = () => ({ actorId: user?.id, actorName: user?.name, role: user?.role });

  const toast = useCallback((t) => {
    const id = uid('t');
    setToasts((x) => [...x, { id, ...t }]);
    setTimeout(() => setToasts((x) => x.filter((y) => y.id !== id)), t.priority === 'HIGH' ? 7000 : 4200);
  }, []);
  const dismissToast = (id) => setToasts((x) => x.filter((y) => y.id !== id));

  // Surface new notifications addressed to the active user as toasts.
  const seenRef = useRef(new Set(db.notifications.map((n) => n.id)));
  useEffect(() => {
    for (const n of db.notifications) {
      if (seenRef.current.has(n.id)) continue;
      seenRef.current.add(n.id);
      if (user && n.userId === user.id) toast({ title: n.title, body: n.body, priority: n.priority, kind: 'alert' });
    }
  }, [db.notifications, user, toast]);

  // Kick out a session whose user has been deactivated.
  useEffect(() => {
    if (user && !user.active) {
      setFlash({ type: 'DEACTIVATED', email: user.email });
      setSession(null);
    }
  }, [user]);

  /* ---------------- Auth ---------------- */

  const login = useCallback((email, password) => {
    const d = dbRef.current;
    const u = d.users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
    const base = u ? { actorId: u.id, actorName: u.name, role: u.role } : { actorId: null, actorName: email || 'unknown', role: '—' };
    if (!u) { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'FAILED', detail: 'Unknown identity' })); return { ok: false, error: 'NOT_FOUND' }; }
    if (u.status === 'pending') { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'DENIED', detail: 'Pending activation' })); return { ok: false, error: 'PENDING' }; }
    if (!u.active) { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'DENIED', detail: 'Account deactivated' })); return { ok: false, error: 'DEACTIVATED', user: u }; }
    if (u.password !== password) { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'FAILED', detail: 'Invalid passphrase' })); return { ok: false, error: 'BAD_PASSWORD' }; }
    commit(withAudit(d, { ...base, action: 'LOGIN', detail: 'Credentials verified — MFA pending' }));
    return { ok: true, user: u };
  }, [commit]);

  const verifyMfa = useCallback((userId, code) => {
    const d = dbRef.current;
    const u = d.users.find((x) => x.id === userId);
    if (!u || !u.active) return { ok: false, error: 'DEACTIVATED' };
    const base = { actorId: u.id, actorName: u.name, role: u.role };
    if (!verifyTotp(u.totpSecret, code)) { commit(withAudit(d, { ...base, action: 'MFA_FAILED', status: 'FAILED', detail: 'Invalid TOTP code' })); return { ok: false, error: 'BAD_CODE' }; }
    commit(withAudit(d, { ...base, action: 'MFA_VERIFIED', detail: 'TOTP challenge passed' }));
    setSession({ userId: u.id, at: now() });
    return { ok: true };
  }, [commit]);

  const logout = useCallback(() => setSession(null), []);

  const signup = useCallback((details) => {
    const d = dbRef.current;
    if (d.users.some((x) => x.email.toLowerCase() === details.email.toLowerCase())) return { ok: false, error: 'EXISTS' };
    const nu = { id: uid('u'), empId: details.barId, ...details, active: false, status: 'pending', createdAt: now() };
    const reqId = uid('r');
    let next = { ...d, users: [...d.users, nu] };
    next = { ...next, requests: [{ id: reqId, type: 'ACTIVATION', status: 'PENDING', requesterId: nu.id, createdAt: now(), summary: `New ${nu.role} enrolment with MFA bound`, payload: { userId: nu.id } }, ...next.requests] };
    commit(withAudit(next, { actorId: nu.id, actorName: nu.name, role: nu.role, action: 'USER_ONBOARDED', status: 'PENDING', detail: `${nu.dept || 'Chambers'} · TOTP bound — awaiting activation` }));
    return { ok: true, requestId: reqId, userId: nu.id };
  }, [commit]);

  const impersonate = useCallback((userId) => {
    const u = dbRef.current.users.find((x) => x.id === userId);
    if (!u) return;
    if (!u.active) { setSession(null); setFlash({ type: 'DEACTIVATED', email: u.email }); return; }
    setSession({ userId, at: now(), dev: true });
  }, []);

  /* ---------------- Cases ---------------- */

  const visibleCases = useMemo(() => {
    const live = db.cases.filter((c) => c.status !== 'DELETED');
    if (!user) return [];
    if (can(role, 'case.viewAll')) return live;
    return live.filter((c) => c.team.seniorIds.includes(user.id) || c.team.associateIds.includes(user.id));
  }, [db.cases, user, role]);

  const createCase = useCallback((data, team, { requestedAssociateIds = [], docs = [] } = {}) => {
    if (!can(role, 'case.create')) return { ok: false };
    const d = dbRef.current;
    const seq = d.caseSeq + 1;
    const caseNo = `VCA/OTS/2026/${String(seq).padStart(4, '0')}`;
    const t = { seniorIds: [...(team?.seniorIds || [])], associateIds: [...(team?.associateIds || [])] };
    if (role === ROLES.SENIOR && !t.seniorIds.includes(user.id)) t.seniorIds.push(user.id);
    const nc = { id: uid('c'), caseNo, ...structuredClone(data), docs, team: t, status: 'ACTIVE', createdAt: now(), updatedAt: now() };
    if (!nc.legal?.caseRef) nc.legal = { ...nc.legal, caseRef: `VCA/REF/2026/${String(seq).padStart(4, '0')}` };
    const meta = { clientName: nc.client.name, caseNo };
    let next = withAudit({ ...d, caseSeq: seq, cases: [nc, ...d.cases] }, { ...actor(), action: 'CASE_CREATED', ...meta, detail: `${nc.lender.bank} · ${nc.loan.type}${docs.length ? ` · ${docs.length} doc(s)` : ''}` });
    // Senior Associates cannot assign Associates directly — each pick becomes an MP approval request.
    const pending = role === ROLES.SENIOR ? requestedAssociateIds.filter((id) => !t.associateIds.includes(id)) : [];
    for (const aid of pending) {
      const a = d.users.find((x) => x.id === aid);
      const req = { id: uid('r'), type: 'ASSIGN', status: 'PENDING', requesterId: user.id, caseId: nc.id, createdAt: now(), summary: 'Associate requested at onboarding', payload: { associateId: aid } };
      next = withAudit({ ...next, requests: [req, ...next.requests] }, { ...actor(), action: 'ASSIGN_REQUEST', status: 'PENDING', ...meta, detail: `Requested ${a?.name}` });
    }
    commit(next);
    return { ok: true, id: nc.id, caseNo, pendingAssign: pending.length };
  }, [commit, role, user]);

  const updateCase = useCallback((caseId, edited, { finalize = false, summary = '' } = {}) => {
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    if (!c) return { ok: false };
    const changes = diffCase(c, edited);
    if (!changes.length && !finalize) return { ok: false, error: 'NO_CHANGES' };
    const meta = { clientName: c.client.name, caseNo: c.caseNo };

    if (can(role, 'case.editViaApproval')) {
      const req = { id: uid('r'), type: 'EDIT', status: 'PENDING', requesterId: user.id, caseId, createdAt: now(), summary: summary || 'Field updates', changes, finalize };
      const cases = d.cases.map((x) => (x.id === caseId ? { ...x, status: 'PENDING_APPROVAL' } : x));
      commit(withAudit({ ...d, cases, requests: [req, ...d.requests] }, { ...actor(), action: 'EDIT_SUBMITTED', status: 'PENDING', ...meta, detail: `${changes.length} field(s) changed — routed for approval` }));
      return { ok: true, pending: true };
    }
    if (!can(role, 'case.editDirect')) return { ok: false };
    const updated = { ...applyChanges(c, changes), status: finalize ? 'FINALIZED' : c.status === 'FINALIZED' ? 'FINALIZED' : 'ACTIVE', updatedAt: now() };
    let next = { ...d, cases: d.cases.map((x) => (x.id === caseId ? updated : x)) };
    if (changes.length) next = withAudit(next, { ...actor(), action: 'CASE_EDITED', ...meta, detail: `${changes.length} field(s): ${changes.map((x) => x.label).slice(0, 3).join(', ')}` });
    if (finalize) next = withAudit(next, { ...actor(), action: 'CASE_FINALIZED', ...meta, detail: 'Settlement terms finalized' });
    commit(next);
    return { ok: true };
  }, [commit, role, user]);

  const requestAssociate = useCallback((caseId, associateId, note) => {
    if (!can(role, 'case.requestAssociate')) return { ok: false };
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    const a = d.users.find((x) => x.id === associateId);
    const req = { id: uid('r'), type: 'ASSIGN', status: 'PENDING', requesterId: user.id, caseId, createdAt: now(), summary: note || 'Associate support requested', payload: { associateId } };
    commit(withAudit({ ...d, requests: [req, ...d.requests] }, { ...actor(), action: 'ASSIGN_REQUEST', status: 'PENDING', clientName: c.client.name, caseNo: c.caseNo, detail: `Requested ${a?.name}` }));
    return { ok: true };
  }, [commit, role, user]);

  const setTeamMember = useCallback((caseId, userId, kind, add) => {
    if (!can(role, 'case.manageTeam')) return;
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    const key = kind === 'senior' ? 'seniorIds' : 'associateIds';
    const list = add ? [...new Set([...c.team[key], userId])] : c.team[key].filter((x) => x !== userId);
    const cases = d.cases.map((x) => (x.id === caseId ? { ...x, team: { ...x.team, [key]: list }, updatedAt: now() } : x));
    const who = d.users.find((x) => x.id === userId)?.name;
    commit(withAudit({ ...d, cases }, { ...actor(), action: 'TEAM_CHANGED', clientName: c.client.name, caseNo: c.caseNo, detail: `${add ? 'Assigned' : 'Removed'} ${who}` }));
  }, [commit, role, user]);

  const requestDelete = useCallback((caseId, reason) => {
    if (!can(role, 'case.requestDelete')) return { ok: false };
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    if (d.requests.some((r) => r.type === 'DELETE' && r.caseId === caseId && r.status === 'PENDING')) return { ok: false, error: 'DUPLICATE' };
    const req = { id: uid('r'), type: 'DELETE', status: 'PENDING', requesterId: user.id, caseId, createdAt: now(), summary: reason || 'Record deletion requested' };
    commit(withAudit({ ...d, requests: [req, ...d.requests] }, { ...actor(), action: 'DELETE_REQUEST', status: 'PENDING', clientName: c.client.name, caseNo: c.caseNo, detail: 'Awaiting Managing Partner approval' }));
    return { ok: true };
  }, [commit, role, user]);

  /* ---------------- Approvals ---------------- */

  const decide = useCallback((requestId, approve, comment = '') => {
    const d = dbRef.current;
    const r = d.requests.find((x) => x.id === requestId);
    if (!r || r.status !== 'PENDING' || !canDecide(role, r)) return { ok: false };
    let next = { ...d, requests: d.requests.map((x) => (x.id === requestId ? { ...x, status: approve ? 'APPROVED' : 'REJECTED', decidedBy: user.id, decidedAt: now(), comment } : x)) };
    const c = r.caseId ? d.cases.find((x) => x.id === r.caseId) : null;
    const meta = c ? { clientName: c.client.name, caseNo: c.caseNo } : {};

    if (r.type === 'EDIT' && c) {
      const upd = approve
        ? { ...applyChanges(c, r.changes), status: r.finalize ? 'FINALIZED' : 'ACTIVE', updatedAt: now() }
        : { ...c, status: 'ACTIVE' };
      next.cases = next.cases.map((x) => (x.id === c.id ? upd : x));
    }
    if (r.type === 'ASSIGN' && c && approve) {
      next.cases = next.cases.map((x) => (x.id === c.id ? { ...x, team: { ...x.team, associateIds: [...new Set([...x.team.associateIds, r.payload.associateId])] } } : x));
    }
    if (r.type === 'DELETE' && c && approve) {
      next.cases = next.cases.map((x) => (x.id === c.id ? { ...x, status: 'DELETED', deletedAt: now() } : x));
    }
    if (r.type === 'ACTIVATION' && approve) {
      next.users = next.users.map((x) => (x.id === r.payload.userId ? { ...x, active: true, status: 'active' } : x));
    }
    if (r.type === 'ACTIVATION' && !approve) {
      next.users = next.users.map((x) => (x.id === r.payload.userId ? { ...x, status: 'rejected' } : x));
    }

    next = withAudit(next, { ...actor(), action: 'APPROVAL_DECISION', status: approve ? 'APPROVED' : 'REJECTED', ...meta, detail: `${r.type} request ${approve ? 'approved' : 'rejected'}${comment ? ' — “' + comment + '”' : ''}` });
    if (r.type === 'DELETE' && approve) next = withAudit(next, { ...actor(), action: 'RECORD_DELETED', ...meta, detail: 'Record purged after MP approval' });
    next.notifications = [{ id: uid('n'), userId: r.requesterId, ts: now(), read: false, priority: 'NORMAL', title: `Request ${approve ? 'approved' : 'rejected'}`, body: `${r.type} · ${c?.caseNo || ''} by ${user.name}` }, ...next.notifications];
    commit(next);
    return { ok: true };
  }, [commit, role, user]);

  /* ---------------- Users ---------------- */

  const setUserActive = useCallback((userId, active) => {
    if (!can(role, 'users.deactivate') || userId === user?.id) return;
    const d = dbRef.current;
    const t = d.users.find((x) => x.id === userId);
    const users = d.users.map((x) => (x.id === userId ? { ...x, active, status: active ? 'active' : x.status } : x));
    commit(withAudit({ ...d, users }, { ...actor(), action: 'USER_DEACTIVATED', status: active ? 'REACTIVATED' : 'DEACTIVATED', detail: `${t.name} ${active ? 'reactivated' : 'access revoked'}` }));
  }, [commit, role, user]);

  const setUserRole = useCallback((userId, newRole) => {
    if (!can(role, 'users.manage') || userId === user?.id) return;
    const d = dbRef.current;
    const t = d.users.find((x) => x.id === userId);
    const users = d.users.map((x) => (x.id === userId ? { ...x, role: newRole } : x));
    commit(withAudit({ ...d, users }, { ...actor(), action: 'ROLE_CHANGED', detail: `${t.name}: ${t.role} → ${newRole}` }));
  }, [commit, role, user]);

  /* ---------------- Documents & notifications ---------------- */

  const logDownload = useCallback((caseId, fileName) => {
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    const next = withAudit(d, { ...actor(), action: 'DOCUMENT_DOWNLOAD', fileName, status: 'ALERTED', clientName: c?.client.name || '', caseNo: c?.caseNo || '', detail: `${fileName} downloaded` });
    // The explicit toast below replaces the auto-toast for any notification addressed to the current user.
    for (const n of next.notifications) if (n.userId === user?.id) seenRef.current.add(n.id);
    commit(next);
    toast({ kind: 'security', priority: 'HIGH', title: 'SECURITY ALERT', body: `Document ${fileName} downloaded by ${user?.name} (${role}). Managing Partner notified.` });
  }, [commit, role, user, toast]);

  const prefs = (user && db.prefs[user.id]) || defaultPrefs();
  const setPref = useCallback((key, value) => {
    const d = dbRef.current;
    const cur = d.prefs[user.id] || defaultPrefs();
    commit({ ...d, prefs: { ...d.prefs, [user.id]: { ...cur, [key]: value } } });
  }, [commit, user]);
  const setAllPrefs = useCallback((value) => {
    const d = dbRef.current;
    const all = Object.fromEntries(EVENT_TYPES.map((e) => [e.key, e.locked ? true : value]));
    commit({ ...d, prefs: { ...d.prefs, [user.id]: all } });
  }, [commit, user]);

  const myNotifications = useMemo(() => (user ? db.notifications.filter((n) => n.userId === user.id) : []), [db.notifications, user]);
  const markAllRead = useCallback(() => {
    const d = dbRef.current;
    commit({ ...d, notifications: d.notifications.map((n) => (n.userId === user.id ? { ...n, read: true } : n)) });
  }, [commit, user]);

  const pendingForMe = useMemo(() => (user ? db.requests.filter((r) => r.status === 'PENDING' && canDecide(role, r)) : []), [db.requests, user, role]);

  const resetDemo = useCallback(() => {
    localStorage.removeItem(DB_KEY);
    const f = freshDb();
    seenRef.current = new Set(f.notifications.map((n) => n.id));
    commit(f);
    setSession(null);
  }, [commit]);

  const value = {
    db, user, role, can: (a) => can(role, a), userById,
    login, verifyMfa, logout, signup, impersonate, flash, setFlash,
    visibleCases, createCase, updateCase, requestAssociate, setTeamMember, requestDelete,
    decide, pendingForMe, setUserActive, setUserRole,
    logDownload, prefs, setPref, setAllPrefs, myNotifications, markAllRead,
    toasts, toast, dismissToast, resetDemo,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
