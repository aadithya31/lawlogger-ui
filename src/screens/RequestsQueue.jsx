import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle, ArrowRight, CheckCircle2, Clock, FileEdit, FolderSearch,
  Inbox, Lock, Scale, ScrollText, Shield, ShieldAlert, ShieldCheck,
  Trash2, UserPlus, XCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { canDecide, ROLES } from '../lib/rbac';
import { fmtDate, fmtTs, formatValue, inr, relTime } from '../data/fields';
import {
  Avatar, CornerBrackets, Empty, FormField, GoldPill, LockedBadge,
  PageHeader, RoleBadge, StatusChip, cx,
} from '../components/ui/primitives';

const REQUEST_TYPE_META = {
  EDIT: {
    code: 'CASE_UPDATE_APPROVAL',
    shortLabel: 'Associate Case Edit & Notification',
    badgeClass: 'border-[#C59B52] bg-[#FBF5E8] text-[#7A5A22] dark:border-[#5C4524] dark:bg-[#1F1610] dark:text-[#C89D4F]',
    icon: FileEdit,
  },
  ASSIGN: {
    code: 'ASSOCIATE_ASSIGNMENT_REQUEST',
    shortLabel: 'Senior Associate Team Assignment',
    badgeClass: 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
    icon: UserPlus,
  },
  DELETE: {
    code: 'DELETE_RECORD_REQUEST',
    shortLabel: 'Technical Admin Record Deletion',
    badgeClass: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
    icon: Trash2,
  },
  ACTIVATION: {
    code: 'SIGNATORY_ACTIVATION',
    shortLabel: 'Signatory Enrolment',
    badgeClass: 'border-[#C9DCEA] bg-[#F1F6FA] text-[#2D5872] dark:border-[#24384A] dark:bg-[#111A22] dark:text-[#7FB2D4]',
    icon: ShieldCheck,
  },
};

