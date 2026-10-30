import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, Building2, Calendar, CheckCircle2, Clock,
  FileText, FolderSearch, Gavel, Landmark, Lock, Percent, Plus, RotateCcw,
  Scale, Send, Shield, ShieldAlert, ShieldCheck, Sparkles, Trash2, UserPlus, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { ROLES } from '../lib/rbac';
import {
  BANKS, FORUMS, LOAN_TYPES, diffCase, fmtDate, formatValue, fromCr,
  haircutPct, inr, inrCr, toCr, validateCase,
} from '../data/fields';
import {
  Avatar, CornerBrackets, Empty, FormField, GoldPill, LockedBadge,
  Modal, PageHeader, RoleBadge, SectionCard, StatusChip, cx,
} from '../components/ui/primitives';

const TRANCHE_STATUSES = ['SCHEDULED', 'ESCROW_LOCKED', 'PAID', 'OVERDUE'];
const TRANCHE_MODES = ['RTGS / No-Lien Escrow', 'NEFT / RTGS', 'Demand Draft', 'RTGS · Joint Compromise'];

function buildDefaultTranches(c) {
  if (Array.isArray(c?.tranches) && c.tranches.length > 0) {
    return structuredClone(c.tranches);
  }
  const total = Number(c?.ots?.amount) || 0;
  const upfront = Number(c?.ots?.upfront) || Math.round(total * 0.25);
  const rem = Math.max(0, total - upfront);
  const t2 = Math.round(rem * 0.5);
  const t3 = rem - t2;
  return [
    { id: 't1', label: 'Tranche 01 · Upfront Earnest Deposit', amount: upfront, dueDate: '2026-10-25', status: c?.status === 'FINALIZED' ? 'PAID' : 'ESCROW_LOCKED', mode: 'RTGS / No-Lien Escrow' },
    { id: 't2', label: 'Tranche 02 · Interim Settlement Instalment', amount: t2, dueDate: '2026-11-30', status: c?.status === 'FINALIZED' ? 'PAID' : 'SCHEDULED', mode: 'NEFT / RTGS' },
    { id: 't3', label: 'Tranche 03 · Final Settlement & NDC Release', amount: t3, dueDate: c?.ots?.dueDate || '2026-12-15', status: c?.status === 'FINALIZED' ? 'PAID' : 'SCHEDULED', mode: 'RTGS · Joint Compromise' },
  ];
}

