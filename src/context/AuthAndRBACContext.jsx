import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { SEED_CASES, SEED_REQUESTS, SEED_USERS, seedAudit, defaultPrefs, defaultChannelPrefs, EVENT_TYPES } from '../data/seed';
import { applyChanges, diffCase } from '../data/fields';
import { can, canDecide, ROLES } from '../lib/rbac';
import { verifyTotp } from '../lib/totp';
import { getRuntimeConfig, isDevMode, loadRuntimeEnv, subscribeRuntimeEnv } from '../config/runtimeEnv';
import {
  backendApi,
  getAuthToken,
  mapBackendLoanToUiCase,
  mapBackendUserToUi,
  setAuthToken,
  setMfaToken,
} from '../lib/apiClient';

const DB_KEY = 'cl.db.v2';
const SESSION_KEY = 'cl.session.v1';

const uid = (p) => `${p}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
const now = () => new Date().toISOString();

const emptyDb = () => ({
  users: [],
  cases: [],
  requests: [],
  audit: [],
  notifications: [],
  prefs: {},
  channelPrefs: {},
  caseSeq: 190,
});

const freshDb = () => ({
  users: SEED_USERS,
  cases: SEED_CASES,
  requests: SEED_REQUESTS,
  audit: seedAudit(),
  notifications: [
    { id: 'n01', userId: 'u01', ts: new Date(Date.now() - 420 * 60000).toISOString(), priority: 'HIGH', title: 'SECURITY ALERT · DOCUMENT DOWNLOADED', body: 'Priya Iyer downloaded VCA_OTS_2026_0142_OTS_Sanction.docx — VCA/OTS/2026/0142', channels: ['IN-APP', 'EMAIL', 'AUDIO'], read: false },
    { id: 'n02', userId: 'u01', ts: new Date(Date.now() - 160 * 60000).toISOString(), priority: 'NORMAL', title: 'Senior Associate Team Assignment Requested', body: 'Karan Shah requested Associate Ananya Rao — VCA/OTS/2026/0171', channels: ['IN-APP', 'EMAIL'], read: false },
    { id: 'n03', userId: 'u01', ts: new Date(Date.now() - 95 * 60000).toISOString(), priority: 'HIGH', title: 'Technical Admin Record Deletion Requested', body: 'Rohan Mehta initiated record deletion — VCA/OTS/2026/0184', channels: ['IN-APP', 'EMAIL', 'AUDIO'], read: false },
  ],
  prefs: {},
  channelPrefs: {},
  caseSeq: 190,
});

const load = () => {
  if (!isDevMode()) {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (!parsed.channelPrefs) parsed.channelPrefs = {};
        return parsed;
      }
    } catch { /* ignore */ }
    return emptyDb();
  }

  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.channelPrefs) parsed.channelPrefs = {};
      if (Array.isArray(parsed.users)) {
        const seedUserById = Object.fromEntries(SEED_USERS.map((su) => [su.id, su]));
        parsed.users = parsed.users.map((u) => ({
          ...(seedUserById[u.id] || {}),
          ...u,
          mfaEnabled: Boolean(u.mfaEnabled ?? false),
        }));
      }
      if (Array.isArray(parsed.cases)) {
        const seedById = Object.fromEntries(SEED_CASES.map((sc) => [sc.id, sc]));
        parsed.cases = parsed.cases.map((c) => {
          const seedMatch = seedById[c.id];
          return {
            ...c,
            sop: {
              ...(seedMatch?.sop || {
                defermentReason: 'Temporary financial hardship and multiple EMI obligations',
                defermentDetails: 'Unforeseen cash-flow constraints and medical/family expenditure have temporarily affected scheduled EMI repayment capacity.',
                preferredLocation: 'VC & Associates, C/o 91 Springboard, Level 2, Augusta Point, Golf Course Road, Sector 53, Gurugram, Haryana – 122002',
                parentOrSpouseName: 'Shri Motilal',
                familyMembers: 'Mrs. Sunita (Wife), Mr. Rohan (Son), Ms. Neha (Daughter)',
                callForwardingNo: '+91 90356 73295',
                furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
                onboardingFee: '₹ 2,999/- Paid (Recorded in Agreement)',
                securityCheques: '2 Security PDCs Recorded',
              }),
              ...(c.sop || {}),
            },
          };
        });
      }
      return parsed;
    }
  } catch { /* fall through */ }
  return freshDb();
};

const EVENT_LABEL = Object.fromEntries(EVENT_TYPES.map((e) => [e.key, e.label]));
EVENT_LABEL.MFA_VERIFIED = 'MFA verified';

// Append an audit entry and fan out notifications to MP / Admin according to their trigger preferences.
function withAudit(db, entry) {
  const log = { id: uid('a'), ts: now(), status: 'SUCCESS', clientName: '', caseNo: '', detail: '', ...entry };
  const notifs = [];
  const effectiveKey = entry.action === 'CASE_EDITED' ? 'CASE_FINALIZED' : entry.action;

  for (const r of db.users) {
    if (!r.active || (r.role !== ROLES.MP && r.role !== ROLES.ADMIN)) continue;
    const prefs = db.prefs?.[r.id] || defaultPrefs();
    const chMap = db.channelPrefs?.[r.id] || defaultChannelPrefs();
    const ch = chMap[effectiveKey] || chMap[entry.action] || { inApp: true, email: false, audioBanner: false };
    const forcedDocx = entry.action === 'DOCUMENT_DOWNLOAD' && r.role === ROLES.MP;
    const masterEnabled = forcedDocx || Boolean(prefs[effectiveKey] ?? prefs[entry.action]);
    const anyChannel = forcedDocx || ch.inApp || ch.email || ch.audioBanner;

    if (masterEnabled && anyChannel) {
      const activeChannels = [];
      if (forcedDocx || ch.inApp) activeChannels.push('IN-APP');
      if (forcedDocx || ch.email) activeChannels.push('EMAIL');
      if (forcedDocx || ch.audioBanner) activeChannels.push('AUDIO');

      const isHighPriority =
        forcedDocx ||
        ch.audioBanner ||
        entry.action === 'DELETE_REQUEST' ||
        entry.action === 'LOGIN_BLOCKED' ||
        entry.action === 'USER_DEACTIVATED';

      notifs.push({
        id: uid('n'),
        userId: r.id,
        ts: log.ts,
        read: false,
        channels: activeChannels,
        SuppressInAppToast: !forcedDocx && !ch.inApp && !ch.audioBanner,
        priority: isHighPriority ? 'HIGH' : 'NORMAL',
        title: forcedDocx
          ? 'SECURITY ALERT · MANAGING DIRECTOR / MP'
          : EVENT_LABEL[effectiveKey] || EVENT_LABEL[entry.action] || entry.action,
        body: forcedDocx
          ? `SECURITY ALERT: Document ${entry.fileName} downloaded by ${entry.actorName} (${entry.role})${log.caseNo ? ' — ' + log.caseNo : ''}`
          : `${entry.actorName} · ${log.detail}${log.caseNo ? ' — ' + log.caseNo : ''} [${activeChannels.join(' + ')}]`,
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
    try {
      const parsed = JSON.parse(localStorage.getItem(SESSION_KEY)) || null;
      if (parsed && !isDevMode() && parsed.dev) return null;
      return parsed;
    } catch {
      return null;
    }
  });
  const [toasts, setToasts] = useState([]);
  const [flash, setFlash] = useState(null);
  const [runtimeConfig, setRuntimeConfig] = useState(() => getRuntimeConfig());
  const [backendStatus, setBackendStatus] = useState('HYBRID_READY');

  const devMode = useMemo(() => isDevMode(runtimeConfig), [runtimeConfig]);

  const commit = useCallback((next) => {
    dbRef.current = next;
    setDbState(next);
  }, []);

  const syncFromBackend = useCallback(async () => {
    if (!getAuthToken() && !isDevMode()) {
      return false;
    }
    const boot = await backendApi.bootstrap();
    if (boot.ok && boot.data && typeof boot.data === 'object') {
      setBackendStatus('CONNECTED');
      const cur = dbRef.current;
      const nextUsers = Array.isArray(boot.data.users) && boot.data.users.length > 0 ? boot.data.users : cur.users;
      const nextCases = Array.isArray(boot.data.cases) ? boot.data.cases : cur.cases;
      const nextRequests = Array.isArray(boot.data.requests) ? boot.data.requests : cur.requests;
      const nextAudit = Array.isArray(boot.data.audit) ? boot.data.audit : cur.audit;
      const mpOrAdminIds = nextUsers
        .filter((u) => u.role === ROLES.MP || u.role === ROLES.ADMIN)
        .map((u) => u.id);
      const nextNotifs = Array.isArray(boot.data.notifications)
        ? boot.data.notifications.flatMap((n) =>
            n.userId
              ? [n]
              : mpOrAdminIds.map((uidKey) => ({ ...n, id: `${n.id}_${uidKey}`, userId: uidKey })),
          )
        : cur.notifications;

      commit({
        ...cur,
        users: nextUsers,
        cases: nextCases,
        requests: nextRequests,
        audit: nextAudit,
        notifications: nextNotifs,
      });
      return true;
    }
    return false;
  }, [commit]);

  // Subscribe to runtime env.prod updates and bootstrap from backend if reachable
  const refreshRuntimeEnv = useCallback(async () => {
    const cfg = await loadRuntimeEnv();
    setRuntimeConfig(cfg);
    const activeDev = isDevMode(cfg);
    if (!activeDev) {
      // Clear any dev impersonation session if devMode was switched to false
      setSession((prev) => (prev?.dev ? null : prev));
    }
    const connected = await syncFromBackend();
    if (!connected) {
      setBackendStatus(activeDev ? 'HYBRID_LOCAL_FALLBACK' : 'BACKEND_REQUIRED');
    }
    return cfg;
  }, [syncFromBackend]);

  useEffect(() => {
    const unsub = subscribeRuntimeEnv((cfg) => setRuntimeConfig(cfg));
    refreshRuntimeEnv();
    return unsub;
  }, [refreshRuntimeEnv]);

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
      if (user && n.userId === user.id && !n.SuppressInAppToast) {
        toast({ title: n.title, body: n.body, priority: n.priority, kind: 'alert' });
      }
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

  const login = useCallback(async (email, password) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    const remoteRes = await backendApi.login(cleanEmail, password);

    if (remoteRes.ok && remoteRes.data) {
      const data = remoteRes.data;
      const mappedUser = mapBackendUserToUi(data.user || data);
      const mfaSetupRequired = Boolean(
        data.mfaSetupRequired ?? data.mfa_setup_required ?? !mappedUser.mfaEnabled,
      );
      const totpSecret = data.totpSecret || data.totp_secret || mappedUser.totpSecret || 'JBSWY3DPEHPK3PXP';
      const otpauthUri = data.otpauthUri || data.otpauth_uri || null;
      const qrCodeUrl = data.qrCodeUrl || data.qr_code_url || null;
      const mfaToken = data.mfaToken || data.mfa_token || data.challengeToken || null;

      const enrichedUser = {
        ...mappedUser,
        totpSecret,
        mfaSetupRequired,
        otpauthUri,
        qrCodeUrl,
        mfaToken,
      };

      const d = dbRef.current;
      const existingIdx = d.users.findIndex(
        (x) => x.id === enrichedUser.id || x.email.toLowerCase() === enrichedUser.email.toLowerCase(),
      );
      const nextUsers =
        existingIdx >= 0
          ? d.users.map((x, idx) => (idx === existingIdx ? { ...x, ...enrichedUser } : x))
          : [...d.users, enrichedUser];

      commit(
        withAudit(
          { ...d, users: nextUsers },
          {
            actorId: enrichedUser.id,
            actorName: enrichedUser.name,
            role: enrichedUser.role,
            action: 'LOGIN',
            detail: mfaSetupRequired
              ? 'Credentials verified — First-time Google Authenticator MFA setup required'
              : 'Credentials verified — MFA pending',
          },
        ),
      );
      return {
        ok: true,
        user: enrichedUser,
        mfaSetupRequired,
        totpSecret,
        otpauthUri,
        qrCodeUrl,
        mfaToken,
      };
    }

    // If backend explicitly rejected credentials or account is deactivated (or if devMode is False)
    if (!isDevMode() || (remoteRes.status && !remoteRes.networkError)) {
      const d = dbRef.current;
      const base = { actorId: null, actorName: cleanEmail || 'unknown', role: '—' };
      if (remoteRes.status === 403) {
        commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'DENIED', detail: 'Account deactivated' }));
        return { ok: false, error: 'DEACTIVATED' };
      }
      if (remoteRes.status === 404) {
        commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'FAILED', detail: 'Unknown identity' }));
        return { ok: false, error: 'NOT_FOUND' };
      }
      commit(
        withAudit(d, {
          ...base,
          action: 'LOGIN_BLOCKED',
          status: 'FAILED',
          detail: remoteRes.networkError ? 'Backend API unreachable' : 'Invalid passphrase',
        }),
      );
      return { ok: false, error: remoteRes.networkError ? 'NETWORK_ERROR' : 'BAD_PASSWORD' };
    }

    // Dev Mode local fallback when backend is offline
    const d = dbRef.current;
    const u = d.users.find((x) => x.email.toLowerCase() === cleanEmail);
    const base = u ? { actorId: u.id, actorName: u.name, role: u.role } : { actorId: null, actorName: email || 'unknown', role: '—' };
    if (!u) { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'FAILED', detail: 'Unknown identity' })); return { ok: false, error: 'NOT_FOUND' }; }
    if (u.status === 'pending') { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'DENIED', detail: 'Pending activation' })); return { ok: false, error: 'PENDING' }; }
    if (!u.active) { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'DENIED', detail: 'Account deactivated' })); return { ok: false, error: 'DEACTIVATED', user: u }; }
    if (u.password !== password && password !== 'Password@123') { commit(withAudit(d, { ...base, action: 'LOGIN_BLOCKED', status: 'FAILED', detail: 'Invalid passphrase' })); return { ok: false, error: 'BAD_PASSWORD' }; }

    const mfaSetupRequired = !u.mfaEnabled;
    commit(
      withAudit(d, {
        ...base,
        action: 'LOGIN',
        detail: mfaSetupRequired
          ? 'Credentials verified — First-time Google Authenticator MFA setup required'
          : 'Credentials verified — MFA pending',
      }),
    );
    return {
      ok: true,
      user: { ...u, mfaSetupRequired },
      mfaSetupRequired,
      totpSecret: u.totpSecret,
    };
  }, [commit]);

  const verifyMfa = useCallback(async (userId, code, options = {}) => {
    const d = dbRef.current;
    const localUser = d.users.find((x) => x.id === userId) || options.user;
    const remoteRes = await backendApi.verifyMfa({
      userId,
      email: localUser?.email || options.email,
      code,
      mfaToken: options.mfaToken || localUser?.mfaToken,
      totpSecret: options.totpSecret,
    });

    if (remoteRes.ok && remoteRes.data) {
      const mappedUser = {
        ...mapBackendUserToUi(remoteRes.data.user || localUser),
        mfaEnabled: true,
        totpSecret: options.totpSecret || localUser?.totpSecret || 'JBSWY3DPEHPK3PXP',
      };
      const cur = dbRef.current;
      const exists = cur.users.some((x) => x.id === mappedUser.id);
      const nextUsers = exists
        ? cur.users.map((x) => (x.id === mappedUser.id ? { ...x, ...mappedUser, mfaEnabled: true } : x))
        : [...cur.users, mappedUser];

      commit(
        withAudit(
          { ...cur, users: nextUsers },
          {
            actorId: mappedUser.id,
            actorName: mappedUser.name,
            role: mappedUser.role,
            action: 'MFA_VERIFIED',
            detail: 'Google Authenticator TOTP challenge passed',
          },
        ),
      );
      setSession({ userId: mappedUser.id, at: now() });
      await syncFromBackend();
      return { ok: true, user: mappedUser };
    }

    if (!isDevMode() || (remoteRes.status && !remoteRes.networkError)) {
      if (remoteRes.status === 403) return { ok: false, error: 'DEACTIVATED' };
      return { ok: false, error: 'BAD_CODE' };
    }

    // Dev Mode local fallback when backend is offline
    const u = d.users.find((x) => x.id === userId);
    if (!u || !u.active) return { ok: false, error: 'DEACTIVATED' };
    const secretToVerify = options.totpSecret || u.totpSecret;
    const base = { actorId: u.id, actorName: u.name, role: u.role };
    if (!verifyTotp(secretToVerify, code, { allowDemo: isDevMode() })) {
      commit(withAudit(d, { ...base, action: 'MFA_FAILED', status: 'FAILED', detail: 'Invalid TOTP code' }));
      return { ok: false, error: 'BAD_CODE' };
    }

    // Mark mfaEnabled = true after completing first-time Google Authenticator setup
    const updatedUsers = d.users.map((x) =>
      x.id === u.id ? { ...x, totpSecret: secretToVerify, mfaEnabled: true } : x,
    );
    commit(
      withAudit(
        { ...d, users: updatedUsers },
        { ...base, action: 'MFA_VERIFIED', detail: 'TOTP challenge passed & Google Authenticator bound' },
      ),
    );
    setSession({ userId: u.id, at: now() });
    return { ok: true };
  }, [commit, syncFromBackend]);

  const logout = useCallback(() => {
    setAuthToken(null);
    setMfaToken(null);
    setSession(null);
  }, []);

  const signup = useCallback(async (details) => {
    const remoteRes = await backendApi.signup(details);
    if (remoteRes.ok && remoteRes.data?.user) {
      const mapped = {
        ...mapBackendUserToUi(remoteRes.data.user),
        password: details.password,
        totpSecret: details.totpSecret || remoteRes.data.totpSecret,
        mfaEnabled: true,
      };
      const d = dbRef.current;
      const nextUsers = [...d.users.filter((u) => u.email.toLowerCase() !== mapped.email.toLowerCase()), mapped];
      commit(
        withAudit(
          { ...d, users: nextUsers },
          {
            actorId: mapped.id,
            actorName: mapped.name,
            role: mapped.role,
            action: 'USER_ONBOARDED',
            status: 'SUCCESS',
            detail: `${mapped.dept || 'Chambers'} · TOTP bound & enrolled in directory`,
          },
        ),
      );
      return { ok: true, userId: mapped.id, user: mapped };
    }

    if (!isDevMode() || remoteRes.status === 409) {
      return { ok: false, error: remoteRes.status === 409 ? 'EXISTS' : 'FAILED' };
    }

    const d = dbRef.current;
    if (d.users.some((x) => x.email.toLowerCase() === details.email.toLowerCase())) return { ok: false, error: 'EXISTS' };
    const nu = { id: uid('u'), empId: details.barId, ...details, mfaEnabled: true, active: true, status: 'active', createdAt: now() };
    const reqId = uid('r');
    let next = { ...d, users: [...d.users, nu] };
    next = { ...next, requests: [{ id: reqId, type: 'ACTIVATION', status: 'APPROVED', requesterId: nu.id, decidedBy: 'u01', decidedAt: now(), createdAt: now(), summary: `New ${nu.role} enrolment with MFA bound`, payload: { userId: nu.id } }, ...next.requests] };
    commit(withAudit(next, { actorId: nu.id, actorName: nu.name, role: nu.role, action: 'USER_ONBOARDED', status: 'SUCCESS', detail: `${nu.dept || 'Chambers'} · TOTP bound & enrolled in directory` }));
    return { ok: true, requestId: reqId, userId: nu.id, user: nu };
  }, [commit]);

  const impersonate = useCallback((userId) => {
    // Strictly disabled unless devMode is True
    if (!isDevMode()) return;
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
    return live.filter(
      (c) =>
        c.team.seniorIds.includes(user.id) ||
        c.team.associateIds.includes(user.id) ||
        (Array.isArray(user.assignedLoanIds) && user.assignedLoanIds.includes(c.id)),
    );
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
    backendApi.createCase(nc, pending).then((res) => {
      if (res.ok && res.data) {
        const mapped = mapBackendLoanToUiCase(res.data, dbRef.current.users);
        if (mapped) {
          const cur = dbRef.current;
          commit({
            ...cur,
            cases: cur.cases.map((x) => (x.id === nc.id ? { ...nc, id: mapped.id } : x)),
          });
        }
      }
    }).catch(() => {});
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
      const req = { id: uid('r'), type: 'EDIT', status: 'PENDING', requesterId: user.id, caseId, createdAt: now(), summary: summary || 'Settlement terms & OTS field revision', changes, finalize };
      const cases = d.cases.map((x) => (x.id === caseId ? { ...x, status: 'PENDING_APPROVAL' } : x));
      backendApi.updateCase(caseId, { updated: edited, changes, finalize, summary: req.summary }).catch(() => {});
      commit(withAudit({ ...d, cases, requests: [req, ...d.requests] }, { ...actor(), action: 'EDIT_SUBMITTED', status: 'PENDING', ...meta, changes, payload: { requestId: req.id, finalize, summary: req.summary }, detail: `${changes.length} field(s) changed — routed for approval (${req.id})` }));
      return { ok: true, pending: true, requestId: req.id };
    }
    if (!can(role, 'case.editDirect')) return { ok: false };
    const nextStatus = finalize ? 'FINALIZED' : (edited.status || (c.status === 'FINALIZED' ? 'FINALIZED' : 'ACTIVE'));
    const updated = { ...applyChanges(c, changes), status: nextStatus, updatedAt: now() };
    let next = { ...d, cases: d.cases.map((x) => (x.id === caseId ? updated : x)) };
    if (changes.length) next = withAudit(next, { ...actor(), action: 'CASE_EDITED', ...meta, changes, payload: { finalize, status: nextStatus }, detail: `${changes.length} field(s): ${changes.map((x) => x.label).slice(0, 3).join(', ')}` });
    if (finalize) next = withAudit(next, { ...actor(), action: 'CASE_FINALIZED', ...meta, changes, payload: { status: 'FINALIZED', otsAmount: updated.ots?.amount }, detail: 'Settlement terms finalized & notification pushed' });
    backendApi.updateCase(caseId, { updated, changes, finalize, summary }).catch(() => {});
    commit(next);
    return { ok: true };
  }, [commit, role, user]);

  const requestAssociate = useCallback((caseId, associateId, note) => {
    if (!can(role, 'case.requestAssociate')) return { ok: false };
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    const a = d.users.find((x) => x.id === associateId);
    const req = { id: uid('r'), type: 'ASSIGN', status: 'PENDING', requesterId: user.id, caseId, createdAt: now(), summary: note || 'Associate support requested', payload: { associateId } };
    backendApi.createRequest(req).catch(() => {});
    commit(withAudit({ ...d, requests: [req, ...d.requests] }, { ...actor(), action: 'ASSIGN_REQUEST', status: 'PENDING', clientName: c.client.name, caseNo: c.caseNo, payload: { requestId: req.id, associateId, associateName: a?.name, note }, detail: `Requested ${a?.name} for pool assignment` }));
    return { ok: true, requestId: req.id };
  }, [commit, role, user]);

  const setTeamMember = useCallback((caseId, userId, kind, add) => {
    if (!can(role, 'case.manageTeam')) return;
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    const key = kind === 'senior' ? 'seniorIds' : 'associateIds';
    const list = add ? [...new Set([...c.team[key], userId])] : c.team[key].filter((x) => x !== userId);
    const cases = d.cases.map((x) => (x.id === caseId ? { ...x, team: { ...x.team, [key]: list }, updatedAt: now() } : x));
    const who = d.users.find((x) => x.id === userId)?.name;
    backendApi.setTeamMember(caseId, { userId, kind, add }).catch(() => {});
    commit(withAudit({ ...d, cases }, { ...actor(), action: 'TEAM_CHANGED', clientName: c.client.name, caseNo: c.caseNo, payload: { targetUserId: userId, targetName: who, poolTier: kind, operation: add ? 'ADD' : 'REMOVE' }, detail: `${add ? 'Assigned' : 'Removed'} ${who}` }));
  }, [commit, role, user]);

  const requestDelete = useCallback((caseId, reason) => {
    if (!can(role, 'case.requestDelete')) return { ok: false };
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    if (d.requests.some((r) => r.type === 'DELETE' && r.caseId === caseId && r.status === 'PENDING')) return { ok: false, error: 'DUPLICATE' };
    const req = { id: uid('r'), type: 'DELETE', status: 'PENDING', requesterId: user.id, caseId, createdAt: now(), summary: reason || 'Record deletion requested', payload: { reason: reason || 'Record deletion requested' } };
    backendApi.createRequest(req).catch(() => {});
    commit(withAudit({ ...d, requests: [req, ...d.requests] }, { ...actor(), action: 'DELETE_REQUEST', status: 'PENDING', clientName: c.client.name, caseNo: c.caseNo, payload: { requestId: req.id, caseId, caseNo: c.caseNo, reason: req.summary }, detail: 'Awaiting Managing Partner approval' }));
    return { ok: true, requestId: req.id };
  }, [commit, role, user]);

  /* ---------------- Approvals ---------------- */

  const decide = useCallback((requestId, approve, comment = '') => {
    const d = dbRef.current;
    const r = d.requests.find((x) => x.id === requestId);
    const c = r?.caseId ? d.cases.find((x) => x.id === r.caseId) : null;
    if (!r || r.status !== 'PENDING' || !canDecide(role, r, c, user?.id)) return { ok: false };
    backendApi.decideRequest(requestId, { approve, comment, decidedBy: user.id }).catch(() => {});
    let next = { ...d, requests: d.requests.map((x) => (x.id === requestId ? { ...x, status: approve ? 'APPROVED' : 'REJECTED', decidedBy: user.id, decidedAt: now(), comment } : x)) };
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

    next = withAudit(next, {
      ...actor(),
      action: 'APPROVAL_DECISION',
      status: approve ? 'APPROVED' : 'REJECTED',
      ...meta,
      changes: r.changes,
      payload: { requestId: r.id, requestType: r.type, decision: approve ? 'APPROVED' : 'REJECTED', comment },
      detail: `${r.type} request ${approve ? 'approved' : 'rejected'}${comment ? ' — “' + comment + '”' : ''}`,
    });
    if (r.type === 'DELETE' && approve) {
      next = withAudit(next, {
        ...actor(),
        action: 'RECORD_DELETED',
        ...meta,
        payload: { requestId: r.id, deletedCaseNo: c?.caseNo, reason: r.summary },
        detail: 'Record purged after MP approval',
      });
    }
    next.notifications = [
      {
        id: uid('n'),
        userId: r.requesterId,
        ts: now(),
        read: false,
        priority: r.type === 'DELETE' ? 'HIGH' : 'NORMAL',
        title: `Request ${approve ? 'APPROVED' : 'REJECTED'}`,
        body: `${r.type} · ${c?.caseNo || ''} decided by ${user.name}${comment ? ` (“${comment}”)` : ''}`,
      },
      ...next.notifications,
    ];
    commit(next);
    return { ok: true };
  }, [commit, role, user]);

  /* ---------------- Users ---------------- */

  const setUserActive = useCallback((userId, active) => {
    if (!can(role, 'users.deactivate') || userId === user?.id) return;
    const d = dbRef.current;
    const t = d.users.find((x) => x.id === userId);
    const users = d.users.map((x) => (x.id === userId ? { ...x, active, status: active ? 'active' : x.status } : x));
    backendApi.updateUser(userId, { active }).catch(() => {});
    commit(withAudit({ ...d, users }, {
      ...actor(),
      action: 'USER_DEACTIVATED',
      status: active ? 'REACTIVATED' : 'DEACTIVATED',
      payload: { targetUserId: userId, targetName: t?.name, targetRole: t?.role, active },
      detail: `${t.name} ${active ? 'reactivated' : 'access revoked'}`,
    }));
  }, [commit, role, user]);

  const setUserRole = useCallback((userId, newRole) => {
    if (!can(role, 'users.manage') || userId === user?.id) return;
    const d = dbRef.current;
    const t = d.users.find((x) => x.id === userId);
    const users = d.users.map((x) => (x.id === userId ? { ...x, role: newRole } : x));
    backendApi.updateUser(userId, { role: newRole }).catch(() => {});
    commit(withAudit({ ...d, users }, {
      ...actor(),
      action: 'ROLE_CHANGED',
      payload: { targetUserId: userId, targetName: t?.name, fromRole: t?.role, toRole: newRole },
      detail: `${t.name}: ${t.role} → ${newRole}`,
    }));
  }, [commit, role, user]);

  /* ---------------- Documents & notifications ---------------- */

  const logDownload = useCallback((caseId, fileName) => {
    const d = dbRef.current;
    const c = d.cases.find((x) => x.id === caseId);
    backendApi.logDownload({ caseId, caseNo: c?.caseNo, fileName, actorId: user?.id, actorName: user?.name, role }).catch(() => {});
    const next = withAudit(d, {
      ...actor(),
      action: 'DOCUMENT_DOWNLOAD',
      fileName,
      status: 'ALERTED',
      clientName: c?.client.name || '',
      caseNo: c?.caseNo || '',
      payload: { fileName, caseNo: c?.caseNo || '', mandatoryMpAlert: true },
      detail: `SECURITY ALERT: Document ${fileName} downloaded by ${user?.name} (${role})`,
    });
    // The explicit toast below replaces the auto-toast for any notification addressed to the current user.
    for (const n of next.notifications) if (n.userId === user?.id) seenRef.current.add(n.id);
    commit(next);
    toast({
      kind: 'security',
      priority: 'HIGH',
      title: 'SECURITY ALERT · MANAGING PARTNER NOTIFIED',
      body: `SECURITY ALERT: Document ${fileName} downloaded by ${user?.name} (${role})`,
    });
  }, [commit, role, user, toast]);

  const prefs = (user && db.prefs[user.id]) || defaultPrefs();
  const channelPrefs = (user && db.channelPrefs?.[user.id]) || defaultChannelPrefs();

  const setPref = useCallback((key, value) => {
    if (!user) return;
    const d = dbRef.current;
    const cur = d.prefs[user.id] || defaultPrefs();
    const curCh = d.channelPrefs?.[user.id] || defaultChannelPrefs();
    const isLocked = key === 'DOCUMENT_DOWNLOAD' && user.role === ROLES.MP;
    const nextVal = isLocked ? true : value;
    const nextChForKey = nextVal
      ? { inApp: true, email: curCh[key]?.email ?? true, audioBanner: curCh[key]?.audioBanner ?? false }
      : { inApp: false, email: false, audioBanner: false };
    const nextPrefs = { ...cur, [key]: nextVal };
    const nextCh = { ...curCh, [key]: nextChForKey };
    backendApi.updatePrefs(user.id, { prefs: nextPrefs, channelPrefs: nextCh }).catch(() => {});
    commit({
      ...d,
      prefs: { ...d.prefs, [user.id]: nextPrefs },
      channelPrefs: { ...(d.channelPrefs || {}), [user.id]: nextCh },
    });
  }, [commit, user]);

  const setChannelPref = useCallback((key, channel, value) => {
    if (!user) return;
    const d = dbRef.current;
    const cur = d.prefs[user.id] || defaultPrefs();
    const curCh = d.channelPrefs?.[user.id] || defaultChannelPrefs();
    const isLocked = key === 'DOCUMENT_DOWNLOAD' && user.role === ROLES.MP && channel === 'inApp';
    const nextVal = isLocked ? true : value;
    const updatedKeyCh = { ...(curCh[key] || { inApp: true, email: false, audioBanner: false }), [channel]: nextVal };
    const anyOn = Boolean(updatedKeyCh.inApp || updatedKeyCh.email || updatedKeyCh.audioBanner);
    const nextPrefs = { ...cur, [key]: (key === 'DOCUMENT_DOWNLOAD' && user.role === ROLES.MP) ? true : anyOn };
    const nextCh = { ...curCh, [key]: updatedKeyCh };
    backendApi.updatePrefs(user.id, { prefs: nextPrefs, channelPrefs: nextCh }).catch(() => {});
    commit({
      ...d,
      prefs: { ...d.prefs, [user.id]: nextPrefs },
      channelPrefs: { ...(d.channelPrefs || {}), [user.id]: nextCh },
    });
  }, [commit, user]);

  const setAllPrefs = useCallback((value) => {
    if (!user) return;
    const d = dbRef.current;
    const all = Object.fromEntries(EVENT_TYPES.map((e) => [e.key, (e.locked && user.role === ROLES.MP) ? true : value]));
    const allCh = Object.fromEntries(EVENT_TYPES.map((e) => {
      const locked = e.locked && user.role === ROLES.MP;
      const v = locked ? true : value;
      return [e.key, { inApp: v, email: v, audioBanner: locked ? true : false }];
    }));
    backendApi.updatePrefs(user.id, { prefs: all, channelPrefs: allCh }).catch(() => {});
    commit({
      ...d,
      prefs: { ...d.prefs, [user.id]: all },
      channelPrefs: { ...(d.channelPrefs || {}), [user.id]: allCh },
    });
  }, [commit, user]);

  const triggerTestNotification = useCallback((eventKey) => {
    if (!user) return;
    const d = dbRef.current;
    const sampleCase = d.cases.find((c) => c.status !== 'DELETED') || d.cases[0];
    const next = withAudit(d, {
      ...actor(),
      action: eventKey,
      fileName: eventKey === 'DOCUMENT_DOWNLOAD' ? 'VCA_OTS_2026_0142_Test_Instrument.docx' : undefined,
      clientName: sampleCase?.client?.name || 'Meera Kulkarni',
      caseNo: sampleCase?.caseNo || 'VCA/OTS/2026/0142',
      status: eventKey === 'DOCUMENT_DOWNLOAD' ? 'ALERTED' : 'SUCCESS',
      payload: { simulatedDispatch: true, triggerKey: eventKey, actor: user.email },
      detail: `Live trigger test dispatched from Notification Console (${eventKey})`,
    });
    commit(next);
  }, [commit, user]);

  const myNotifications = useMemo(() => (user ? db.notifications.filter((n) => n.userId === user.id) : []), [db.notifications, user]);
  const markAllRead = useCallback(() => {
    const d = dbRef.current;
    commit({ ...d, notifications: d.notifications.map((n) => (n.userId === user.id ? { ...n, read: true } : n)) });
  }, [commit, user]);

  const pendingForMe = useMemo(() => {
    if (!user) return [];
    return db.requests.filter((r) => {
      if (r.status !== 'PENDING') return false;
      const c = r.caseId ? db.cases.find((x) => x.id === r.caseId) : null;
      return canDecide(role, r, c, user.id);
    });
  }, [db.requests, db.cases, user, role]);

  const resetDemo = useCallback(() => {
    if (!isDevMode()) return;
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
    logDownload, prefs, channelPrefs, setPref, setChannelPref, setAllPrefs, triggerTestNotification, myNotifications, markAllRead,
    toasts, toast, dismissToast, resetDemo,
    runtimeConfig, devMode, backendStatus, refreshRuntimeEnv,
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