export default function RequestsQueue() {
  const nav = useNavigate();
  const {
    db, user, role, userById, pendingForMe, decide, toast,
  } = useAuth();

  const isAssociate = role === ROLES.ASSOCIATE;
  const isSenior = role === ROLES.SENIOR;
  const isMP = role === ROLES.MP;
  const isAdmin = role === ROLES.ADMIN;

  // Determine default tab based on role
  const [activeTab, setActiveTab] = useState(() => (isAssociate ? 'MY_SUBMISSIONS' : 'PENDING_FOR_ME'));
  const [typeFilter, setTypeFilter] = useState('ALL'); // 'ALL' | 'EDIT' | 'ASSIGN' | 'DELETE'
  const [selectedId, setSelectedId] = useState('');
  const [reviewerComment, setReviewerComment] = useState('');

  useEffect(() => {
    if (isAssociate) {
      setActiveTab('MY_SUBMISSIONS');
    } else if (pendingForMe.length > 0 && activeTab === 'MY_SUBMISSIONS' && isMP) {
      setActiveTab('PENDING_FOR_ME');
    }
  }, [role, isAssociate, isMP, pendingForMe.length]);

  const caseForReq = (r) => (r?.caseId ? db.cases.find((c) => c.id === r.caseId) || null : null);

  // Role-scoped request lists
  const mySubmissions = useMemo(() => {
    if (!user) return [];
    return db.requests.filter((r) => r.requesterId === user.id || (isAssociate && r.type === 'EDIT') || (isAdmin && r.type === 'DELETE'));
  }, [db.requests, user, isAssociate, isAdmin]);

  const historicalRequests = useMemo(() => {
    return db.requests.filter((r) => {
      if (r.status === 'PENDING') return false;
      if (isMP || isAdmin) return true;
      const c = caseForReq(r);
      if (isSenior) {
        return r.requesterId === user?.id || (c && c.team?.seniorIds?.includes(user?.id));
      }
      return r.requesterId === user?.id;
    });
  }, [db.requests, db.cases, isMP, isAdmin, isSenior, user]);

  const displayedRequests = useMemo(() => {
    let base = [];
    if (activeTab === 'PENDING_FOR_ME') base = pendingForMe;
    else if (activeTab === 'MY_SUBMISSIONS') base = mySubmissions;
    else base = historicalRequests;

    if (typeFilter !== 'ALL') {
      base = base.filter((r) => r.type === typeFilter);
    }
    return base;
  }, [activeTab, pendingForMe, mySubmissions, historicalRequests, typeFilter]);

  useEffect(() => {
    if (displayedRequests.length > 0 && !displayedRequests.some((r) => r.id === selectedId)) {
      setSelectedId(displayedRequests[0].id);
      setReviewerComment('');
    } else if (displayedRequests.length === 0) {
      setSelectedId('');
    }
  }, [displayedRequests, selectedId]);

  const selectedReq = useMemo(
    () => displayedRequests.find((r) => r.id === selectedId) || displayedRequests[0] || null,
    [displayedRequests, selectedId],
  );

  const selectedCase = selectedReq ? caseForReq(selectedReq) : null;
  const requesterUser = selectedReq ? userById(selectedReq.requesterId) : null;
  const deciderUser = selectedReq?.decidedBy ? userById(selectedReq.decidedBy) : null;
  const userCanDecideSelected = selectedReq
    ? selectedReq.status === 'PENDING' && canDecide(role, selectedReq, selectedCase, user?.id)
    : false;

  // Build cryptographic side-by-side PREVIOUS VALUE vs PROPOSED VALUE rows for any request type
  const diffRows = useMemo(() => {
    if (!selectedReq) return [];
    if (selectedReq.type === 'EDIT') {
      const rows = (selectedReq.changes || []).map((ch) => ({
        key: ch.path,
        label: ch.label,
        path: ch.path,
        prev: formatValue(ch.path, ch.from),
        next: formatValue(ch.path, ch.to),
      }));
      if (selectedReq.finalize) {
        rows.push({
          key: 'status.finalize',
          label: 'Settlement Finalization & Notification Dispatch',
          path: 'case.status',
          prev: selectedCase?.status || 'PENDING_APPROVAL',
          next: 'FINALIZED (Push Notification)',
        });
      }
      return rows;
    }

    if (selectedReq.type === 'ASSIGN') {
      const targetAssoc = userById(selectedReq.payload?.associateId);
      const currentAssocNames = (selectedCase?.team?.associateIds || [])
        .map((id) => userById(id)?.name)
        .filter(Boolean);
      const proposedAssocNames = Array.from(
        new Set([...currentAssocNames, targetAssoc?.name || 'Requested Associate']),
      );
      return [
        {
          key: 'team.associateIds',
          label: 'Assigned Associate Execution Pool',
          path: 'team.associateIds',
          prev: currentAssocNames.length ? currentAssocNames.join(', ') : 'None (0 Associates Assigned)',
          next: proposedAssocNames.join(', '),
        },
        {
          key: 'team.requested',
          label: 'Requested Signatory Addition',
          path: 'payload.associateId',
          prev: 'Unassigned to Mandate',
          next: `${targetAssoc?.name || 'Associate'} (${targetAssoc?.dept || 'Retail Debt Resolution'})`,
        },
      ];
    }

    if (selectedReq.type === 'DELETE') {
      return [
        {
          key: 'case.status',
          label: 'Case / Client Record Lifecycle Status',
          path: 'case.status',
          prev: `${selectedCase?.status || 'ACTIVE'} · Live Enclave Record`,
          next: 'DELETED · Permanently Purged from Active Portfolio',
        },
        {
          key: 'case.mandate',
          label: 'Target Borrower & Facility',
          path: 'case.caseNo',
          prev: `${selectedCase?.caseNo || '—'} · ${selectedCase?.client?.name || '—'} (${inr(selectedCase?.ots?.amount)})`,
          next: 'RECORD EXPUNGED (Requires MP Sign-off)',
        },
        {
          key: 'delete.reason',
          label: 'Forensic Deletion Justification',
          path: 'payload.reason',
          prev: 'Standard Active Retention',
          next: selectedReq.summary || selectedReq.payload?.reason || 'Record deletion requested by Technical Admin',
        },
      ];
    }

    return [
      {
        key: 'user.status',
        label: 'Signatory Enrolment Status',
        path: 'user.status',
        prev: 'PENDING_ACTIVATION',
        next: 'ACTIVE (MFA Verified)',
      },
    ];
  }, [selectedReq, selectedCase, userById]);

  const handleDecision = (approve) => {
    if (!selectedReq) return;
    if (!approve && !reviewerComment.trim()) {
      toast({
        priority: 'HIGH',
        title: 'Rejection Remark Recommended',
        body: 'Recording rejection with default governance remark.',
      });
    }
    const defaultNote = approve
      ? `Approved & executed by ${user?.name} (${role})`
      : `Rejected by ${user?.name} (${role}) — revisions required`;
    const commentToSave = reviewerComment.trim() || defaultNote;

    const res = decide(selectedReq.id, approve, commentToSave);
    if (res.ok) {
      setReviewerComment('');
      toast({
        priority: approve ? 'NORMAL' : 'HIGH',
        title: approve ? 'REQUEST APPROVED & EXECUTED' : 'REQUEST REJECTED & LOGGED',
        body: `${REQUEST_TYPE_META[selectedReq.type]?.code || selectedReq.type} for ${selectedCase?.caseNo || ''} ${approve ? 'applied to live database' : 'rejected'}. Logged to Screen 8.`,
      });
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        code="MODULE 05 // SCREEN 9 · REQUESTS & APPROVALS QUEUE TERMINAL"
        title="Requests & Approvals Queue"
        subtitle="Centralized maker-checker terminal for Associate case edit approvals, Senior Associate team assignment requests, and Technical Admin gated record deletions."
        right={
          <div className="flex flex-wrap items-center gap-2">
            <RoleBadge role={role} />
            <button
              type="button"
              onClick={() => nav('/audit')}
              className="btn-ghost h-9 px-3.5 text-[10px]"
            >
              <ScrollText size={13} /> Inspect Audit Log (Screen 8)
            </button>
          </div>
        }
      />

      {/* Role-Specific Queue Authority Banner */}
      <div className="panel p-4 border-l-[3px] border-l-[#B5893D] dark:border-l-[#C89D4F] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield size={18} className="text-[#B5893D] dark:text-[#C89D4F] mt-0.5 shrink-0" />
          <div>
            <div className="font-mono text-[10px] tracking-[0.14em] uppercase font-bold text-[#181210] dark:text-[#F4EFE6]">
              QUEUE CLEARANCE MATRIX · {role.toUpperCase()}
            </div>
            <p className="text-[12px] text-[#5A5048] dark:text-[#9E9289] mt-0.5">
              {isMP &&
                'Managing Partner Authority: You can approve & execute (1) Associate Case Edit & Notification Finalization requests, (2) Senior Associate requests to assign an Associate, and (3) Technical Admin requests to Delete a Case/Client Record.'}
              {isSenior &&
                'Senior Associate Authority: You can approve & execute Associate Case Edit & Notification Finalization requests on mandates within your assigned pool, and track your Associate assignment requests to the Managing Partner.'}
              {isAdmin &&
                'Technical Admin Authority: You can approve Associate Case Edits and track your submitted Record Deletion requests awaiting Managing Partner sign-off.'}
              {isAssociate &&
                'Associate Submission Tracker: Track live approval status (PENDING, APPROVED, REJECTED) and reviewer remarks for your submitted Case Edit & Notification requests.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-[11px] px-2.5 py-1 border border-[#C59B52] bg-[#FBF5E8] text-[#7A5A22] dark:border-[#5C4524] dark:bg-[#1F1610] dark:text-[#C89D4F]">
            Pending for {role}: <strong>{pendingForMe.length}</strong>
          </span>
        </div>
      </div>

      {/* Queue Mode Tabs & Type Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD1] dark:border-[#261B18] pb-3">
        <div className="flex flex-wrap items-center gap-2">
          {!isAssociate && (
            <button
              type="button"
              id="tab-pending-for-me"
              onClick={() => setActiveTab('PENDING_FOR_ME')}
              className={cx(
                'h-9 px-4 font-mono text-[11px] tracking-[0.12em] uppercase border transition-colors flex items-center gap-2',
                activeTab === 'PENDING_FOR_ME'
                  ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6]'
                  : 'bg-white text-[#5A5048] border-[#E0D8C8] hover:border-[#C59B52] dark:bg-[#18100E] dark:text-[#9E9289] dark:border-[#2E211D]',
              )}
            >
              <Inbox size={13} /> Pending My Decision ({pendingForMe.length})
            </button>
          )}
          <button
            type="button"
            id="tab-my-submissions"
            onClick={() => setActiveTab('MY_SUBMISSIONS')}
            className={cx(
              'h-9 px-4 font-mono text-[11px] tracking-[0.12em] uppercase border transition-colors flex items-center gap-2',
              activeTab === 'MY_SUBMISSIONS'
                ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6]'
                : 'bg-white text-[#5A5048] border-[#E0D8C8] hover:border-[#C59B52] dark:bg-[#18100E] dark:text-[#9E9289] dark:border-[#2E211D]',
            )}
          >
            <Clock size={13} /> Submitted Status Tracker ({mySubmissions.length})
          </button>
          <button
            type="button"
            id="tab-historical-decisions"
            onClick={() => setActiveTab('HISTORICAL')}
            className={cx(
              'h-9 px-4 font-mono text-[11px] tracking-[0.12em] uppercase border transition-colors flex items-center gap-2',
              activeTab === 'HISTORICAL'
                ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6]'
                : 'bg-white text-[#5A5048] border-[#E0D8C8] hover:border-[#C59B52] dark:bg-[#18100E] dark:text-[#9E9289] dark:border-[#2E211D]',
            )}
          >
            <CheckCircle2 size={13} /> Resolved / Historical ({historicalRequests.length})
          </button>
        </div>

        {/* Request Type Filter Pills */}
        <div className="flex items-center gap-1.5">
          {[
            { k: 'ALL', label: 'All Types' },
            { k: 'EDIT', label: 'Case Edits' },
            { k: 'ASSIGN', label: 'Team Assign' },
            { k: 'DELETE', label: 'Record Delete' },
          ].map((f) => (
            <button
              key={f.k}
              type="button"
              id={`filter-req-type-${f.k}`}
              onClick={() => setTypeFilter(f.k)}
              className={cx(
                'h-8 px-2.5 font-mono text-[10px] tracking-[0.12em] uppercase border transition-colors',
                typeFilter === f.k
                  ? 'border-[#C59B52] bg-[#FBF5E8] text-[#7A5A22] font-bold dark:border-[#C89D4F] dark:bg-[#1F1610] dark:text-[#C89D4F]'
                  : 'border-[#E0D8C8] bg-white text-[#6E655C] dark:border-[#2E211D] dark:bg-[#18100E] dark:text-[#8A7E74]',
              )}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {displayedRequests.length === 0 ? (
        <Empty
          icon={Inbox}
          title="No Requests in This Queue View"
          body="Switch tabs above or use the Dev Role Switcher to test submitting or deciding Associate Case Edits, Senior Associate Team Assignments, or Technical Admin Record Deletions."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Requests List */}
          <div className="lg:col-span-5 panel overflow-hidden">
            <div className="px-4 py-3 border-b border-[#EFEAE1] dark:border-[#261B18] bg-[#FBF9F4] dark:bg-[#160E0D] flex items-center justify-between">
              <span className="lbl">Queue Items ({displayedRequests.length})</span>
              <span className="micro">Click to Inspect Diff</span>
            </div>

            <div className="divide-y divide-[#EFEAE1] dark:divide-[#261B18] max-h-[620px] overflow-y-auto">
              {displayedRequests.map((r) => {
                const c = caseForReq(r);
                const reqUser = userById(r.requesterId);
                const meta = REQUEST_TYPE_META[r.type] || REQUEST_TYPE_META.EDIT;
                const active = selectedReq?.id === r.id;

                return (
                  <button
                    key={r.id}
                    type="button"
                    id={`request-item-${r.id}`}
                    onClick={() => {
                      setSelectedId(r.id);
                      setReviewerComment('');
                    }}
                    className={cx(
                      'w-full text-left p-4 transition-colors block space-y-2',
                      active
                        ? 'bg-[#FBF5E8] border-l-[3px] border-l-[#B5893D] dark:bg-[#1F1610] dark:border-l-[#C89D4F]'
                        : 'hover:bg-[#F7F5F0] dark:hover:bg-[#140D0B]',
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={cx('inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[9px] tracking-[0.12em] uppercase', meta.badgeClass)}>
                        <meta.icon size={11} />
                        {meta.code}
                      </span>
                      <StatusChip status={r.status} />
                    </div>

                    <div>
                      <div className="font-mono text-[11px] font-bold text-[#B5893D] dark:text-[#C89D4F]">
                        {c ? `${c.caseNo} — ${c.client.name}` : `REQ #${r.id.toUpperCase()}`}
                      </div>
                      <div className="text-[13px] font-semibold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                        {r.summary}
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1 text-[11px] text-[#6E655F] dark:text-[#8A7E74] font-mono">
                      <span>By: {reqUser?.name || 'Signatory'} ({reqUser?.role || '—'})</span>
                      <span>{relTime(r.createdAt)}</span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Column: Interactive Cryptographic Diff & Execution Panel */}
          <div className="lg:col-span-7 space-y-5">
            {selectedReq && (
              <div id="request-detail-panel" className="panel p-6 relative overflow-hidden space-y-6">
                <CornerBrackets />
                <div className="h-[3px] bg-[#B5893D] dark:bg-[#C89D4F] -mx-6 -mt-6 mb-4" />

                {/* Request Header */}
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EFEAE1] dark:border-[#261B18]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <GoldPill>REQ // {selectedReq.id.toUpperCase()}</GoldPill>
                      <span className={cx(
                        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase',
                        REQUEST_TYPE_META[selectedReq.type]?.badgeClass,
                      )}>
                        {REQUEST_TYPE_META[selectedReq.type]?.code || selectedReq.type}
                      </span>
                      <StatusChip status={selectedReq.status} />
                    </div>
                    <h2 className="text-[20px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-2">
                      {selectedReq.summary}
                    </h2>
                    {selectedCase && (
                      <p className="font-mono text-[11px] text-[#6E655F] dark:text-[#9E9289] mt-1">
                        Target Mandate: <strong>{selectedCase.caseNo}</strong> · {selectedCase.client.name} · {selectedCase.lender.bank}
                      </p>
                    )}
                  </div>

                  {selectedCase && selectedCase.status !== 'DELETED' && (
                    <button
                      type="button"
                      onClick={() => nav(`/cases?caseId=${selectedCase.id}`)}
                      className="btn-ghost h-8 px-3 text-[10px]"
                    >
                      Open in Screen 6 <ArrowRight size={12} />
                    </button>
                  )}
                </div>

                {/* Requester & Reviewer Metadata Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="subpanel p-3.5 flex items-center gap-3">
                    <Avatar name={requesterUser?.name || 'User'} size={34} />
                    <div className="min-w-0">
                      <div className="micro !text-[9px]">Submitted By (Maker)</div>
                      <div className="text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6] truncate">
                        {requesterUser?.name || 'Signatory'}
                      </div>
                      <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#8A7E74]">
                        {requesterUser?.role} · {fmtDate(selectedReq.createdAt)}
                      </div>
                    </div>
                  </div>

                  <div className="subpanel p-3.5 flex items-center gap-3">
                    <Avatar name={deciderUser?.name || (userCanDecideSelected ? user?.name : 'Pending')} size={34} />
                    <div className="min-w-0">
                      <div className="micro !text-[9px]">
                        {selectedReq.status === 'PENDING' ? 'Required Approver (Checker)' : `Decided By (${selectedReq.status})`}
                      </div>
                      <div className="text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6] truncate">
                        {deciderUser
                          ? deciderUser.name
                          : selectedReq.type === 'EDIT'
                            ? 'Managing Partner / Pool Senior Associate'
                            : 'Managing Partner (Exclusive)'}
                      </div>
                      <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#8A7E74]">
                        {selectedReq.decidedAt ? fmtTs(selectedReq.decidedAt) : 'Awaiting cryptographic sign-off'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Side-by-Side PREVIOUS VALUE vs PROPOSED VALUE Cryptographic Diff Table */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="lbl">Side-by-Side Cryptographic Diff Table</span>
                    <span className="micro">{diffRows.length} Delta Vector(s)</span>
                  </div>

                  <div className="border border-[#E2D9C8] dark:border-[#2E211D] overflow-hidden">
                    <table id="cryptographic-diff-table" className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-[#E6DFD1] dark:border-[#261B18] bg-[#FBF9F4] dark:bg-[#160E0D]">
                          <th className="py-2.5 px-3.5 lbl !text-[10px] w-1/3">Field / Parameter</th>
                          <th className="py-2.5 px-3.5 lbl !text-[10px] w-1/3">PREVIOUS VALUE</th>
                          <th className="py-2.5 px-3.5 lbl !text-[10px] w-1/3">PROPOSED VALUE</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFEAE1] dark:divide-[#261B18] font-mono text-[12px]">
                        {diffRows.map((row) => (
                          <tr key={row.key}>
                            <td className="py-3 px-3.5 bg-white dark:bg-[#18100E]">
                              <div className="font-sans font-bold text-[12px] text-[#181210] dark:text-[#F4EFE6]">
                                {row.label}
                              </div>
                              <div className="text-[10px] text-[#8C8177] dark:text-[#6E635B]">{row.path}</div>
                            </td>
                            <td className="py-3 px-3.5 bg-[#FCF1EC]/60 dark:bg-[#24120E]/50 text-[#9A3A22] dark:text-[#E58A6F]">
                              {row.prev}
                            </td>
                            <td className="py-3 px-3.5 bg-[#EFFAF5]/60 dark:bg-[#11241E]/50 text-[#18795B] dark:text-[#4CC39A] font-bold">
                              {row.next}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Reviewer Remarks Display (if already resolved) */}
                {selectedReq.status !== 'PENDING' && (
                  <div className="subpanel p-4 space-y-1">
                    <div className="lbl !text-[10px]">Reviewer Decision Remarks</div>
                    <p className="text-[13px] text-[#181210] dark:text-[#F4EFE6]">
                      {selectedReq.comment || 'Executed without supplemental remarks.'}
                    </p>
                  </div>
                )}

                {/* Decision Execution Controls (if PENDING and user has clearance) */}
                {selectedReq.status === 'PENDING' && (
                  <div className="pt-2 border-t border-[#EFEAE1] dark:border-[#261B18] space-y-4">
                    {userCanDecideSelected ? (
                      <>
                        <FormField
                          id="reviewer-decision-comment"
                          label="Reviewer Verification / Rejection Remarks"
                          hint="Recorded permanently in the Screen 8 Audit Logger and sent to the requester"
                        >
                          <input
                            id="reviewer-decision-comment"
                            type="text"
                            value={reviewerComment}
                            onChange={(e) => setReviewerComment(e.target.value)}
                            placeholder="Enter verification note or reason for rejection…"
                            className="field"
                          />
                        </FormField>

                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="micro">
                            Immediate Live DB Execution · Logs <code className="font-mono">APPROVAL_DECISION</code>
                          </span>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              id="btn-reject-request"
                              onClick={() => handleDecision(false)}
                              className="btn-danger h-11 px-5 text-[11px]"
                            >
                              <XCircle size={14} /> REJECT
                            </button>
                            <button
                              type="button"
                              id="btn-approve-execute-request"
                              onClick={() => handleDecision(true)}
                              className="btn-primary h-11 px-6 text-[11px]"
                            >
                              <CheckCircle2 size={14} /> APPROVE &amp; EXECUTE
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="subpanel p-4 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                          <Lock size={15} className="text-[#B5893D] dark:text-[#C89D4F]" />
                          <div className="text-[12px] text-[#5A5048] dark:text-[#9E9289]">
                            <strong>Awaiting Authorized Approver:</strong> Your current role (<strong>{role}</strong>) is viewing this request in read-only status tracker mode. Switch to{' '}
                            <strong>Managing Partner</strong>{selectedReq.type === 'EDIT' ? ' or assigned Senior Associate' : ''} via the Dev Role Switcher to execute.
                          </div>
                        </div>
                        <LockedBadge>Read-Only Tracker</LockedBadge>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