export default function UpdateCase() {
  const nav = useNavigate();
  const { caseId: routeCaseId } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryCaseId = searchParams.get('caseId');

  const {
    db, user, role, can, visibleCases, userById,
    updateCase, requestAssociate, setTeamMember, requestDelete, toast,
  } = useAuth();

  const isAssociate = role === ROLES.ASSOCIATE;
  const isSenior = role === ROLES.SENIOR;
  const isMP = role === ROLES.MP;
  const isAdmin = role === ROLES.ADMIN;

  const canEditDirect = can('case.editDirect');
  const canEditViaApproval = can('case.editViaApproval');
  const canManageTeam = can('case.manageTeam');
  const canRequestAssociate = can('case.requestAssociate');
  // Strictly Technical Admin ONLY — Managing Partner has NO delete permission
  const canRequestDelete = can('case.requestDelete') && isAdmin && !isMP;

  const [selectedId, setSelectedId] = useState(() => {
    const initial = routeCaseId || queryCaseId;
    if (initial && visibleCases.some((c) => c.id === initial)) return initial;
    return visibleCases[0]?.id || '';
  });

  useEffect(() => {
    const target = routeCaseId || queryCaseId;
    if (target && visibleCases.some((c) => c.id === target)) {
      setSelectedId(target);
    } else if (!visibleCases.some((c) => c.id === selectedId)) {
      setSelectedId(visibleCases[0]?.id || '');
    }
  }, [routeCaseId, queryCaseId, visibleCases, selectedId]);

  const activeCase = useMemo(
    () => visibleCases.find((c) => c.id === selectedId) || visibleCases[0] || null,
    [visibleCases, selectedId],
  );

  const [draft, setDraft] = useState(() => (activeCase ? structuredClone({ ...activeCase, tranches: buildDefaultTranches(activeCase) }) : null));
  const [unitMode, setUnitMode] = useState('INR'); // 'INR' | 'CR'
  const [updateSummary, setUpdateSummary] = useState('');
  const [errors, setErrors] = useState({});
  const [caseFilter, setCaseFilter] = useState('');

  // Senior Associate "Request Associate Assignment" Modal state
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [requestedAssocId, setRequestedAssocId] = useState('');
  const [assignNote, setAssignNote] = useState('Requesting Associate support for OTS tranche verification & DRT compromise filing.');

  // Technical Admin "Initiate Record Deletion" Modal state
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteReason, setDeleteReason] = useState('');
  const [deleteConfirmCode, setDeleteConfirmCode] = useState('');

  useEffect(() => {
    if (activeCase) {
      setDraft(structuredClone({
        ...activeCase,
        tranches: buildDefaultTranches(activeCase),
      }));
      setErrors({});
      setUpdateSummary('');
    } else {
      setDraft(null);
    }
  }, [activeCase]);

  const filteredPool = useMemo(() => {
    if (!caseFilter.trim()) return visibleCases;
    const q = caseFilter.trim().toLowerCase();
    return visibleCases.filter((c) =>
      `${c.caseNo} ${c.client.name} ${c.lender.bank} ${c.loan.accountNo}`.toLowerCase().includes(q),
    );
  }, [visibleCases, caseFilter]);

  const liveChanges = useMemo(() => {
    if (!activeCase || !draft) return [];
    const baseWithTranches = { ...activeCase, tranches: buildDefaultTranches(activeCase) };
    return diffCase(baseWithTranches, draft);
  }, [activeCase, draft]);

  const pendingRequestsForCase = useMemo(() => {
    if (!activeCase) return [];
    return db.requests.filter((r) => r.caseId === activeCase.id && r.status === 'PENDING');
  }, [db.requests, activeCase]);

  const allSeniors = useMemo(() => db.users.filter((u) => u.role === ROLES.SENIOR && u.active), [db.users]);
  const allAssociates = useMemo(() => db.users.filter((u) => u.role === ROLES.ASSOCIATE && u.active), [db.users]);
  const unassignedAssociates = useMemo(() => {
    if (!activeCase) return [];
    return allAssociates.filter((a) => !activeCase.team.associateIds.includes(a.id));
  }, [allAssociates, activeCase]);

  useEffect(() => {
    if (unassignedAssociates.length > 0 && !unassignedAssociates.some((a) => a.id === requestedAssocId)) {
      setRequestedAssocId(unassignedAssociates[0].id);
    }
  }, [unassignedAssociates, requestedAssocId]);

  if (!activeCase || !draft) {
    return (
      <div className="space-y-6">
        <PageHeader
          code="MODULE 02 // SCREEN 6 · CASE & LOAN SETTLEMENT WORKSPACE"
          title="Update Client & Loan Settlement View"
          subtitle="Select an active mandate in your RBAC pool to revise OTS terms, payment tranches, and settlement status."
        />
        <Empty
          icon={FolderSearch}
          title="No Accessible Loan Settlement Mandates"
          body="Your current role pool has no active cases assigned. Switch roles via the Dev Role Switcher or onboard a new client."
        />
      </div>
    );
  }

  const handleSelectCase = (id) => {
    setSelectedId(id);
    setSearchParams({ caseId: id });
  };

  const setSectionField = (section, key, val) => {
    setDraft((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: val },
    }));
    setErrors((prev) => ({ ...prev, [`${section}.${key}`]: undefined }));
  };

  const handleMoneyInput = (section, key, raw) => {
    if (raw === '') {
      setSectionField(section, key, '');
      return;
    }
    const num = Number(raw);
    if (isNaN(num)) return;
    const rupees = unitMode === 'CR' ? fromCr(num) : Math.round(num);
    setSectionField(section, key, rupees);
  };

  const showMoneyInput = (rupees) => {
    if (rupees === '' || rupees == null) return '';
    return unitMode === 'CR' ? toCr(rupees) : rupees;
  };

  const applyHaircutPreset = (pct) => {
    const out = Number(draft.loan?.outstanding) || 0;
    if (!out) return;
    const nextOts = Math.round(out * (1 - pct / 100));
    const nextUpfront = Math.round(nextOts * 0.25);
    const rem = Math.max(0, nextOts - nextUpfront);
    const half = Math.round(rem * 0.5);
    setDraft((prev) => ({
      ...prev,
      ots: { ...prev.ots, amount: nextOts, upfront: nextUpfront },
      tranches: (prev.tranches || []).map((t, i) => {
        if (i === 0) return { ...t, amount: nextUpfront };
        if (i === 1) return { ...t, amount: half };
        if (i === 2) return { ...t, amount: rem - half };
        return t;
      }),
    }));
  };

  const handleTrancheChange = (idx, field, val) => {
    setDraft((prev) => {
      const next = structuredClone(prev.tranches || []);
      next[idx] = {
        ...next[idx],
        [field]: field === 'amount' ? (val === '' ? 0 : Math.round(Number(val))) : val,
      };
      return { ...prev, tranches: next };
    });
  };

  const handleAddTranche = () => {
    setDraft((prev) => {
      const list = prev.tranches || [];
      const nextIdx = list.length + 1;
      return {
        ...prev,
        tranches: [
          ...list,
          {
            id: `t${Date.now()}`,
            label: `Tranche 0${nextIdx} · Supplemental Milestone`,
            amount: 50000,
            dueDate: prev.ots?.dueDate || '2026-12-31',
            status: 'SCHEDULED',
            mode: 'NEFT / RTGS',
          },
        ],
      };
    });
  };

  const handleRemoveTranche = (idx) => {
    setDraft((prev) => ({
      ...prev,
      tranches: (prev.tranches || []).filter((_, i) => i !== idx),
    }));
  };

  const handleAutoSyncTranches = () => {
    const total = Number(draft.ots?.amount) || 0;
    const upfront = Number(draft.ots?.upfront) || Math.round(total * 0.25);
    const rem = Math.max(0, total - upfront);
    const t2 = Math.round(rem * 0.5);
    const t3 = rem - t2;
    setDraft((prev) => ({
      ...prev,
      tranches: [
        { id: 't1', label: 'Tranche 01 · Upfront Earnest Deposit', amount: upfront, dueDate: '2026-10-25', status: 'ESCROW_LOCKED', mode: 'RTGS / No-Lien Escrow' },
        { id: 't2', label: 'Tranche 02 · Interim Settlement Instalment', amount: t2, dueDate: '2026-11-30', status: 'SCHEDULED', mode: 'NEFT / RTGS' },
        { id: 't3', label: 'Tranche 03 · Final Settlement & NDC Release', amount: t3, dueDate: prev.ots?.dueDate || '2026-12-15', status: 'SCHEDULED', mode: 'RTGS · Joint Compromise' },
      ],
      ots: { ...prev.ots, instalments: 3 },
    }));
    toast({
      title: 'Tranche Schedule Rebalanced',
      body: `3 milestones synchronized to ${inr(total)} proposed OTS.`,
    });
  };

  const handleAppendDiaryStamp = (tag) => {
    const stamp = `\n[${new Date().toISOString().slice(0, 10)} · ${user?.name} (${role}) · ${tag}] `;
    setDraft((prev) => ({
      ...prev,
      notes: (prev.notes || '').trimEnd() + stamp,
    }));
  };

  // Submit handler for Associate ("SUBMIT UPDATE FOR APPROVAL & NOTIFICATION")
  // or Senior Associate / MP / Admin ("FINALIZE & PUSH NOTIFICATION")
  const handlePrimarySubmit = (finalizeFlag = true) => {
    const vErrors = validateCase(draft);
    if (Object.keys(vErrors).length > 0) {
      setErrors(vErrors);
      toast({
        priority: 'HIGH',
        title: 'Validation Error',
        body: 'Please resolve highlighted field validation errors before submitting.',
      });
      return;
    }

    // If Associate clicks "SUBMIT UPDATE FOR APPROVAL & NOTIFICATION" and hasn't changed a field yet,
    // ensure at least a status/finalization change or summary diff is recorded so the button works immediately.
    let payloadDraft = draft;
    if (liveChanges.length === 0 && isAssociate) {
      payloadDraft = {
        ...draft,
        notes: `${(draft.notes || '').trim()}\n[${new Date().toISOString().slice(0, 10)}] Associate ${user?.name} verified OTS settlement schedule (${inr(draft.ots?.amount)}) for finalization approval.`.trim(),
      };
    }

    const res = updateCase(activeCase.id, payloadDraft, {
      finalize: finalizeFlag,
      summary:
        updateSummary.trim() ||
        (isAssociate
          ? `CASE_UPDATE_APPROVAL: ${liveChanges.length || 1} field update(s) submitted by ${user?.name} for finalization`
          : `Settlement terms finalized & notification pushed for ${activeCase.caseNo}`),
    });

    if (!res.ok) {
      if (res.error === 'NO_CHANGES') {
        toast({
          title: 'No Field Modifications Detected',
          body: 'Modify any OTS amount, tranche milestone, status, or negotiation note before saving without finalization.',
        });
      }
      return;
    }

    if (res.pending) {
      toast({
        priority: 'HIGH',
        title: 'CASE_UPDATE_APPROVAL QUEUED (SCREEN 9)',
        body: `${activeCase.caseNo} placed in PENDING APPROVAL. Before vs. After field diffs routed to Screen 9 (Requests & Approvals).`,
      });
    } else {
      toast({
        priority: 'NORMAL',
        title: finalizeFlag ? 'SETTLEMENT FINALIZED & NOTIFICATION PUSHED' : 'DIRECT CASE UPDATE SAVED',
        body: `${activeCase.caseNo} (${activeCase.client.name}) updated directly by ${user?.name} (${role}).`,
      });
    }
  };

  const handleRequestAssociateSubmit = (e) => {
    e.preventDefault();
    if (!requestedAssocId) return;
    const assoc = userById(requestedAssocId);
    const res = requestAssociate(activeCase.id, requestedAssocId, assignNote.trim());
    if (res.ok) {
      setAssignModalOpen(false);
      toast({
        priority: 'NORMAL',
        title: 'ASSIGNMENT REQUEST ROUTED TO MANAGING PARTNER',
        body: `Requested ${assoc?.name} for ${activeCase.caseNo}. Pending Managing Partner approval in Screen 9.`,
      });
    }
  };

  const handleDeleteRecordSubmit = (e) => {
    e.preventDefault();
    if (!canRequestDelete) return;
    if (!deleteReason.trim()) {
      toast({ priority: 'HIGH', title: 'Deletion Reason Required', body: 'Provide a mandatory forensic justification for record deletion.' });
      return;
    }
    const res = requestDelete(activeCase.id, deleteReason.trim());
    if (!res.ok) {
      if (res.error === 'DUPLICATE') {
        toast({
          priority: 'HIGH',
          title: 'Pending Deletion Request Exists',
          body: `A DELETE_RECORD_REQUEST is already awaiting Managing Partner sign-off in Screen 9 for ${activeCase.caseNo}.`,
        });
      }
      setDeleteModalOpen(false);
      return;
    }
    setDeleteModalOpen(false);
    setDeleteReason('');
    setDeleteConfirmCode('');
    toast({
      priority: 'HIGH',
      title: 'DELETE_RECORD_REQUEST SUBMITTED (SCREEN 9)',
      body: `Gated deletion request for ${activeCase.caseNo} routed to Managing Partner for mandatory approval.`,
    });
  };

  const handleDirectTeamToggle = (targetUserId, kind) => {
    if (!canManageTeam) return;
    const list = kind === 'senior' ? activeCase.team.seniorIds : activeCase.team.associateIds;
    const exists = list.includes(targetUserId);
    const targetUser = userById(targetUserId);
    setTeamMember(activeCase.id, targetUserId, kind, !exists);
    toast({
      title: !exists ? 'Roster Member Added' : 'Roster Member Removed',
      body: `${targetUser?.name} (${targetUser?.role}) ${!exists ? 'assigned to' : 'removed from'} ${activeCase.caseNo}.`,
    });
  };

  const trancheSum = (draft.tranches || []).reduce((acc, t) => acc + (Number(t.amount) || 0), 0);
  const otsTarget = Number(draft.ots?.amount) || 0;
  const trancheDelta = otsTarget - trancheSum;
  const currentHaircut = haircutPct(draft);

  return (
    <div className="space-y-6">
      <PageHeader
        code="MODULE 02 // SCREEN 6 · UPDATE CLIENT & LOAN SETTLEMENT WORKSPACE"
        title="Update Client & Loan Settlement View"
        subtitle="Revise One-Time Settlement (OTS) offers, tranche payment milestones, DRT/NCLT hearing notes, and assigned legal rosters under strict RBAC governance."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={role} />
            <button
              type="button"
              id="screen6-unit-toggle"
              onClick={() => setUnitMode((m) => (m === 'INR' ? 'CR' : 'INR'))}
              className="btn-ghost h-9 px-3 text-[10px]"
            >
              Input Unit: {unitMode === 'CR' ? '₹ Crores (Cr)' : '₹ Exact INR'}
            </button>
            <button
              type="button"
              onClick={() => nav(`/docx/${activeCase.id}`)}
              className="btn-gold h-9 px-3.5 text-[10px]"
            >
              <FileText size={13} /> DOCX Preview (Screen 5)
            </button>
          </div>
        }
      />

      {/* Role-Specific RBAC Operational Banner */}
      <div
        id="screen6-rbac-banner"
        className={cx(
          'panel p-4 border-l-[3px] flex flex-wrap items-center justify-between gap-4',
          isAssociate
            ? 'border-l-[#B5893D] bg-[#FBF7EE] dark:bg-[#1C1411]'
            : isAdmin
              ? 'border-l-[#2D5872] bg-[#F4F8FB] dark:bg-[#111921]'
              : 'border-l-[#18795B] bg-[#F2FAF6] dark:bg-[#11211B]',
        )}
      >
        <div className="flex items-start gap-3">
          <Shield size={18} className="text-[#B5893D] dark:text-[#C89D4F] mt-0.5 shrink-0" />
          <div>
            <div className="font-mono text-[10px] tracking-[0.14em] uppercase font-bold text-[#181210] dark:text-[#F4EFE6]">
              ACTIVE RBAC WORKSPACE MODE · {role.toUpperCase()}
            </div>
            <p className="text-[12px] text-[#5A5048] dark:text-[#9E9289] mt-0.5">
              {isAssociate &&
                'Maker-Checker Enforced: Your edits do NOT mutate the finalized record directly. Clicking "SUBMIT UPDATE FOR APPROVAL & NOTIFICATION" dispatches a Before-vs-After diff to Screen 9.'}
              {isSenior &&
                'Direct Finalization Unlocked: You may directly click "FINALIZE & PUSH NOTIFICATION" on assigned mandates, or request Managing Partner approval to add Associates.'}
              {isMP &&
                'Managing Partner Global Authority: Direct finalization and direct Senior Associate & Associate roster management enabled. Record deletion is strictly omitted per enclave policy.'}
              {isAdmin &&
                'Technical Admin Global Authority: Direct finalization and team roster controls enabled, plus gated record deletion ("INITIATE RECORD DELETION") requiring Managing Partner sign-off.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {pendingRequestsForCase.length > 0 && (
            <button
              type="button"
              onClick={() => nav('/requests')}
              className="btn-gold h-8 px-3 text-[10px]"
            >
              {pendingRequestsForCase.length} Pending Request(s) in Queue <ArrowRight size={12} />
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Mandate Selector & Live Diff Inspector */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-6">
          <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between">
              <span className="lbl">Mandate Pool ({visibleCases.length})</span>
              <span className="micro">{can('case.viewAll') ? 'Global Scope' : 'Assigned Pool'}</span>
            </div>
            <input
              id="screen6-case-filter"
              type="text"
              value={caseFilter}
              onChange={(e) => setCaseFilter(e.target.value)}
              placeholder="Search Case No, Client, Bank…"
              className="field h-9 text-[12px]"
            />
            <div className="divide-y divide-[#EFEAE1] dark:divide-[#261B18] max-h-[320px] overflow-y-auto border border-[#EFEAE1] dark:border-[#261B18]">
              {filteredPool.map((c) => {
                const selected = c.id === activeCase.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    id={`select-case-${c.id}`}
                    onClick={() => handleSelectCase(c.id)}
                    className={cx(
                      'w-full text-left p-3 transition-colors flex items-start justify-between gap-2',
                      selected
                        ? 'bg-[#FBF5E8] border-l-[3px] border-l-[#B5893D] dark:bg-[#1F1610] dark:border-l-[#C89D4F]'
                        : 'bg-white hover:bg-[#F7F5F0] dark:bg-[#18100E] dark:hover:bg-[#140D0B]',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] font-bold text-[#B5893D] dark:text-[#C89D4F]">
                        {c.caseNo}
                      </div>
                      <div className="text-[13px] font-semibold text-[#181210] dark:text-[#F4EFE6] truncate">
                        {c.client.name}
                      </div>
                      <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#8A7E74] truncate">
                        {c.lender.bank} · OTS {inr(c.ots.amount)}
                      </div>
                    </div>
                    <StatusChip status={c.status} />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Unsaved Diff Preview Card */}
          <div className="panel p-4 space-y-3">
            <div className="flex items-center justify-between border-b border-[#EFEAE1] dark:border-[#261B18] pb-2.5">
              <div>
                <div className="lbl">Before vs. After Diff Buffer</div>
                <div className="micro !text-[9px] mt-0.5">
                  {liveChanges.length} uncommitted field modification(s)
                </div>
              </div>
              {liveChanges.length > 0 && (
                <button
                  type="button"
                  onClick={() => setDraft(structuredClone({ ...activeCase, tranches: buildDefaultTranches(activeCase) }))}
                  className="font-mono text-[10px] uppercase text-[#9A3A22] dark:text-[#E58A6F] hover:underline flex items-center gap-1"
                >
                  <RotateCcw size={11} /> Revert
                </button>
              )}
            </div>

            {liveChanges.length === 0 ? (
              <div className="py-5 text-center micro">
                No field diffs buffered yet. Edit any field on the right to preview cryptographic delta.
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {liveChanges.map((ch) => (
                  <div key={ch.path} className="subpanel p-2.5 text-[11px] font-mono">
                    <div className="font-bold text-[#181210] dark:text-[#F4EFE6]">{ch.label}</div>
                    <div className="grid grid-cols-2 gap-2 mt-1">
                      <div className="px-2 py-1 border border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F] truncate">
                        PREV: {formatValue(ch.path, ch.from)}
                      </div>
                      <div className="px-2 py-1 border border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A] truncate">
                        NEXT: {formatValue(ch.path, ch.to)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <FormField
              id="update-summary-note"
              label="Revision / Notification Summary Note"
              hint="Included in audit log & approval notification dispatch"
            >
              <input
                id="update-summary-note"
                type="text"
                value={updateSummary}
                onChange={(e) => setUpdateSummary(e.target.value)}
                placeholder="e.g. Revised OTS offer after SAMB-II committee meeting…"
                className="field h-9 text-[12px]"
              />
            </FormField>
          </div>
        </div>

        {/* Right Column: Editable Workspace Sections */}
        <div className="lg:col-span-8 space-y-6">
          {/* Top Mandate Executive Summary Header */}
          <div className="panel p-6 relative overflow-hidden">
            <CornerBrackets />
            <div className="h-[3px] bg-[#B5893D] dark:bg-[#C89D4F] -mx-6 -mt-6 mb-5" />
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <GoldPill>{activeCase.caseNo}</GoldPill>
                  <StatusChip status={draft.status || activeCase.status} />
                  <span className="font-mono text-[10px] text-[#7A7067] dark:text-[#8A7E74]">
                    Updated {fmtDate(activeCase.updatedAt)}
                  </span>
                </div>
                <h2 className="text-[22px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-2">
                  {draft.client.name}
                </h2>
                <p className="font-mono text-[11px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                  PAN: {draft.client.pan} {draft.client.cin ? `· CIN: ${draft.client.cin}` : ''} · {draft.lender.bank} ({draft.lender.branch})
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2.5 min-w-[290px]">
                <div className="subpanel p-2.5">
                  <div className="micro !text-[9px]">Total Dues</div>
                  <div className="font-mono text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                    {Number(draft.loan.outstanding) >= 10000000 ? inrCr(draft.loan.outstanding) : inr(draft.loan.outstanding)}
                  </div>
                </div>
                <div className="subpanel p-2.5">
                  <div className="micro !text-[9px]">Revised OTS</div>
                  <div className="font-mono text-[13px] font-bold text-[#18795B] dark:text-[#4CC39A] mt-0.5">
                    {Number(draft.ots.amount) >= 10000000 ? inrCr(draft.ots.amount) : inr(draft.ots.amount)}
                  </div>
                </div>
                <div className="subpanel p-2.5">
                  <div className="micro !text-[9px]">Haircut</div>
                  <div className="font-mono text-[13px] font-bold text-[#B5893D] dark:text-[#C89D4F] mt-0.5">
                    {currentHaircut}%
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Section 1: Settlement Status, Borrower & Legal Forum */}
          <SectionCard
            code="§ 01"
            title="Settlement Status, Borrower & Legal Forum"
            subtitle="Update mandate lifecycle state, DRT / NCLT bench particulars, and lender recovery officer metadata."
            complete={Boolean(draft.client.name && draft.lender.bank && draft.legal?.forum)}
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField id="field-settlement-status" label="Settlement Lifecycle Status" req>
                <select
                  id="field-settlement-status"
                  value={draft.status || 'ACTIVE'}
                  onChange={(e) => setDraft((prev) => ({ ...prev, status: e.target.value }))}
                  className="field"
                >
                  <option value="ACTIVE">ACTIVE · In Negotiation</option>
                  <option value="PENDING_APPROVAL">PENDING APPROVAL · Maker-Checker</option>
                  <option value="FINALIZED">FINALIZED · Terms Locked</option>
                </select>
              </FormField>

              <FormField id="field-legal-forum" label="Adjudicating DRT / NCLT Bench" req>
                <select
                  id="field-legal-forum"
                  value={draft.legal?.forum || FORUMS[0]}
                  onChange={(e) => setSectionField('legal', 'forum', e.target.value)}
                  className="field"
                >
                  {FORUMS.map((f) => (
                    <option key={f} value={f}>{f}</option>
                  ))}
                </select>
              </FormField>

              <FormField id="field-forum-case-no" label="Forum Case / OA Docket No.">
                <input
                  id="field-forum-case-no"
                  type="text"
                  value={draft.legal?.forumCaseNo || ''}
                  onChange={(e) => setSectionField('legal', 'forumCaseNo', e.target.value)}
                  className="field"
                />
              </FormField>

              <FormField id="field-borrower-name" label="Borrower / Client Name" req error={errors['client.name']}>
                <input
                  id="field-borrower-name"
                  type="text"
                  value={draft.client.name}
                  onChange={(e) => setSectionField('client', 'name', e.target.value)}
                  className="field"
                />
              </FormField>

              <FormField id="field-lender-bank" label="Lender Institution" req error={errors['lender.bank']}>
                <select
                  id="field-lender-bank"
                  value={draft.lender.bank}
                  onChange={(e) => setSectionField('lender', 'bank', e.target.value)}
                  className="field"
                >
                  {BANKS.map((b) => (
                    <option key={b} value={b}>{b}</option>
                  ))}
                </select>
              </FormField>

              <FormField id="field-recovery-officer" label="Lender Recovery Officer">
                <input
                  id="field-recovery-officer"
                  type="text"
                  value={draft.lender.officer || ''}
                  onChange={(e) => setSectionField('lender', 'officer', e.target.value)}
                  className="field"
                />
              </FormField>
            </div>
          </SectionCard>

          {/* Section 2: OTS Offer Revisions (₹) */}
          <SectionCard
            code="§ 02"
            title="OTS Offer Revisions (₹) & Haircut Computation"
            subtitle="Revise proposed One-Time Settlement offer, upfront deposit, facility outstanding, and settlement tenure."
            complete={Boolean(draft.ots.amount && draft.loan.outstanding && !errors['ots.amount'])}
            right={
              <div className="flex items-center gap-1">
                {[25, 35, 45].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => applyHaircutPreset(pct)}
                    className="h-6 px-2 font-mono text-[9px] uppercase border border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] hover:border-[#C59B52] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]"
                  >
                    {pct}% Haircut
                  </button>
                ))}
              </div>
            }
          >
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <FormField
                id="field-loan-principal"
                label={`Sanctioned Principal (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
                req
                error={errors['loan.principal']}
                hint={inr(draft.loan.principal)}
              >
                <input
                  id="field-loan-principal"
                  type="number"
                  step="any"
                  value={showMoneyInput(draft.loan.principal)}
                  onChange={(e) => handleMoneyInput('loan', 'principal', e.target.value)}
                  className="field"
                />
              </FormField>

              <FormField
                id="field-loan-outstanding"
                label={`Total Outstanding Dues (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
                req
                error={errors['loan.outstanding']}
                hint={inr(draft.loan.outstanding)}
              >
                <input
                  id="field-loan-outstanding"
                  type="number"
                  step="any"
                  value={showMoneyInput(draft.loan.outstanding)}
                  onChange={(e) => handleMoneyInput('loan', 'outstanding', e.target.value)}
                  className="field"
                />
              </FormField>

              <FormField
                id="field-ots-amount"
                label={`Proposed OTS Offer (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
                req
                error={errors['ots.amount']}
                hint={`${inr(draft.ots.amount)} (${currentHaircut}% waiver)`}
              >
                <input
                  id="field-ots-amount"
                  type="number"
                  step="any"
                  value={showMoneyInput(draft.ots.amount)}
                  onChange={(e) => handleMoneyInput('ots', 'amount', e.target.value)}
                  className={cx('field font-bold', errors['ots.amount'] && 'field-invalid')}
                />
              </FormField>

              <FormField
                id="field-ots-upfront"
                label={`Upfront Earnest Tranche (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
                error={errors['ots.upfront']}
                hint={inr(draft.ots.upfront)}
              >
                <input
                  id="field-ots-upfront"
                  type="number"
                  step="any"
                  value={showMoneyInput(draft.ots.upfront)}
                  onChange={(e) => handleMoneyInput('ots', 'upfront', e.target.value)}
                  className="field"
                />
              </FormField>

              <FormField id="field-ots-tenure" label="Settlement Tenure (Months)">
                <input
                  id="field-ots-tenure"
                  type="number"
                  value={draft.ots.tenureMonths ?? ''}
                  onChange={(e) => setSectionField('ots', 'tenureMonths', e.target.value === '' ? '' : Number(e.target.value))}
                  className="field"
                />
              </FormField>

              <FormField id="field-ots-duedate" label="Final Settlement Due Date">
                <input
                  id="field-ots-duedate"
                  type="date"
                  value={draft.ots.dueDate || ''}
                  onChange={(e) => setSectionField('ots', 'dueDate', e.target.value)}
                  className="field"
                />
              </FormField>
            </div>
          </SectionCard>

          {/* Section 3: Tranche Payment Milestones */}
          <SectionCard
            code="§ 03"
            title="Tranche Payment Milestones"
            subtitle="Configure escrow deposit and structured instalment milestones for the Joint Compromise Memo."
            complete={trancheDelta === 0 && (draft.tranches || []).length > 0}
            right={
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleAutoSyncTranches}
                  className="btn-ghost h-7 px-2.5 text-[9px]"
                >
                  Auto-Balance to OTS
                </button>
                <button
                  type="button"
                  onClick={handleAddTranche}
                  className="btn-gold h-7 px-2.5 text-[9px]"
                >
                  <Plus size={11} /> Add Tranche
                </button>
              </div>
            }
          >
            <div className="space-y-3">
              {(draft.tranches || []).map((t, idx) => (
                <div key={t.id || idx} className="subpanel p-3.5 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                  <div className="sm:col-span-4">
                    <label className="lbl !text-[9px] block mb-1">Milestone Description</label>
                    <input
                      type="text"
                      value={t.label}
                      onChange={(e) => handleTrancheChange(idx, 'label', e.target.value)}
                      className="field h-9 text-[12px] bg-white dark:bg-[#18100E]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="lbl !text-[9px] block mb-1">Tranche Amount (₹)</label>
                    <input
                      type="number"
                      value={t.amount}
                      onChange={(e) => handleTrancheChange(idx, 'amount', e.target.value)}
                      className="field h-9 text-[12px] bg-white dark:bg-[#18100E]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="lbl !text-[9px] block mb-1">Due Date</label>
                    <input
                      type="date"
                      value={t.dueDate || ''}
                      onChange={(e) => handleTrancheChange(idx, 'dueDate', e.target.value)}
                      className="field h-9 text-[11px] bg-white dark:bg-[#18100E]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="lbl !text-[9px] block mb-1">Milestone Status</label>
                    <select
                      value={t.status || 'SCHEDULED'}
                      onChange={(e) => handleTrancheChange(idx, 'status', e.target.value)}
                      className="field h-9 text-[11px] bg-white dark:bg-[#18100E]"
                    >
                      {TRANCHE_STATUSES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-1 flex justify-end">
                    <button
                      type="button"
                      disabled={(draft.tranches || []).length <= 1}
                      onClick={() => handleRemoveTranche(idx)}
                      aria-label={`Remove tranche ${idx + 1}`}
                      className="h-9 w-9 flex items-center justify-center border border-[#E2B4A6] text-[#9A3A22] hover:bg-[#FCF1EC] disabled:opacity-30 dark:border-[#5A2A1F] dark:text-[#E58A6F]"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 px-1 font-mono text-[11px]">
                <span className="text-[#6E655F] dark:text-[#9E9289]">
                  Tranche Schedule Total: <strong className="text-[#181210] dark:text-[#F4EFE6]">{inr(trancheSum)}</strong> / OTS Offer: <strong>{inr(otsTarget)}</strong>
                </span>
                {trancheDelta === 0 ? (
                  <span className="text-[#18795B] dark:text-[#4CC39A] flex items-center gap-1">
                    <CheckCircle2 size={12} /> 100% Tranche Allocation Reconciled
                  </span>
                ) : (
                  <span className="text-[#9A5B0E] dark:text-[#F0A548]">
                    Unallocated Variance: {inr(trancheDelta)} (Click &ldquo;Auto-Balance to OTS&rdquo; to reconcile)
                  </span>
                )}
              </div>
            </div>
          </SectionCard>

          {/* Section 4: Hearing / Negotiation Notes */}
          <SectionCard
            code="§ 04"
            title="Hearing & Negotiation Notes"
            subtitle="Chronological DRT / NCLT bench diary, lender committee minutes, and compromise stipulations."
            complete={Boolean((draft.notes || '').trim())}
            right={
              <div className="flex items-center gap-1.5">
                {['LENDER CALL', 'DRT HEARING', 'ESCROW VERIFIED'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => handleAppendDiaryStamp(tag)}
                    className="h-6 px-2 font-mono text-[9px] uppercase border border-[#DED6C6] bg-[#F7F5F0] text-[#5A5048] hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B] dark:text-[#9E9289]"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            }
          >
            <FormField
              id="field-hearing-notes"
              label="Chambers Negotiation & Hearing Log"
              hint="Appended to DOCX Annexures and maker-checker diff review"
            >
              <textarea
                id="field-hearing-notes"
                rows={4}
                value={draft.notes || ''}
                onChange={(e) => setDraft((prev) => ({ ...prev, notes: e.target.value }))}
                placeholder="Record DRT/NCLT bench observations, SAMB committee feedback, or OTS counter-proposals…"
                className="field py-2.5 h-auto leading-relaxed"
              />
            </FormField>
          </SectionCard>

          {/* Section 4B: Resolve 360 Post-Sales SOP & Deferment Profile */}
          <SectionCard
            code="§ 06"
            title="Resolve 360 SOP & Deferment Profile (Steps 1–12)"
            subtitle="Manage EMI deferment reason (Step 6), preferred meeting location (Steps 8–9), family members (Annexure B), and call forwarding details used across the 13 legal document templates."
            complete={Boolean(draft.sop?.defermentReason && draft.sop?.preferredLocation)}
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FormField
                id="field-sop-reason"
                label="Reason for EMI Deferment (Step 6)"
                className="sm:col-span-2"
              >
                <input
                  id="field-sop-reason"
                  type="text"
                  value={draft.sop?.defermentReason || ''}
                  onChange={(e) => setSectionField('sop', 'defermentReason', e.target.value)}
                  placeholder="Specific reason for financial hardship / EMI deferment"
                  className="field font-sans"
                />
              </FormField>

              <FormField
                id="field-sop-details"
                label="Detailed Hardship Circumstances (Step 6)"
                className="sm:col-span-2"
              >
                <input
                  id="field-sop-details"
                  type="text"
                  value={draft.sop?.defermentDetails || ''}
                  onChange={(e) => setSectionField('sop', 'defermentDetails', e.target.value)}
                  placeholder="Detailed client-specific facts giving rise to repayment difficulty"
                  className="field font-sans"
                />
              </FormField>

              <FormField
                id="field-sop-location"
                label="Preferred Meeting Location (Steps 8–9)"
                className="sm:col-span-2"
              >
                <input
                  id="field-sop-location"
                  type="text"
                  value={draft.sop?.preferredLocation || ''}
                  onChange={(e) => setSectionField('sop', 'preferredLocation', e.target.value)}
                  placeholder="Preferred physical meeting location"
                  className="field font-sans"
                />
              </FormField>

              <FormField id="field-sop-parent" label="S/o · D/o · W/o (Parent / Spouse)">
                <input
                  id="field-sop-parent"
                  type="text"
                  value={draft.sop?.parentOrSpouseName || ''}
                  onChange={(e) => setSectionField('sop', 'parentOrSpouseName', e.target.value)}
                  className="field font-sans"
                />
              </FormField>

              <FormField id="field-sop-forwarding" label="Call Forwarding Number (Step 10)">
                <input
                  id="field-sop-forwarding"
                  type="text"
                  value={draft.sop?.callForwardingNo || ''}
                  onChange={(e) => setSectionField('sop', 'callForwardingNo', e.target.value)}
                  className="field"
                />
              </FormField>

              <FormField
                id="field-sop-family"
                label="Family Members (Step 5 Annexure B)"
                className="sm:col-span-2"
              >
                <input
                  id="field-sop-family"
                  type="text"
                  value={draft.sop?.familyMembers || ''}
                  onChange={(e) => setSectionField('sop', 'familyMembers', e.target.value)}
                  className="field font-sans"
                />
              </FormField>

              <FormField id="field-sop-contact" label="Registered Further Contact (Step 5)">
                <input
                  id="field-sop-contact"
                  type="text"
                  value={draft.sop?.furtherContact || ''}
                  onChange={(e) => setSectionField('sop', 'furtherContact', e.target.value)}
                  className="field font-sans"
                />
              </FormField>

              <FormField id="field-sop-fee" label="Onboarding Fee & Security Cheques (Step 1)">
                <input
                  id="field-sop-fee"
                  type="text"
                  value={draft.sop?.onboardingFee || ''}
                  onChange={(e) => setSectionField('sop', 'onboardingFee', e.target.value)}
                  className="field font-sans"
                />
              </FormField>
            </div>
          </SectionCard>

          {/* Section 5: Assigned Team Roster */}
          <SectionCard
            code="§ 05"
            title="Assigned Legal Team Roster"
            subtitle={
              canManageTeam
                ? 'Managing Partner / Technical Admin: Directly assign or remove Senior Associates and Associates on this case.'
                : isSenior
                  ? 'Senior Associate: View assigned roster or request Managing Partner approval to assign an Associate.'
                  : 'Associate: Read-only view of the legal pool assigned to this mandate.'
            }
            complete={activeCase.team.seniorIds.length > 0}
            right={
              isSenior && canRequestAssociate ? (
                <button
                  type="button"
                  id="btn-request-associate-assignment"
                  onClick={() => setAssignModalOpen(true)}
                  className="btn-gold h-8 px-3 text-[10px]"
                >
                  <UserPlus size={12} /> REQUEST ASSOCIATE ASSIGNMENT
                </button>
              ) : null
            }
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Senior Associates Roster */}
              <div className="subpanel p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="lbl">Senior Associates (Lead Counsel)</span>
                  <span className="micro">{activeCase.team.seniorIds.length} Assigned</span>
                </div>
                <div className="space-y-2">
                  {allSeniors.map((s) => {
                    const assigned = activeCase.team.seniorIds.includes(s.id);
                    if (!canManageTeam && !assigned) return null;
                    return (
                      <div
                        key={s.id}
                        className={cx(
                          'p-2.5 border flex items-center justify-between gap-2',
                          assigned
                            ? 'border-[#18795B] bg-[#EFFAF5] dark:border-[#2A8A6A] dark:bg-[#11241E]'
                            : 'border-[#E0D8C8] bg-white dark:border-[#2C201C] dark:bg-[#18100E]',
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar name={s.name} size={26} />
                          <div className="min-w-0">
                            <div className="text-[12px] font-semibold truncate">{s.name}</div>
                            <div className="font-mono text-[9px] text-[#6E655F] dark:text-[#8A7E74] truncate">{s.dept}</div>
                          </div>
                        </div>
                        {canManageTeam ? (
                          <button
                            type="button"
                            id={`roster-senior-${s.id}`}
                            onClick={() => handleDirectTeamToggle(s.id, 'senior')}
                            className={cx(
                              'font-mono text-[10px] uppercase px-2 py-0.5 border transition-colors',
                              assigned
                                ? 'border-[#9A3A22] text-[#9A3A22] hover:bg-[#FCF1EC] dark:border-[#E58A6F] dark:text-[#E58A6F]'
                                : 'border-[#18795B] text-[#18795B] hover:bg-[#EFFAF5] dark:border-[#4CC39A] dark:text-[#4CC39A]',
                            )}
                          >
                            {assigned ? '× Remove' : '+ Assign'}
                          </button>
                        ) : (
                          <RoleBadge role={s.role} short />
                        )}
                      </div>
                    );
                  })}
                  {!canManageTeam && activeCase.team.seniorIds.length === 0 && (
                    <div className="micro py-3 text-center">No Senior Associate assigned</div>
                  )}
                </div>
              </div>

              {/* Associates Roster */}
              <div className="subpanel p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="lbl">Associates (Execution Pool)</span>
                  <span className="micro">{activeCase.team.associateIds.length} Assigned</span>
                </div>
                <div className="space-y-2">
                  {allAssociates.map((a) => {
                    const assigned = activeCase.team.associateIds.includes(a.id);
                    if (!canManageTeam && !assigned) return null;
                    return (
                      <div
                        key={a.id}
                        className={cx(
                          'p-2.5 border flex items-center justify-between gap-2',
                          assigned
                            ? 'border-[#C59B52] bg-[#FBF5E8] dark:border-[#9E7B3B] dark:bg-[#1F1610]'
                            : 'border-[#E0D8C8] bg-white dark:border-[#2C201C] dark:bg-[#18100E]',
                        )}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar name={a.name} size={26} />
                          <div className="min-w-0">
                            <div className="text-[12px] font-semibold truncate">{a.name}</div>
                            <div className="font-mono text-[9px] text-[#6E655F] dark:text-[#8A7E74] truncate">{a.dept}</div>
                          </div>
                        </div>
                        {canManageTeam ? (
                          <button
                            type="button"
                            id={`roster-assoc-${a.id}`}
                            onClick={() => handleDirectTeamToggle(a.id, 'associate')}
                            className={cx(
                              'font-mono text-[10px] uppercase px-2 py-0.5 border transition-colors',
                              assigned
                                ? 'border-[#9A3A22] text-[#9A3A22] hover:bg-[#FCF1EC] dark:border-[#E58A6F] dark:text-[#E58A6F]'
                                : 'border-[#7A5A22] text-[#7A5A22] hover:bg-[#FBF5E8] dark:border-[#C89D4F] dark:text-[#C89D4F]',
                            )}
                          >
                            {assigned ? '× Remove' : '+ Assign'}
                          </button>
                        ) : (
                          <RoleBadge role={a.role} short />
                        )}
                      </div>
                    );
                  })}
                  {!canManageTeam && activeCase.team.associateIds.length === 0 && (
                    <div className="micro py-3 text-center">No Associates assigned yet</div>
                  )}
                </div>
              </div>
            </div>
          </SectionCard>

          {/* Primary Action Footer Bar (Role-Specific Primary Button) */}
          <div className="panel p-6 border-t-[3px] border-t-[#B5893D] dark:border-t-[#C89D4F] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="micro">
                {isAssociate
                  ? 'MAKER-CHECKER SUBMISSION · ROUTES TO SCREEN 9'
                  : 'DIRECT EXECUTION AUTHORITY · LOGS TO SCREEN 8'}
              </div>
              <div className="text-[14px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                {isAssociate
                  ? 'Requires Senior Associate or Managing Partner Approval'
                  : 'Direct Settlement Finalization & Notification Dispatch'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {isAssociate && canEditViaApproval ? (
                <button
                  type="button"
                  id="btn-submit-update-approval"
                  onClick={() => handlePrimarySubmit(true)}
                  className="btn-primary h-11 px-6 text-[11px]"
                >
                  <Send size={14} /> SUBMIT UPDATE FOR APPROVAL &amp; NOTIFICATION
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    id="btn-save-direct-draft"
                    onClick={() => handlePrimarySubmit(false)}
                    className="btn-ghost h-11 px-4 text-[11px]"
                  >
                    Save Direct Update
                  </button>
                  <button
                    type="button"
                    id="btn-finalize-push-notification"
                    onClick={() => handlePrimarySubmit(true)}
                    className="btn-primary h-11 px-6 text-[11px]"
                  >
                    <CheckCircle2 size={14} /> FINALIZE &amp; PUSH NOTIFICATION
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Technical Admin ONLY High-Security Danger Section (Strictly hidden for Managing Partner, Senior Associate, Associate) */}
          {canRequestDelete && (
            <section
              id="admin-danger-delete-zone"
              className="panel p-6 border-2 border-[#B4472F] dark:border-[#D25A3E] bg-[#FCF1EC]/70 dark:bg-[#1F0E0B]/90 space-y-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 shrink-0 flex items-center justify-center border border-[#E2B4A6] bg-white text-[#B4472F] dark:border-[#5A2A1F] dark:bg-[#18100E] dark:text-[#E58A6F]">
                    <AlertTriangle size={20} />
                  </div>
                  <div>
                    <div className="font-mono text-[10px] tracking-[0.14em] uppercase font-bold text-[#9A3A22] dark:text-[#E58A6F]">
                      HIGH-SECURITY DANGER ZONE // TECHNICAL ADMIN CLEARANCE ONLY
                    </div>
                    <h3 className="text-[16px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                      Gated Client &amp; Loan Record Deletion Protocol
                    </h3>
                    <p className="text-[12px] text-[#5A5048] dark:text-[#9E9289] mt-1 max-w-2xl leading-relaxed">
                      Technical Admins cannot unilaterally purge a case record. Initiating deletion creates a cryptographic{' '}
                      <code className="font-mono font-bold">DELETE_RECORD_REQUEST</code> in Screen 9 that requires explicit{' '}
                      <strong>Managing Partner</strong> sign-off before the record transitions to <code className="font-mono">DELETED</code>.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  id="btn-initiate-record-deletion"
                  onClick={() => setDeleteModalOpen(true)}
                  className="btn-danger h-11 px-5 text-[11px] shrink-0"
                >
                  <Trash2 size={14} /> INITIATE RECORD DELETION (REQUIRES MANAGING PARTNER APPROVAL)
                </button>
              </div>
            </section>
          )}
        </div>
      </div>

      {/* Senior Associate Modal: Request Associate Assignment */}
      <Modal
        open={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        code="RBAC POOL ESCALATION // SCREEN 9"
        title="Request Associate Assignment (Managing Partner Approval)"
      >
        <form onSubmit={handleRequestAssociateSubmit} className="space-y-4">
          <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] leading-relaxed">
            Senior Associates cannot assign Associates directly. Submitting this request places an{' '}
            <code className="font-mono">ASSIGN</code> item in the Managing Partner&apos;s approval queue (Screen 9) for{' '}
            <strong>{activeCase.caseNo}</strong> ({activeCase.client.name}).
          </p>

          {unassignedAssociates.length === 0 ? (
            <div className="subpanel p-4 font-mono text-[11px] text-[#7A7067]">
              All active Associates in the directory are already assigned to this case pool.
            </div>
          ) : (
            <>
              <FormField id="modal-select-associate" label="Select Associate to Request" req>
                <select
                  id="modal-select-associate"
                  value={requestedAssocId}
                  onChange={(e) => setRequestedAssocId(e.target.value)}
                  className="field"
                >
                  {unassignedAssociates.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name} — {a.dept} ({a.barId || a.empId})
                    </option>
                  ))}
                </select>
              </FormField>

              <FormField id="modal-assign-note" label="Assignment Justification for Managing Partner" req>
                <textarea
                  id="modal-assign-note"
                  rows={3}
                  value={assignNote}
                  onChange={(e) => setAssignNote(e.target.value)}
                  className="field py-2 h-auto"
                />
              </FormField>
            </>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAssignModalOpen(false)} className="btn-ghost h-10 px-4 text-[11px]">
              Cancel
            </button>
            <button
              type="submit"
              id="btn-confirm-request-associate"
              disabled={unassignedAssociates.length === 0}
              className="btn-primary h-10 px-5 text-[11px]"
            >
              <Send size={13} /> Dispatch Assignment Request
            </button>
          </div>
        </form>
      </Modal>

      {/* Technical Admin Modal: Initiate Record Deletion */}
      <Modal
        open={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        code="DESTRUCTIVE GOVERNANCE // GATED DELETION"
        title="Initiate Record Deletion (Requires Managing Partner Approval)"
      >
        <form onSubmit={handleDeleteRecordSubmit} className="space-y-4">
          <div className="p-3.5 border border-[#E2B4A6] bg-[#FCF1EC] dark:border-[#5A2A1F] dark:bg-[#24120E] text-[12px] text-[#9A3A22] dark:text-[#E58A6F]">
            <strong>Target Mandate:</strong> {activeCase.caseNo} — {activeCase.client.name} ({activeCase.lender.bank}, OTS {inr(activeCase.ots.amount)}).
            <div className="mt-1">
              This action will log a high-priority <code className="font-mono">DELETE_REQUEST</code> event in Screen 8 and queue the record for Managing Partner approval in Screen 9.
            </div>
          </div>

          <FormField
            id="modal-delete-reason"
            label="Mandatory Forensic Reason for Record Deletion"
            req
            hint="Reviewed by Managing Partner in Screen 9 prior to execution"
          >
            <textarea
              id="modal-delete-reason"
              rows={3}
              required
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="e.g. Duplicate onboarding entry or mandate withdrawn prior to DRT filing…"
              className="field py-2 h-auto"
            />
          </FormField>

          <FormField
            id="modal-delete-confirm"
            label={`Optional Reference Check (${activeCase.caseNo})`}
            hint="Confirm mandate docket code or click Submit Deletion Request below"
          >
            <input
              id="modal-delete-confirm"
              type="text"
              value={deleteConfirmCode}
              onChange={(e) => setDeleteConfirmCode(e.target.value)}
              placeholder={activeCase.caseNo}
              className="field"
            />
          </FormField>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setDeleteModalOpen(false)} className="btn-ghost h-10 px-4 text-[11px]">
              Abort
            </button>
            <button
              type="submit"
              id="btn-confirm-delete-request"
              className="btn-danger h-10 px-5 text-[11px]"
            >
              <Trash2 size={13} /> Submit DELETE_RECORD_REQUEST to MP
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
