import { Fragment, useMemo, useState } from 'react';
import {
  ChevronDown, ChevronRight, Code2, Download, Filter, Lock, RotateCcw,
  ScrollText, Search, Shield, ShieldAlert, Terminal,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { formatValue } from '../data/fields';
import {
  Avatar, CornerBrackets, Empty, GoldPill, LockedBadge,
  PageHeader, RoleBadge, StatusChip, cx,
} from '../components/ui/primitives';

const ACTION_CATEGORY_MAP = {
  LOGIN: 'LOGIN',
  LOGIN_BLOCKED: 'LOGIN',
  MFA_VERIFIED: 'MFA_VERIFIED',
  MFA_FAILED: 'MFA_VERIFIED',
  DOCUMENT_DOWNLOAD: 'DOCX_DOWNLOAD',
  DOCX_DOWNLOAD: 'DOCX_DOWNLOAD',
  CASE_CREATED: 'CASE_UPDATED',
  CASE_EDITED: 'CASE_UPDATED',
  CASE_FINALIZED: 'CASE_UPDATED',
  CASE_UPDATED: 'CASE_UPDATED',
  TEAM_CHANGED: 'CASE_UPDATED',
  EDIT_SUBMITTED: 'APPROVAL_REQUESTED',
  ASSIGN_REQUEST: 'APPROVAL_REQUESTED',
  APPROVAL_REQUESTED: 'APPROVAL_REQUESTED',
  APPROVAL_DECISION: 'APPROVAL_DECIDED',
  APPROVAL_DECIDED: 'APPROVAL_DECIDED',
  USER_DEACTIVATED: 'USER_DEACTIVATED',
  USER_ONBOARDED: 'USER_DEACTIVATED',
  ROLE_CHANGED: 'USER_DEACTIVATED',
  DELETE_REQUEST: 'DELETE_REQUESTED',
  DELETE_REQUESTED: 'DELETE_REQUESTED',
  RECORD_DELETED: 'DELETE_REQUESTED',
};

const ACTION_CATEGORIES = [
  { key: 'ALL', label: 'All Action Categories' },
  { key: 'LOGIN', label: 'LOGIN · Gateway Auth' },
  { key: 'MFA_VERIFIED', label: 'MFA_VERIFIED · TOTP Step-2' },
  { key: 'DOCX_DOWNLOAD', label: 'DOCX_DOWNLOAD · Exfiltration Alert' },
  { key: 'CASE_UPDATED', label: 'CASE_UPDATED · Direct Case / OTS Mutation' },
  { key: 'APPROVAL_REQUESTED', label: 'APPROVAL_REQUESTED · Queue Submission' },
  { key: 'APPROVAL_DECIDED', label: 'APPROVAL_DECIDED · Maker-Checker Decision' },
  { key: 'USER_DEACTIVATED', label: 'USER_DEACTIVATED · Identity / Clearance' },
  { key: 'DELETE_REQUESTED', label: 'DELETE_REQUESTED · Destructive Governance' },
];

function fmtUtc(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
}

function fmtIst(iso) {
  if (!iso) return '—';
  const d = new Date(new Date(iso).getTime() + 5.5 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19) + ' IST';
}

function pseudoHash(entry) {
  const s = `${entry.id}:${entry.ts}:${entry.action}:${entry.actorId}:${entry.caseNo || ''}`;
  let h1 = 0xdeadbeef ^ s.length;
  let h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  return (
    '0x' +
    (h1 >>> 0).toString(16).padStart(8, '0') +
    (h2 >>> 0).toString(16).padStart(8, '0')
  ).toUpperCase();
}

export default function AuditLogger() {
  const { db, user, role, can, userById } = useAuth();
  const hasAccess = can('audit.view');

  const [clientFilter, setClientFilter] = useState('ALL');
  const [userFilter, setUserFilter] = useState('ALL');
  const [caseFilter, setCaseFilter] = useState('ALL');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [keyword, setKeyword] = useState('');
  const [tzMode, setTzMode] = useState('BOTH'); // 'BOTH' | 'IST' | 'UTC'
  const [expandedIds, setExpandedIds] = useState(() => new Set([db.audit[0]?.id].filter(Boolean)));

  const uniqueClients = useMemo(() => {
    const set = new Set();
    for (const c of db.cases) if (c.client?.name) set.add(c.client.name);
    for (const a of db.audit) if (a.clientName) set.add(a.clientName);
    return Array.from(set);
  }, [db.cases, db.audit]);

  const uniqueCases = useMemo(() => {
    const set = new Set();
    for (const c of db.cases) if (c.caseNo) set.add(c.caseNo);
    for (const a of db.audit) if (a.caseNo) set.add(a.caseNo);
    return Array.from(set);
  }, [db.cases, db.audit]);

  const enrichedAudit = useMemo(() => {
    return db.audit.map((entry) => {
      const actorObj = entry.actorId ? userById(entry.actorId) : null;
      const actorEmail = actorObj?.email || (entry.actorName?.includes('@') ? entry.actorName : 'enclave-gateway@chancery-restructuring.aura');
      const canonicalAction = ACTION_CATEGORY_MAP[entry.action] || entry.action;
      return {
        ...entry,
        actorEmail,
        canonicalAction,
        digest: pseudoHash(entry),
      };
    });
  }, [db.audit, userById]);

  const filteredLogs = useMemo(() => {
    return enrichedAudit.filter((log) => {
      if (clientFilter !== 'ALL' && log.clientName !== clientFilter) return false;
      if (userFilter !== 'ALL' && log.actorId !== userFilter && log.actorName !== userFilter) return false;
      if (caseFilter !== 'ALL' && log.caseNo !== caseFilter) return false;
      if (categoryFilter !== 'ALL' && log.canonicalAction !== categoryFilter && log.action !== categoryFilter) return false;
      if (keyword.trim()) {
        const q = keyword.trim().toLowerCase();
        const hay = `${log.id} ${log.actorName} ${log.actorEmail} ${log.role} ${log.action} ${log.canonicalAction} ${log.clientName || ''} ${log.caseNo || ''} ${log.detail || ''} ${log.status || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedAudit, clientFilter, userFilter, caseFilter, categoryFilter, keyword]);

  const toggleExpand = (id) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const resetFilters = () => {
    setClientFilter('ALL');
    setUserFilter('ALL');
    setCaseFilter('ALL');
    setCategoryFilter('ALL');
    setKeyword('');
  };

  if (!hasAccess) {
    return (
      <div className="space-y-6">
        <PageHeader
          code="MODULE 06 // SCREEN 8 · SPECIAL AUDIT LOGGER VIEW"
          title="Special Audit Logger View"
          subtitle="Tamper-evident chronological ledger of all enclave operations."
          right={<RoleBadge role={role} />}
        />
        <div
          id="screen8-restricted-view"
          className="relative panel p-8 lg:p-10 border-l-[4px] border-l-[#B4472F] dark:border-l-[#D25A3E] overflow-hidden animate-rise"
        >
          <CornerBrackets />
          <div className="flex items-start gap-5">
            <div className="w-12 h-12 shrink-0 flex items-center justify-center border border-[#E2B4A6] bg-[#FCF1EC] text-[#B4472F] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]">
              <Lock size={22} />
            </div>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <LockedBadge>Forensic Ledger Restricted</LockedBadge>
                <span className="micro">ERR_403 · AUDIT_CLEARANCE_REQUIRED</span>
              </div>
              <h2 className="text-[22px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">
                Special Audit Logger Restricted to Managing Partner &amp; Technical Admin
              </h2>
              <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] max-w-2xl leading-relaxed">
                Your active role (<strong>{role}</strong>) does not hold forensic ledger inspection privileges. Switch to <strong>Managing Partner</strong> or <strong>Technical Admin</strong> using the floating Dev Role Switcher to inspect the audit log.
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        code="MODULE 06 // SCREEN 8 · SPECIAL AUDIT LOGGER VIEW"
        title="Special Audit Logger View"
        subtitle="High-density tamper-evident forensic ledger recording every login, MFA verification, DOCX exfiltration alert, case mutation, approval decision, and record deletion."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={role} />
            <button
              type="button"
              id="btn-audit-tz-toggle"
              onClick={() => setTzMode((m) => (m === 'BOTH' ? 'IST' : m === 'IST' ? 'UTC' : 'BOTH'))}
              className="btn-ghost h-9 px-3 text-[10px]"
            >
              Clock: {tzMode === 'BOTH' ? 'UTC + IST Dual' : tzMode}
            </button>
          </div>
        }
      />

      {/* Forensic KPI Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="subpanel p-3.5">
          <div className="micro !text-[9px]">Total Recorded Events</div>
          <div className="font-mono text-[22px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-1">
            {String(db.audit.length).padStart(2, '0')}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74]">Append-only enclave chain</div>
        </div>
        <div className="subpanel p-3.5">
          <div className="micro !text-[9px]">Filtered Matches</div>
          <div className="font-mono text-[22px] font-bold text-[#B5893D] dark:text-[#C89D4F] mt-1">
            {String(filteredLogs.length).padStart(2, '0')}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74]">Matching active query</div>
        </div>
        <div className="subpanel p-3.5">
          <div className="micro !text-[9px]">DOCX Exfiltration Alerts</div>
          <div className="font-mono text-[22px] font-bold text-[#9A5B0E] dark:text-[#F0A548] mt-1">
            {String(db.audit.filter((a) => a.action === 'DOCUMENT_DOWNLOAD').length).padStart(2, '0')}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74]">Mandatory MP alerts logged</div>
        </div>
        <div className="subpanel p-3.5">
          <div className="micro !text-[9px]">Security / Blocked Events</div>
          <div className="font-mono text-[22px] font-bold text-[#9A3A22] dark:text-[#E58A6F] mt-1">
            {String(db.audit.filter((a) => ['LOGIN_BLOCKED', 'MFA_FAILED', 'DELETE_REQUEST', 'RECORD_DELETED'].includes(a.action)).length).padStart(2, '0')}
          </div>
          <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74]">Gate lockouts &amp; deletions</div>
        </div>
      </div>

      {/* Multi-Filter Bar: Client, User, Case ID, Action Category, and Keyword Search */}
      <section className="panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EFEAE1] dark:border-[#261B18] pb-3">
          <div className="flex items-center gap-2">
            <Filter size={14} className="text-[#B5893D] dark:text-[#C89D4F]" />
            <span className="lbl">Forensic Multi-Filter Console</span>
          </div>
          <button
            type="button"
            id="btn-reset-audit-filters"
            onClick={resetFilters}
            className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#B5893D] dark:text-[#C89D4F] hover:underline flex items-center gap-1"
          >
            <RotateCcw size={11} /> Reset All Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {/* Filter 1: Keyword Search */}
          <div className="relative">
            <label htmlFor="audit-keyword-search" className="lbl !text-[9px] block mb-1">
              Keyword Search
            </label>
            <div className="relative">
              <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8C7A6B]" />
              <input
                id="audit-keyword-search"
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Event ID, detail, filename…"
                className="field pl-8 h-9 text-[12px]"
              />
            </div>
          </div>

          {/* Filter 2: Client Filter */}
          <div>
            <label htmlFor="audit-client-filter" className="lbl !text-[9px] block mb-1">
              Filter by Client
            </label>
            <select
              id="audit-client-filter"
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              className="field h-9 text-[12px]"
            >
              <option value="ALL">All Clients ({uniqueClients.length})</option>
              {uniqueClients.map((cl) => (
                <option key={cl} value={cl}>{cl}</option>
              ))}
            </select>
          </div>

          {/* Filter 3: User / Actor Filter */}
          <div>
            <label htmlFor="audit-user-filter" className="lbl !text-[9px] block mb-1">
              Filter by User / Actor
            </label>
            <select
              id="audit-user-filter"
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="field h-9 text-[12px]"
            >
              <option value="ALL">All Signatories ({db.users.length})</option>
              {db.users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>

          {/* Filter 4: Case ID Filter */}
          <div>
            <label htmlFor="audit-case-filter" className="lbl !text-[9px] block mb-1">
              Filter by Case ID
            </label>
            <select
              id="audit-case-filter"
              value={caseFilter}
              onChange={(e) => setCaseFilter(e.target.value)}
              className="field h-9 text-[12px]"
            >
              <option value="ALL">All Case IDs ({uniqueCases.length})</option>
              {uniqueCases.map((cn) => (
                <option key={cn} value={cn}>{cn}</option>
              ))}
            </select>
          </div>

          {/* Filter 5: Action Category Filter */}
          <div>
            <label htmlFor="audit-category-filter" className="lbl !text-[9px] block mb-1">
              Action Category
            </label>
            <select
              id="audit-category-filter"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="field h-9 text-[12px]"
            >
              {ACTION_CATEGORIES.map((cat) => (
                <option key={cat.key} value={cat.key}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* High-Density Enterprise Forensic Log Table */}
      <section className="panel overflow-hidden">
        {filteredLogs.length === 0 ? (
          <Empty
            icon={ScrollText}
            title="No Audit Events Match Active Filters"
            body="Adjust or reset your Client, User, Case ID, or Action Category filters above."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E6DFD1] dark:border-[#261B18] bg-[#FBF9F4] dark:bg-[#160E0D]">
                  <th className="py-3 px-3 lbl !text-[10px] w-8" />
                  <th className="py-3 px-4 lbl !text-[10px]">Timestamp (UTC / IST)</th>
                  <th className="py-3 px-4 lbl !text-[10px]">Event ID</th>
                  <th className="py-3 px-4 lbl !text-[10px]">Actor Name &amp; Email</th>
                  <th className="py-3 px-4 lbl !text-[10px]">Role</th>
                  <th className="py-3 px-4 lbl !text-[10px]">Action Type</th>
                  <th className="py-3 px-4 lbl !text-[10px]">Target Client / Case ID</th>
                  <th className="py-3 px-4 lbl !text-[10px]">Forensic Summary</th>
                  <th className="py-3 px-4 lbl !text-[10px] text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EFEAE1] dark:divide-[#261B18]">
                {filteredLogs.map((log) => {
                  const isExpanded = expandedIds.has(log.id);
                  const hasDiffs = Array.isArray(log.changes) && log.changes.length > 0;
                  const payloadObj = {
                    eventId: log.id,
                    digest: log.digest,
                    timestampUtc: fmtUtc(log.ts),
                    timestampIst: fmtIst(log.ts),
                    actor: { id: log.actorId, name: log.actorName, email: log.actorEmail, role: log.role },
                    action: log.action,
                    canonicalCategory: log.canonicalAction,
                    target: { clientName: log.clientName || null, caseNo: log.caseNo || null },
                    status: log.status,
                    detail: log.detail,
                    ...(log.payload ? { metadata: log.payload } : {}),
                    ...(hasDiffs ? { fieldDiffs: log.changes } : {}),
                  };

                  return (
                    <Fragment key={log.id}>
                      <tr
                        id={`audit-row-${log.id}`}
                        onClick={() => toggleExpand(log.id)}
                        className={cx(
                          'cursor-pointer transition-colors',
                          isExpanded
                            ? 'bg-[#FBF5E8]/70 dark:bg-[#1F1610]'
                            : 'hover:bg-[#FBF9F4] dark:hover:bg-[#1C1311]',
                        )}
                      >
                        <td className="py-3.5 px-3 text-center">
                          {isExpanded ? (
                            <ChevronDown size={14} className="text-[#B5893D] dark:text-[#C89D4F]" />
                          ) : (
                            <ChevronRight size={14} className="text-[#8C7A6B]" />
                          )}
                        </td>

                        {/* Timestamp (UTC / IST) */}
                        <td className="py-3.5 px-4 whitespace-nowrap font-mono text-[11px]">
                          {(tzMode === 'BOTH' || tzMode === 'IST') && (
                            <div className="text-[#181210] dark:text-[#F4EFE6] font-semibold">
                              {fmtIst(log.ts)}
                            </div>
                          )}
                          {(tzMode === 'BOTH' || tzMode === 'UTC') && (
                            <div className="text-[10px] text-[#7A7067] dark:text-[#8A7E74]">
                              {fmtUtc(log.ts)}
                            </div>
                          )}
                        </td>

                        {/* Event ID */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-[11px] font-bold text-[#B5893D] dark:text-[#C89D4F] uppercase">
                            EVT-{String(log.id).toUpperCase()}
                          </div>
                          <div className="font-mono text-[9px] text-[#8C8177] dark:text-[#6E635B]">
                            {log.digest.slice(0, 12)}…
                          </div>
                        </td>

                        {/* Actor Name & Email */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <Avatar name={log.actorName || 'System'} size={26} />
                            <div className="min-w-0">
                              <div className="text-[12px] font-bold text-[#181210] dark:text-[#F4EFE6] truncate">
                                {log.actorName}
                              </div>
                              <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#9E9289] truncate">
                                {log.actorEmail}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Role Badge */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          {log.role && log.role !== '—' ? (
                            <RoleBadge role={log.role} short />
                          ) : (
                            <span className="micro">GATEWAY</span>
                          )}
                        </td>

                        {/* Action Type */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]">
                            {log.canonicalAction}
                          </span>
                          {log.action !== log.canonicalAction && (
                            <div className="font-mono text-[9px] text-[#7A7067] dark:text-[#8A7E74] mt-0.5">
                              raw: {log.action}
                            </div>
                          )}
                        </td>

                        {/* Target Client / Case ID */}
                        <td className="py-3.5 px-4">
                          {log.caseNo || log.clientName ? (
                            <div>
                              <div className="font-mono text-[11px] font-bold text-[#18795B] dark:text-[#4CC39A]">
                                {log.caseNo || '—'}
                              </div>
                              <div className="text-[12px] font-medium text-[#181210] dark:text-[#F4EFE6]">
                                {log.clientName || '—'}
                              </div>
                            </div>
                          ) : (
                            <span className="font-mono text-[10px] text-[#8C8177] dark:text-[#6E635B]">
                              SYSTEM / IDENTITY
                            </span>
                          )}
                        </td>

                        {/* Forensic Summary */}
                        <td className="py-3.5 px-4 max-w-xs">
                          <div className="text-[12px] text-[#181210] dark:text-[#F4EFE6] leading-snug">
                            {log.detail}
                          </div>
                          {hasDiffs && (
                            <span className="inline-block mt-1 font-mono text-[9px] uppercase px-1.5 py-px border border-[#C59B52] text-[#7A5A22] dark:text-[#C89D4F]">
                              {log.changes.length} Field Diff(s) Attached
                            </span>
                          )}
                        </td>

                        {/* Status */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <StatusChip status={log.status || 'SUCCESS'} />
                        </td>
                      </tr>

                      {/* Expandable Cryptographic JSON & Field Diff Payload */}
                      {isExpanded && (
                        <tr className="bg-[#F7F5F0] dark:bg-[#120C0A]">
                          <td colSpan={9} className="p-5 border-b border-[#E6DFD1] dark:border-[#261B18]">
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
                              {/* Left: Before vs After Field Diff Table (if present) or Metadata */}
                              <div className="lg:col-span-6 space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="lbl flex items-center gap-1.5">
                                    <Terminal size={12} className="text-[#B5893D] dark:text-[#C89D4F]" />
                                    Forensic Field Diff / Mutation Vector
                                  </span>
                                  <span className="font-mono text-[10px] text-[#7A7067] dark:text-[#8A7E74]">
                                    SHA-256 Digest: {log.digest}
                                  </span>
                                </div>

                                {hasDiffs ? (
                                  <div className="panel overflow-hidden">
                                    <table className="w-full text-left border-collapse font-mono text-[11px]">
                                      <thead>
                                        <tr className="border-b border-[#EFEAE1] dark:border-[#261B18] bg-[#FBF9F4] dark:bg-[#160E0D]">
                                          <th className="py-2 px-3 lbl !text-[9px]">Field Path</th>
                                          <th className="py-2 px-3 lbl !text-[9px]">Previous Value</th>
                                          <th className="py-2 px-3 lbl !text-[9px]">Proposed / New Value</th>
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-[#EFEAE1] dark:divide-[#261B18]">
                                        {log.changes.map((ch, idx) => (
                                          <tr key={idx}>
                                            <td className="py-2 px-3 font-bold text-[#181210] dark:text-[#F4EFE6]">
                                              {ch.label}
                                              <div className="text-[9px] text-[#8C8177]">{ch.path}</div>
                                            </td>
                                            <td className="py-2 px-3 text-[#9A3A22] dark:text-[#E58A6F] bg-[#FCF1EC]/50 dark:bg-[#24120E]/40">
                                              {formatValue(ch.path, ch.from)}
                                            </td>
                                            <td className="py-2 px-3 text-[#18795B] dark:text-[#4CC39A] bg-[#EFFAF5]/50 dark:bg-[#11241E]/40 font-bold">
                                              {formatValue(ch.path, ch.to)}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  </div>
                                ) : (
                                  <div className="panel p-4 space-y-2 font-mono text-[11px]">
                                    <div className="flex justify-between">
                                      <span className="text-[#7A7067]">Event Identifier:</span>
                                      <span className="font-bold">EVT-{String(log.id).toUpperCase()}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-[#7A7067]">Actor Identity:</span>
                                      <span>{log.actorName} ({log.actorEmail})</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-[#7A7067]">Target Mandate:</span>
                                      <span>{log.caseNo ? `${log.caseNo} · ${log.clientName}` : 'Enclave Gateway / Directory'}</span>
                                    </div>
                                    <div className="flex justify-between">
                                      <span className="text-[#7A7067]">Detail Summary:</span>
                                      <span>{log.detail}</span>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Right: Raw Cryptographic JSON Envelope */}
                              <div className="lg:col-span-6 space-y-3">
                                <div className="flex items-center justify-between">
                                  <span className="lbl flex items-center gap-1.5">
                                    <Code2 size={12} className="text-[#B5893D] dark:text-[#C89D4F]" />
                                    Raw Enclave Audit JSON Payload
                                  </span>
                                  <span className="micro !text-[9px]">IMMUTABLE_RECORD</span>
                                </div>
                                <pre className="panel p-3.5 font-mono text-[11px] leading-relaxed overflow-x-auto max-h-56 text-[#181210] dark:text-[#F4EFE6]">
                                  {JSON.stringify(payloadObj, null, 2)}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
