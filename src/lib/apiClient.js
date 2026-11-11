import { getBoolEnv, getEnv, isDevMode } from '../config/runtimeEnv';
import { ROLES } from './rbac';

const TOKEN_STORAGE_KEY = 'cl.jwt.v1';
const MFA_TOKEN_STORAGE_KEY = 'cl.mfa.jwt.v1';

export function getAuthToken() {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setAuthToken(token) {
  try {
    if (token) localStorage.setItem(TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function getMfaToken() {
  try {
    return localStorage.getItem(MFA_TOKEN_STORAGE_KEY) || null;
  } catch {
    return null;
  }
}

export function setMfaToken(token) {
  try {
    if (token) localStorage.setItem(MFA_TOKEN_STORAGE_KEY, token);
    else localStorage.removeItem(MFA_TOKEN_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

/**
 * Resolves an endpoint key or path dynamically against the current runtime
 * `VITE_API_BASE_URL` (from `env.prod` / `window.__RUNTIME_CONFIG__` / `.env`).
 */
export function resolveApiUrl(endpointOrEnvKey, suffix = '') {
  const baseUrl = String(getEnv('VITE_API_BASE_URL', 'http://localhost:8000/api/v1')).replace(/\/+$/, '');
  const rawPath = endpointOrEnvKey.startsWith('VITE_')
    ? getEnv(endpointOrEnvKey, '/')
    : endpointOrEnvKey;

  if (/^https?:\/\//i.test(rawPath)) {
    return `${rawPath.replace(/\/+$/, '')}${suffix}`;
  }
  const normalizedPath = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  return `${baseUrl}${normalizedPath}${suffix}`;
}

export function isBackendEnabled() {
  // When devMode is False, backend calls are strictly enabled regardless of VITE_API_MODE
  if (!isDevMode()) return true;
  const mode = String(getEnv('VITE_API_MODE', 'hybrid')).toLowerCase();
  return mode === 'remote' || mode === 'hybrid';
}

export function shouldFallbackToLocal() {
  // When devMode is False, never fall back to local stub data
  if (!isDevMode()) return false;
  const mode = String(getEnv('VITE_API_MODE', 'hybrid')).toLowerCase();
  if (mode === 'local') return true;
  if (mode === 'remote') return getBoolEnv('VITE_FALLBACK_TO_LOCAL', false);
  return getBoolEnv('VITE_FALLBACK_TO_LOCAL', true);
}

/**
 * Core HTTP dispatcher with timeout, bearer token injection, and structured response.
 */
export async function apiRequest(endpointOrEnvKey, { method = 'GET', body, suffix = '', headers = {} } = {}) {
  if (!isBackendEnabled()) {
    return { ok: false, skipped: true, reason: 'LOCAL_MODE' };
  }

  const url = resolveApiUrl(endpointOrEnvKey, suffix);
  const timeoutMs = Number(getEnv('VITE_API_TIMEOUT_MS', '8000')) || 8000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  const token = getAuthToken();
  const reqHeaders = {
    Accept: 'application/json',
    'X-Enclave-Region': getEnv('VITE_ENCLAVE_REGION', 'IN-MUM-ENCLAVE-01'),
    ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...headers,
  };

  try {
    const res = await fetch(url, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);

    let data = null;
    const contentType = res.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      data = await res.json();
    } else {
      data = await res.text();
    }

    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        error: data?.detail || data?.error || data?.message || res.statusText,
        data,
      };
    }
    if (data?.accessToken || data?.access_token || data?.token) {
      setAuthToken(data.accessToken || data.access_token || data.token);
    }
    if (data?.mfaToken || data?.mfa_token) {
      setMfaToken(data.mfaToken || data.mfa_token);
    }
    return { ok: true, status: res.status, data };
  } catch (err) {
    clearTimeout(timer);
    return {
      ok: false,
      networkError: true,
      error: err?.name === 'AbortError' ? 'TIMEOUT' : err?.message || 'NETWORK_ERROR',
    };
  }
}

/* ========================================================================== */
/* Bidirectional Backend <-> UI Model Mappers                                 */
/* ========================================================================== */

export function mapBackendUserToUi(u) {
  if (!u) return null;
  const id = String(u.id);
  const name = u.fullName || u.full_name || u.name || 'Signatory';
  const active = u.isActive ?? u.is_active ?? u.active ?? true;
  const mfaEnabled = u.isMfaEnabled ?? u.is_mfa_enabled ?? u.mfaEnabled ?? false;
  const empId = u.employeeId || u.employee_id || u.empId || `VCA-${id.slice(0, 4).toUpperCase()}`;
  return {
    id,
    name,
    email: u.email,
    role: u.role || ROLES.ASSOCIATE,
    active: Boolean(active),
    status: active ? 'active' : 'deactivated',
    mfaEnabled: Boolean(mfaEnabled),
    totpSecret: u.totpSecret || u.totp_secret || 'JBSWY3DPEHPK3PXP',
    phone: u.whatsappNumber || u.whatsapp_number || u.phone || '+91 98201 10001',
    empId,
    barId: u.barId || empId,
    dept: u.department || u.dept || 'Banking & Restructuring',
    assignedLoanIds: (u.assignedLoanIds || u.assigned_loan_ids || []).map(String),
    notificationPrefs: u.notificationPrefs || u.notification_prefs || {},
    createdAt: u.createdAt || u.created_at || new Date().toISOString(),
  };
}

export function mapBackendLoanToUiCase(loan, allUsers = []) {
  if (!loan) return null;
  const id = String(loan.id);
  const caseNo = loan.caseRefId || loan.case_ref_id || loan.caseNo || `VCA/OTS/2026/${id.slice(0, 4).toUpperCase()}`;
  const rawPanCin = String(loan.clientPanCin || loan.client_pan_cin || '');
  const isCin = rawPanCin.length > 12;
  const pan = isCin ? `AA${rawPanCin.slice(1, 6).toUpperCase()}123K`.slice(0, 10) : (rawPanCin || 'AAKCS4471R');
  const cin = isCin ? rawPanCin : '';

  const principal = Number(loan.sanctionedAmount ?? loan.sanctioned_amount ?? loan.loan?.principal ?? 0);
  const outstanding = Number(loan.outstandingPrincipal ?? loan.outstanding_principal ?? loan.loan?.outstanding ?? 0);
  const otsAmount = Number(loan.proposedOtsAmount ?? loan.proposed_ots_amount ?? loan.ots?.amount ?? 0);
  const upfront = Math.round(otsAmount * 0.25);
  const rem = Math.max(0, otsAmount - upfront);
  const firstHalf = Math.round(rem * 0.5);
  const secondHalf = rem - firstHalf;

  const rawStatus = String(loan.settlementStatus || loan.settlement_status || loan.status || 'ACTIVE').toUpperCase();
  const status =
    rawStatus === 'OTS_SANCTIONED' || rawStatus === 'SETTLED' || rawStatus === 'FINALIZED'
      ? 'FINALIZED'
      : rawStatus === 'PENDING_APPROVAL'
        ? 'PENDING_APPROVAL'
        : rawStatus === 'DELETED'
          ? 'DELETED'
          : 'ACTIVE';

  const assignedIds = (loan.assignedUserIds || loan.assigned_user_ids || []).map(String);
  const userMap = new Map(allUsers.map((u) => [String(u.id), u]));

  const seniorIds = [];
  const associateIds = [];
  for (const uid of assignedIds) {
    const matched = userMap.get(uid);
    if (matched?.role === ROLES.SENIOR) seniorIds.push(uid);
    else if (matched?.role === ROLES.ASSOCIATE) associateIds.push(uid);
  }

  return {
    id,
    caseNo,
    client: {
      name: loan.clientName || loan.client_name || loan.client?.name || 'Corporate Borrower',
      pan,
      cin,
      aadhaar: loan.client?.aadhaar || '',
      signatory: `${loan.clientName || loan.client_name || 'Borrower'}, Authorized Signatory`,
      phone: loan.borrowerContact || loan.borrower_contact || loan.borrowerWhatsapp || '+91 22 4970 1180',
      email: loan.client?.email || 'legal@corporate-borrower.in',
      address: loan.client?.address || 'Registered Corporate Office, Mumbai – 400001',
    },
    lender: {
      bank: loan.lendingBank || loan.lending_bank || loan.lender?.bank || 'State Bank of India',
      consortium: loan.lendingBank || loan.lending_bank || '',
      branch: loan.lender?.branch || 'SAMB / Corporate Stressed Assets Branch',
      officer: loan.lender?.officer || 'Authorized AGM (Recovery)',
      officerContact: loan.borrowerContact || '+91 22 2274 0221',
    },
    loan: {
      accountNo: loan.loanAccountNumber || loan.loan_account_number || loan.loan?.accountNo || 'LAN-001',
      type: loan.facilityType || loan.facility_type || loan.loan?.type || 'Term Loan',
      principal,
      outstanding,
      sanctionDate: loan.loan?.sanctionDate || '2021-04-12',
      npaDate: loan.loan?.npaDate || '2025-09-30',
    },
    ots: {
      amount: otsAmount,
      upfront,
      tenureMonths: 6,
      instalments: 3,
      dueDate: '2026-12-31',
    },
    legal: {
      caseRef: caseNo,
      forum: 'NCLT Mumbai Bench',
      forumCaseNo: `CP(IB)/${caseNo.slice(-3)}/2026`,
    },
    sop: {
      defermentReason: 'Temporary financial hardship and working-capital stress across credit facilities',
      defermentDetails: 'Unforeseen cash-flow constraints have temporarily affected scheduled EMI repayment capacity.',
      preferredLocation: 'VC & Associates, C/o 91 Springboard, Level 2, Augusta Point, Golf Course Road, Sector 53, Gurugram – 122002',
      parentOrSpouseName: 'Shri Motilal',
      familyMembers: 'Mrs. Sunita (Wife), Mr. Rohan (Son)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid (Recorded in Agreement)',
      securityCheques: '2 Security PDCs Recorded',
    },
    tranches: [
      { id: 't1', label: 'Upfront Earnest Deposit', amount: upfront, dueDate: '2026-10-25', status: status === 'FINALIZED' ? 'PAID' : 'ESCROW_LOCKED', mode: 'RTGS / No-Lien Escrow' },
      { id: 't2', label: 'Interim Settlement Instalment', amount: firstHalf, dueDate: '2026-11-30', status: status === 'FINALIZED' ? 'PAID' : 'SCHEDULED', mode: 'NEFT / RTGS' },
      { id: 't3', label: 'Final Settlement & NDC Release', amount: secondHalf, dueDate: '2026-12-31', status: status === 'FINALIZED' ? 'PAID' : 'SCHEDULED', mode: 'RTGS · Joint Compromise' },
    ],
    team: { seniorIds, associateIds },
    status,
    notes: loan.legalRemarks || loan.legal_remarks || '',
    docs: (loan.documents || []).map((d, idx) => ({
      id: d.id || `doc_${idx}`,
      name: d.filename || d.name || 'OTS_Settlement_Agreement.docx',
      category: 'OTS Instrument',
      size: d.sizeBytes ? `${Math.round(d.sizeBytes / 1024)} KB` : '180 KB',
      uploadedAt: (d.uploadedAt || d.uploaded_at || new Date().toISOString()).slice(0, 10),
      s3Url: d.s3Url || d.s3_url,
    })),
    createdAt: loan.createdAt || loan.created_at || new Date().toISOString(),
    updatedAt: loan.updatedAt || loan.updated_at || new Date().toISOString(),
  };
}

export function mapBackendApprovalToUiRequest(item) {
  if (!item) return null;
  const rawType = String(item.requestType || item.request_type || 'EDIT_LOAN_REQUEST').toUpperCase();
  const type =
    rawType.includes('DELETE')
      ? 'DELETE'
      : rawType.includes('ASSIGN')
        ? 'ASSIGN'
        : 'EDIT';

  const prev = item.previousValues || item.previous_values || {};
  const next = item.proposedChanges || item.proposed_changes || {};
  const changes = [];

  if (next.proposed_ots_amount !== undefined || next.proposedOtsAmount !== undefined) {
    changes.push({
      path: 'ots.amount',
      label: 'Proposed OTS Amount (₹)',
      from: Number(prev.proposed_ots_amount ?? prev.proposedOtsAmount ?? 0),
      to: Number(next.proposed_ots_amount ?? next.proposedOtsAmount ?? 0),
    });
  }
  if (next.outstanding_principal !== undefined || next.outstandingPrincipal !== undefined) {
    changes.push({
      path: 'loan.outstanding',
      label: 'Total Outstanding Dues (₹)',
      from: Number(prev.outstanding_principal ?? prev.outstandingPrincipal ?? 0),
      to: Number(next.outstanding_principal ?? next.outstandingPrincipal ?? 0),
    });
  }
  if (next.legal_remarks !== undefined || next.legalRemarks !== undefined) {
    changes.push({
      path: 'notes',
      label: 'Hearing & Negotiation Notes',
      from: String(prev.legal_remarks ?? prev.legalRemarks ?? ''),
      to: String(next.legal_remarks ?? next.legalRemarks ?? ''),
    });
  }

  return {
    id: String(item.requestId || item.request_id),
    type,
    status: String(item.status || 'PENDING').toUpperCase(),
    requesterId: String(item.requestedById || item.requested_by_id || ''),
    caseId: String(item.loanId || item.loan_id || ''),
    createdAt: item.requestedAt || item.requested_at || new Date().toISOString(),
    decidedBy: item.decidedById || item.decided_by_id || undefined,
    decidedAt: item.decidedAt || item.decided_at || undefined,
    comment: item.reviewerComments || item.reviewer_comments || undefined,
    summary: item.reason || `${type} request for ${item.caseRefId || item.case_ref_id || 'Mandate'}`,
    finalize: true,
    changes,
    payload: {
      associateId: next.target_user_id || next.targetUserId,
      reason: item.reason,
    },
  };
}

export function mapBackendLogToUiAudit(log) {
  if (!log) return null;
  const details = log.details || {};
  const rawAction = String(log.actionType || log.action_type || 'LOGIN').toUpperCase();
  const actionMap = {
    MFA_VERIFY: 'MFA_VERIFIED',
    LOAN_CREATED: 'CASE_CREATED',
    LOAN_UPDATED: 'CASE_EDITED',
    DOCX_DOWNLOADED: 'DOCUMENT_DOWNLOAD',
    DELETE_REQUESTED: 'DELETE_REQUEST',
    LOAN_DELETED: 'RECORD_DELETED',
    APPROVAL_DECIDED: 'APPROVAL_DECISION',
    APPROVAL_REQUESTED: 'EDIT_SUBMITTED',
  };
  return {
    id: String(log.id),
    ts: log.timestamp || new Date().toISOString(),
    actorId: String(log.userId || log.user_id || ''),
    actorName: log.userName || log.user_name || details.actorName || 'Signatory',
    role: log.userRole || log.user_role || details.actorRole || ROLES.MP,
    action: actionMap[rawAction] || rawAction,
    clientName: log.clientName || log.client_name || details.clientName || '',
    caseNo: log.caseRefId || log.case_ref_id || details.caseRefId || '',
    status: rawAction === 'DOCX_DOWNLOADED' ? 'ALERTED' : 'SUCCESS',
    fileName: details.filename,
    detail: details.message || details.reason || `${rawAction} recorded on ${log.caseRefId || log.case_ref_id || 'enclave gateway'}`,
    payload: details,
  };
}

export function mapUiCaseToBackendLoan(caseObj, assignedUserIds = []) {
  const validUuids = assignedUserIds.filter((id) =>
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id)),
  );
  return {
    caseRefId: caseObj.caseNo || caseObj.legal?.caseRef,
    clientName: caseObj.client?.name || 'Corporate Mandate',
    clientPanCin: caseObj.client?.cin || caseObj.client?.pan || 'AAKCS4471R',
    borrowerContact: caseObj.client?.phone || '+919820112233',
    borrowerWhatsapp: (caseObj.client?.phone || '+919820112233').replace(/[^\d+]/g, ''),
    lendingBank: caseObj.lender?.bank || 'State Bank of India',
    loanAccountNumber: caseObj.loan?.accountNo || `LAN-${Date.now()}`,
    facilityType: caseObj.loan?.type || 'Term Loan',
    sanctionedAmount: Number(caseObj.loan?.principal || 0),
    outstandingPrincipal: Number(caseObj.loan?.outstanding || 0),
    proposedOtsAmount: Number(caseObj.ots?.amount || 0),
    settlementStatus: caseObj.status === 'FINALIZED' ? 'OTS_SANCTIONED' : 'ACTIVE_NEGOTIATION',
    legalRemarks: caseObj.notes || '',
    assignedUserIds: validUuids,
  };
}

/**
 * High-level Backend API surface for VC & Associates CaseLogger.
 * Every call dynamically reads `env.prod` / runtime config at call time.
 */
export const backendApi = {
  bootstrap: async () => {
    const [usersRes, loansRes, approvalsRes, logsRes, alertsRes] = await Promise.all([
      apiRequest('VITE_USERS_ENDPOINT', { method: 'GET' }),
      apiRequest('VITE_CASES_ENDPOINT', { method: 'GET' }),
      apiRequest('VITE_REQUESTS_ENDPOINT', { method: 'GET' }),
      apiRequest('VITE_AUDIT_ENDPOINT', { method: 'GET' }),
      apiRequest('VITE_NOTIFICATIONS_ENDPOINT', { method: 'GET' }),
    ]);

    if (!usersRes.ok && !loansRes.ok) {
      return usersRes;
    }

    const mappedUsers = Array.isArray(usersRes.data)
      ? usersRes.data.map(mapBackendUserToUi).filter(Boolean)
      : null;
    const mappedCases = Array.isArray(loansRes.data)
      ? loansRes.data.map((l) => mapBackendLoanToUiCase(l, mappedUsers || [])).filter(Boolean)
      : null;
    const mappedRequests = Array.isArray(approvalsRes.data)
      ? approvalsRes.data.map(mapBackendApprovalToUiRequest).filter(Boolean)
      : null;
    const rawLogs = Array.isArray(logsRes.data?.items)
      ? logsRes.data.items
      : Array.isArray(logsRes.data)
        ? logsRes.data
        : null;
    const mappedAudit = rawLogs ? rawLogs.map(mapBackendLogToUiAudit).filter(Boolean) : null;
    const mappedAlerts = Array.isArray(alertsRes.data)
      ? alertsRes.data.map((a) => ({
          id: String(a.id || `n_${Date.now()}`),
          userId: null, // global alert for MP/Admin
          ts: a.timestamp || new Date().toISOString(),
          priority: a.severity === 'CRITICAL' || a.severity === 'HIGH' ? 'HIGH' : 'NORMAL',
          title: a.title || 'SECURITY ALERT',
          body: a.message || '',
          channels: ['IN-APP', 'EMAIL', 'AUDIO'],
          read: Boolean(a.read),
        }))
      : null;

    return {
      ok: true,
      data: {
        users: mappedUsers,
        cases: mappedCases,
        requests: mappedRequests,
        audit: mappedAudit,
        notifications: mappedAlerts,
      },
    };
  },

  login: (email, password) =>
    apiRequest('VITE_AUTH_LOGIN_ENDPOINT', {
      method: 'POST',
      body: { email, password },
    }),

  verifyMfa: (userIdOrObj, code) => {
    const payload =
      typeof userIdOrObj === 'object' && userIdOrObj !== null
        ? {
            userId: userIdOrObj.userId,
            email: userIdOrObj.email,
            mfaToken: userIdOrObj.mfaToken || getMfaToken(),
            totpCode: userIdOrObj.code,
            code: userIdOrObj.code,
            totpSecret: userIdOrObj.totpSecret,
          }
        : {
            userId: userIdOrObj,
            mfaToken: getMfaToken(),
            totpCode: code,
            code,
          };
    return apiRequest('VITE_AUTH_MFA_ENDPOINT', {
      method: 'POST',
      body: payload,
    });
  },

  signup: (details) =>
    apiRequest('VITE_AUTH_SIGNUP_ENDPOINT', {
      method: 'POST',
      body: {
        fullName: details.name,
        name: details.name,
        email: details.email,
        password: details.password,
        whatsappNumber: details.phone,
        phone: details.phone,
        employeeId: details.barId,
        barId: details.barId,
        department: details.dept,
        dept: details.dept,
        role: details.role,
        totpSecret: details.totpSecret,
      },
    }),

  createCase: (caseRecord, pendingAssignIds = []) => {
    const teamIds = [
      ...(caseRecord.team?.seniorIds || []),
      ...(caseRecord.team?.associateIds || []),
      ...pendingAssignIds,
    ];
    return apiRequest('VITE_CASES_ENDPOINT', {
      method: 'POST',
      body: mapUiCaseToBackendLoan(caseRecord, teamIds),
    });
  },

  updateCase: (caseId, payload) => {
    const updated = payload?.updated || payload;
    return apiRequest('VITE_CASES_ENDPOINT', {
      method: 'PUT',
      suffix: `/${encodeURIComponent(caseId)}`,
      body: {
        clientName: updated?.client?.name,
        lendingBank: updated?.lender?.bank,
        sanctionedAmount: updated?.loan?.principal !== undefined ? Number(updated.loan.principal) : undefined,
        outstandingPrincipal: updated?.loan?.outstanding !== undefined ? Number(updated.loan.outstanding) : undefined,
        proposedOtsAmount: updated?.ots?.amount !== undefined ? Number(updated.ots.amount) : undefined,
        settlementStatus: payload?.finalize ? 'OTS_SANCTIONED' : updated?.status,
        legalRemarks: updated?.notes,
        changeReason: payload?.summary || 'Updated via Case & Settlement Workspace',
      },
    });
  },

  setTeamMember: (caseId, { userId, add }) =>
    apiRequest('VITE_USERS_ENDPOINT', {
      method: 'PATCH',
      suffix: `/${encodeURIComponent(userId)}/assign-loans`,
      body: {
        loanIds: [caseId],
        action: add ? 'ADD' : 'REMOVE',
      },
    }),

  createRequest: (requestRecord) => {
    if (requestRecord.type === 'DELETE' && requestRecord.caseId) {
      return apiRequest('VITE_CASES_ENDPOINT', {
        method: 'DELETE',
        suffix: `/${encodeURIComponent(requestRecord.caseId)}?reason=${encodeURIComponent(requestRecord.summary || 'Record deletion requested')}`,
      });
    }
    if (requestRecord.type === 'ASSIGN' && requestRecord.caseId && requestRecord.payload?.associateId) {
      return apiRequest('VITE_USERS_ENDPOINT', {
        method: 'PATCH',
        suffix: `/${encodeURIComponent(requestRecord.payload.associateId)}/assign-loans`,
        body: {
          loanIds: [requestRecord.caseId],
          action: 'ADD',
          notes: requestRecord.summary,
        },
      });
    }
    return apiRequest('VITE_REQUESTS_ENDPOINT', {
      method: 'POST',
      body: requestRecord,
    });
  },

  decideRequest: (requestId, { approve, comment }) =>
    apiRequest('VITE_REQUESTS_ENDPOINT', {
      method: 'POST',
      suffix: `/${encodeURIComponent(requestId)}/decide`,
      body: {
        decision: approve ? 'APPROVE' : 'REJECT',
        reviewerComments: comment,
      },
    }),

  updateUser: (userId, payload) =>
    apiRequest('VITE_USERS_ENDPOINT', {
      method: 'PATCH',
      suffix: `/${encodeURIComponent(userId)}/status`,
      body: {
        isActive: payload.active,
        active: payload.active,
        role: payload.role,
      },
    }),

  logDownload: ({ caseId }) =>
    apiRequest('VITE_CASES_ENDPOINT', {
      method: 'GET',
      suffix: `/${encodeURIComponent(caseId)}/documents/primary/download`,
    }),

  updatePrefs: (_userId, payload) =>
    apiRequest('VITE_PREFS_ENDPOINT', {
      method: 'PUT',
      body: { preferences: payload.prefs || payload },
    }),

  sendWelcomeEmail: ({ name, email }) =>
    apiRequest('VITE_WELCOME_EMAIL_ENDPOINT', {
      method: 'POST',
      body: { name, email },
    }),

  lookupRegistry: (query) =>
    apiRequest('VITE_REGISTRY_LOOKUP_ENDPOINT', {
      method: 'GET',
      suffix: `?q=${encodeURIComponent(query || '')}`,
    }),
};
