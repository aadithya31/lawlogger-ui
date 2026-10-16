import { useMemo, useState } from 'react';
import {
  Check, Filter, FolderKanban, Lock, Plus, Search, ShieldAlert, ShieldCheck,
  UserCheck, UserMinus, Users, X,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { ROLE_LIST, ROLES } from '../lib/rbac';
import {
  Avatar, Empty, GoldPill, LockedBadge, PageHeader, RoleBadge, StatusChip, Toggle, cx,
} from '../components/ui/primitives';

/**
 * Reusable User & Clearance Management content used both inside the Screen 3
 * "Manage Users" Drawer/Modal and the standalone `/users` route.
 */
export function ManageUsersContent({ compact = false }) {
  const {
    db, user, role, can, setUserActive, setUserRole, setTeamMember, toast,
  } = useAuth();

  const [query, setQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [selectedCaseId, setSelectedCaseId] = useState(() => db.cases.find((c) => c.status !== 'DELETED')?.id || '');
  const [activeTab, setActiveTab] = useState('directory'); // 'directory' | 'matrix'

  const hasClearance = can('users.manage');
  const liveCases = useMemo(() => db.cases.filter((c) => c.status !== 'DELETED'), [db.cases]);
  const selectedCase = useMemo(
    () => liveCases.find((c) => c.id === selectedCaseId) || liveCases[0] || null,
    [liveCases, selectedCaseId],
  );

  const filteredUsers = useMemo(() => {
    return db.users.filter((u) => {
      if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
      if (statusFilter === 'ACTIVE' && !u.active) return false;
      if (statusFilter === 'DEACTIVATED' && u.active) return false;
      if (query.trim()) {
        const q = query.trim().toLowerCase();
        const hay = `${u.name} ${u.email} ${u.empId || ''} ${u.barId || ''} ${u.dept || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [db.users, query, roleFilter, statusFilter]);

  const seniors = useMemo(() => db.users.filter((u) => u.role === ROLES.SENIOR && u.active), [db.users]);
  const associates = useMemo(() => db.users.filter((u) => u.role === ROLES.ASSOCIATE && u.active), [db.users]);

  const casesForUser = (u) => {
    if (u.role === ROLES.MP || u.role === ROLES.ADMIN) return liveCases;
    return liveCases.filter((c) => c.team.seniorIds.includes(u.id) || c.team.associateIds.includes(u.id));
  };

  if (!hasClearance) {
    return (
      <div className="panel p-8 border-l-[3px] border-l-[#B4472F] dark:border-l-[#D25A3E]">
        <div className="flex items-start gap-4">
          <div className="w-10 h-10 shrink-0 flex items-center justify-center border border-[#E2B4A6] bg-[#FCF1EC] text-[#B4472F] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]">
            <ShieldAlert size={20} />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <LockedBadge>Clearance Level Insufficient</LockedBadge>
              <span className="micro">ERR_403 · RBAC_GUARD</span>
            </div>
            <h2 className="text-[19px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-2">
              User &amp; Clearance Governance Restricted
            </h2>
            <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1 max-w-xl leading-relaxed">
              Your active signatory role (<strong>{role}</strong>) is scoped to assigned pool operations. Only a{' '}
              <strong>Managing Partner</strong> or <strong>Technical Admin</strong> may assign case pools, alter clearance tiers, or deactivate signatory credentials.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const handleToggleActive = (targetUser, nextActive) => {
    if (targetUser.id === user?.id) return;
    setUserActive(targetUser.id, nextActive);
    toast({
      priority: nextActive ? 'NORMAL' : 'HIGH',
      title: nextActive ? 'Signatory Reactivated' : 'Signatory Deactivated',
      body: nextActive
        ? `${targetUser.name} (${targetUser.role}) login credentials restored.`
        : `${targetUser.name} (${targetUser.role}) revoked. Login gateway will block with ACCOUNT DEACTIVATED BY MANAGING PARTNER.`,
    });
  };

  const handleToggleCaseAssignment = (caseObj, targetUser, kind) => {
    const list = kind === 'senior' ? caseObj.team.seniorIds : caseObj.team.associateIds;
    const isAssigned = list.includes(targetUser.id);
    setTeamMember(caseObj.id, targetUser.id, kind, !isAssigned);
    toast({
      title: !isAssigned ? 'Pool Assignment Added' : 'Pool Assignment Removed',
      body: `${targetUser.name} ${!isAssigned ? 'assigned to' : 'removed from'} ${caseObj.caseNo} (${caseObj.client.name})`,
    });
  };

  return (
    <div className="space-y-6">
      {/* Top KPI & Mode Switcher Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Total Signatories', val: db.users.length, sub: 'Enrolled identities' },
          { label: 'Active Clearances', val: db.users.filter((u) => u.active).length, sub: 'E2E MFA verified', emerald: true },
          { label: 'Deactivated / Locked', val: db.users.filter((u) => !u.active).length, sub: 'Blocked at Screen 1', danger: true },
          { label: 'Active Case Pools', val: liveCases.length, sub: 'Scoped loan mandates' },
        ].map((k) => (
          <div key={k.label} className="subpanel p-3.5">
            <div className="micro !text-[9px]">{k.label}</div>
            <div className={cx(
              'font-mono text-[22px] font-bold mt-1',
              k.emerald ? 'text-[#18795B] dark:text-[#4CC39A]' : k.danger ? 'text-[#9A3A22] dark:text-[#E58A6F]' : 'text-[#181210] dark:text-[#F4EFE6]',
            )}>
              {String(k.val).padStart(2, '0')}
            </div>
            <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] mt-0.5">{k.sub}</div>
          </div>
        ))}
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6DFD1] dark:border-[#261B18] pb-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            id="tab-user-directory"
            onClick={() => setActiveTab('directory')}
            className={cx(
              'h-9 px-4 font-mono text-[11px] tracking-[0.14em] uppercase border transition-colors flex items-center gap-2',
              activeTab === 'directory'
                ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6]'
                : 'bg-white text-[#5A5048] border-[#E0D8C8] hover:border-[#C59B52] dark:bg-[#18100E] dark:text-[#9E9289] dark:border-[#2E211D]',
            )}
          >
            <Users size={13} /> Signatory Directory &amp; Deactivation ({db.users.length})
          </button>
          <button
            type="button"
            id="tab-pool-assignments"
            onClick={() => setActiveTab('matrix')}
            className={cx(
              'h-9 px-4 font-mono text-[11px] tracking-[0.14em] uppercase border transition-colors flex items-center gap-2',
              activeTab === 'matrix'
                ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6]'
                : 'bg-white text-[#5A5048] border-[#E0D8C8] hover:border-[#C59B52] dark:bg-[#18100E] dark:text-[#9E9289] dark:border-[#2E211D]',
            )}
          >
            <FolderKanban size={13} /> Case / Loan Pool Assignment Matrix
          </button>
        </div>

        <GoldPill>
          <ShieldCheck size={12} className="text-[#18795B] dark:text-[#4CC39A]" />
          Governance Authority: {role}
        </GoldPill>
      </div>

      {activeTab === 'directory' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B]" />
              <input
                id="user-search-input"
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search signatory name, email, Bar ID, practice group…"
                className="field pl-9"
              />
            </div>
            <select
              id="user-role-filter"
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="field w-auto min-w-[170px]"
            >
              <option value="ALL">All Roles ({db.users.length})</option>
              {ROLE_LIST.map((r) => (
                <option key={r} value={r}>{r}</option>
              ))}
            </select>
            <select
              id="user-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="field w-auto min-w-[155px]"
            >
              <option value="ALL">All Statuses</option>
              <option value="ACTIVE">Active Only</option>
              <option value="DEACTIVATED">Deactivated Only</option>
            </select>
          </div>

          {/* Users Table */}
          <div className="panel overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6DFD1] dark:border-[#261B18] bg-[#F7F4EC] dark:bg-[#140D0B]">
                    <th className="py-3 px-4 lbl !text-[10px]">Signatory Identity</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Clearance Role</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Assigned Cases / Pool</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Gateway Status</th>
                    <th className="py-3 px-4 lbl !text-[10px] text-right">Active / Deactivate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1] dark:divide-[#261B18]">
                  {filteredUsers.map((u) => {
                    const isSelf = u.id === user?.id;
                    const assigned = casesForUser(u);
                    const isGlobal = u.role === ROLES.MP || u.role === ROLES.ADMIN;

                    return (
                      <tr
                        key={u.id}
                        className={cx(
                          'transition-colors',
                          !u.active
                            ? 'bg-[#FCF6F3]/70 dark:bg-[#1B0F0C]/60'
                            : 'hover:bg-[#FBF9F4] dark:hover:bg-[#1C1311]',
                        )}
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} size={32} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className={cx('text-[13px] font-semibold', !u.active && 'line-through opacity-75')}>
                                  {u.name}
                                </span>
                                {isSelf && (
                                  <span className="font-mono text-[9px] tracking-[0.12em] uppercase px-1.5 py-px border border-[#C59B52] text-[#7A5A22] dark:text-[#C89D4F]">
                                    YOU
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-[11px] text-[#6E655F] dark:text-[#9E9289] truncate">
                                {u.email}
                              </div>
                              <div className="font-mono text-[10px] text-[#8C8177] dark:text-[#6E635B] mt-0.5">
                                {u.barId || u.empId} · {u.dept || 'Banking & Restructuring'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1.5">
                            <RoleBadge role={u.role} />
                            {!isSelf && (
                              <div>
                                <select
                                  aria-label={`Change role for ${u.name}`}
                                  value={u.role}
                                  onChange={(e) => setUserRole(u.id, e.target.value)}
                                  className="h-7 px-2 font-mono text-[10px] bg-[#F6F3EC] border border-[#DED6C6] text-[#181210] dark:bg-[#120B0A] dark:border-[#291E1A] dark:text-[#F4EFE6]"
                                >
                                  {ROLE_LIST.map((r) => (
                                    <option key={r} value={r}>{r}</option>
                                  ))}
                                </select>
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {isGlobal ? (
                            <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#7A5A22] dark:text-[#C89D4F]">
                              GLOBAL ENCLAVE ({liveCases.length} Cases)
                            </span>
                          ) : (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap gap-1 max-w-xs">
                                {assigned.length === 0 && (
                                  <span className="font-mono text-[10px] text-[#8C8177] dark:text-[#6E635B]">
                                    No cases assigned
                                  </span>
                                )}
                                {assigned.map((c) => (
                                  <span
                                    key={c.id}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 border border-[#DED6C6] bg-[#F7F5F0] dark:border-[#2C201C] dark:bg-[#140D0B] font-mono text-[10px]"
                                  >
                                    {c.caseNo.slice(-4)} · {c.client.name.split(' ')[0]}
                                    <button
                                      type="button"
                                      title={`Remove ${u.name} from ${c.caseNo}`}
                                      onClick={() =>
                                        handleToggleCaseAssignment(
                                          c,
                                          u,
                                          u.role === ROLES.SENIOR ? 'senior' : 'associate',
                                        )
                                      }
                                      className="text-[#9A3A22] hover:text-[#B4472F] ml-0.5"
                                    >
                                      ×
                                    </button>
                                  </span>
                                ))}
                              </div>
                              {/* Quick Assign Dropdown */}
                              {(u.role === ROLES.SENIOR || u.role === ROLES.ASSOCIATE) && (
                                <select
                                  aria-label={`Assign case to ${u.name}`}
                                  value=""
                                  onChange={(e) => {
                                    const targetCase = liveCases.find((x) => x.id === e.target.value);
                                    if (targetCase) {
                                      handleToggleCaseAssignment(
                                        targetCase,
                                        u,
                                        u.role === ROLES.SENIOR ? 'senior' : 'associate',
                                      );
                                    }
                                  }}
                                  className="h-7 px-2 font-mono text-[10px] bg-white border border-[#DED6C6] text-[#5A5048] dark:bg-[#140D0B] dark:border-[#291E1A] dark:text-[#9E9289]"
                                >
                                  <option value="">+ Assign / Remove Case…</option>
                                  {liveCases.map((c) => {
                                    const key = u.role === ROLES.SENIOR ? 'seniorIds' : 'associateIds';
                                    const has = c.team[key].includes(u.id);
                                    return (
                                      <option key={c.id} value={c.id}>
                                        {has ? '✓ ' : '+ '} {c.caseNo} — {c.client.name}
                                      </option>
                                    );
                                  })}
                                </select>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <StatusChip status={u.active ? 'ACTIVE' : 'DEACTIVATED'} />
                          {!u.active && (
                            <div className="font-mono text-[9px] text-[#9A3A22] dark:text-[#E58A6F] mt-1">
                              ERR_403 AT GATEWAY
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2.5">
                            <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#6E655F] dark:text-[#9E9289]">
                              {u.active ? 'Active' : 'Blocked'}
                            </span>
                            <Toggle
                              id={`toggle-user-${u.id}`}
                              checked={u.active}
                              disabled={isSelf}
                              label={`Toggle active status for ${u.name}`}
                              onChange={(next) => handleToggleActive(u, next)}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'matrix' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Case Selector Column */}
          <div className="lg:col-span-5 panel p-4 space-y-2.5">
            <div className="lbl px-1">Select Case / Loan Settlement Mandate</div>
            <div className="divide-y divide-[#EFEAE1] dark:divide-[#261B18] max-h-[460px] overflow-y-auto">
              {liveCases.map((c) => {
                const active = selectedCase?.id === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setSelectedCaseId(c.id)}
                    className={cx(
                      'w-full text-left p-3 transition-colors flex items-start justify-between gap-2',
                      active
                        ? 'bg-[#FBF5E8] border-l-[3px] border-l-[#B5893D] dark:bg-[#1F1610] dark:border-l-[#C89D4F]'
                        : 'hover:bg-[#F7F5F0] dark:hover:bg-[#140D0B]',
                    )}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] text-[#B5893D] dark:text-[#C89D4F]">{c.caseNo}</div>
                      <div className="text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6] truncate">
                        {c.client.name}
                      </div>
                      <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] truncate">
                        {c.lender.bank} · {c.loan.type}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <span className="font-mono text-[10px] px-1.5 py-0.5 border border-[#DED6C6] dark:border-[#2C201C]">
                        {c.team.seniorIds.length} SNR · {c.team.associateIds.length} ASC
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Assignment Controls for Selected Case */}
          <div className="lg:col-span-7 space-y-4">
            {selectedCase ? (
              <div className="panel p-6 space-y-6">
                <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[#EFEAE1] dark:border-[#261B18]">
                  <div>
                    <div className="micro">{selectedCase.caseNo} · {selectedCase.legal?.forum}</div>
                    <h3 className="text-[18px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-1">
                      {selectedCase.client.name}
                    </h3>
                    <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289]">
                      {selectedCase.lender.bank} ({selectedCase.lender.branch}) · LAN: {selectedCase.loan.accountNo}
                    </p>
                  </div>
                  <StatusChip status={selectedCase.status} />
                </div>

                {/* Senior Associates Section */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="lbl">Assigned Senior Associates (Lead Counsel)</span>
                    <span className="micro">{selectedCase.team.seniorIds.length} Assigned</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {seniors.map((s) => {
                      const assigned = selectedCase.team.seniorIds.includes(s.id);
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => handleToggleCaseAssignment(selectedCase, s, 'senior')}
                          className={cx(
                            'p-3 border text-left flex items-center justify-between gap-3 transition-all',
                            assigned
                              ? 'border-[#18795B] bg-[#EFFAF5] dark:border-[#2A8A6A] dark:bg-[#11241E]'
                              : 'border-[#E0D8C8] bg-white hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B]',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={s.name} size={28} />
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold truncate">{s.name}</div>
                              <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#8A7E74] truncate">{s.dept}</div>
                            </div>
                          </div>
                          <span className={cx(
                            'font-mono text-[10px] uppercase px-2 py-0.5 border shrink-0',
                            assigned
                              ? 'border-[#18795B] text-[#18795B] dark:border-[#4CC39A] dark:text-[#4CC39A]'
                              : 'border-[#DED6C6] text-[#7A7067] dark:border-[#3A2B25]',
                          )}>
                            {assigned ? '✓ Assigned' : '+ Assign'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Associates Section */}
                <div>
                  <div className="flex items-center justify-between mb-2.5">
                    <span className="lbl">Assigned Associates (Case Execution Pool)</span>
                    <span className="micro">{selectedCase.team.associateIds.length} Assigned</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {associates.map((a) => {
                      const assigned = selectedCase.team.associateIds.includes(a.id);
                      return (
                        <button
                          key={a.id}
                          type="button"
                          onClick={() => handleToggleCaseAssignment(selectedCase, a, 'associate')}
                          className={cx(
                            'p-3 border text-left flex items-center justify-between gap-3 transition-all',
                            assigned
                              ? 'border-[#C59B52] bg-[#FBF5E8] dark:border-[#9E7B3B] dark:bg-[#1F1610]'
                              : 'border-[#E0D8C8] bg-white hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B]',
                          )}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar name={a.name} size={28} />
                            <div className="min-w-0">
                              <div className="text-[13px] font-semibold truncate">{a.name}</div>
                              <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#8A7E74] truncate">{a.dept}</div>
                            </div>
                          </div>
                          <span className={cx(
                            'font-mono text-[10px] uppercase px-2 py-0.5 border shrink-0',
                            assigned
                              ? 'border-[#C59B52] text-[#7A5A22] dark:border-[#C89D4F] dark:text-[#C89D4F]'
                              : 'border-[#DED6C6] text-[#7A7067] dark:border-[#3A2B25]',
                          )}>
                            {assigned ? '✓ Assigned' : '+ Assign'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            ) : (
              <Empty title="No Case Selected" body="Choose a case from the left panel to manage its assigned legal pool." />
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default function ManageUsers() {
  return (
    <div>
      <PageHeader
        code="MODULE 03 // USER & CLEARANCE GOVERNANCE"
        title="Manage Signatory Users & Case Pools"
        subtitle="Assign Senior Associates and Associates to Loan Settlement mandates, adjust RBAC clearance tiers, or revoke gateway credentials immediately."
      />
      <ManageUsersContent />
    </div>
  );
}
