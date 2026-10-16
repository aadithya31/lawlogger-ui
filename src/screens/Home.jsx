import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, CheckCircle2, Eye, FilePlus2, FileSpreadsheet,
  FileText, FolderSearch, Lock, Search, Shield, ShieldAlert, ShieldCheck,
  SlidersHorizontal, Sparkles, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { ROLES } from '../lib/rbac';
import { fmtDate, haircutPct, inr, inrCr } from '../data/fields';
import {
  Avatar, CornerBrackets, Drawer, Empty, GoldPill, LockedBadge,
  RoleBadge, StatusChip, cx,
} from '../components/ui/primitives';
import { ManageUsersContent } from './ManageUsers';

export default function Home() {
  const nav = useNavigate();
  const {
    user, role, can, visibleCases, db, userById, pendingForMe, toast,
  } = useAuth();

  const portfolioRef = useRef(null);
  const [portfolioOpen, setPortfolioOpen] = useState(true);
  const [usersDrawerOpen, setUsersDrawerOpen] = useState(false);
  const [clearanceWarning, setClearanceWarning] = useState(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [useCrores, setUseCrores] = useState(true);

  const isGlobalScope = can('case.viewAll');
  const canOnboard = can('case.create');
  const canManageUsers = can('users.manage');

  const filteredCases = useMemo(() => {
    return visibleCases.filter((c) => {
      if (statusFilter !== 'ALL' && c.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hay = `${c.caseNo} ${c.client.name} ${c.client.pan} ${c.lender.bank} ${c.loan.accountNo} ${c.legal?.forum || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [visibleCases, search, statusFilter]);

  const totalOutstanding = useMemo(
    () => visibleCases.reduce((sum, c) => sum + (Number(c.loan?.outstanding) || 0), 0),
    [visibleCases],
  );
  const totalOts = useMemo(
    () => visibleCases.reduce((sum, c) => sum + (Number(c.ots?.amount) || 0), 0),
    [visibleCases],
  );

  const fmtMoney = (val) => (useCrores && Number(val) >= 10000000 ? inrCr(val) : inr(val));

  const handleOnboardClick = () => {
    if (!canOnboard) {
      toast({
        priority: 'NORMAL',
        title: 'Associate Clearance Notice',
        body: 'Opening Onboarding Form in Restricted / Draft Preview mode. Direct case creation requires Senior Associate or Managing Partner clearance.',
      });
    }
    nav('/onboard');
  };

  const handleCheckClientClick = () => {
    setPortfolioOpen(true);
    setTimeout(() => {
      portfolioRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleManageUsersClick = () => {
    if (!canManageUsers) {
      setClearanceWarning(
        `Access Denied for ${role}: User & Clearance Governance is restricted exclusively to Managing Partner and Technical Admin signatories.`,
      );
      toast({
        priority: 'HIGH',
        title: 'CLEARANCE WARNING · RBAC_403',
        body: `${role} cannot access Manage Users. Requires Managing Partner or Technical Admin clearance.`,
      });
      return;
    }
    setClearanceWarning(null);
    setUsersDrawerOpen(true);
  };

  return (
    <div className="space-y-8">
      {/* Executive Header Banner */}
      <section className="relative panel p-7 lg:p-9 overflow-hidden animate-rise">
        <CornerBrackets />
        <div className="h-[3px] bg-[#B5893D] dark:bg-[#C89D4F] -mx-7 lg:-mx-9 -mt-7 lg:-mt-9 mb-6" />

        <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-[#EFEAE1] dark:border-[#261B18]">
          <div className="flex flex-wrap items-center gap-2.5">
            <GoldPill>
              <span className="w-1.5 h-1.5 rounded-full bg-[#18795B] dark:bg-[#4CC39A]" />
              ENCLAVE COMMAND TERMINAL // MODULE 00
            </GoldPill>
            <RoleBadge role={role} />
            <span
              id="pool-scope-badge"
              className={cx(
                'inline-flex items-center gap-1.5 border px-2.5 py-0.5 font-mono text-[10px] tracking-[0.14em] uppercase',
                isGlobalScope
                  ? 'border-[#C59B52] bg-[#FBF5E8] text-[#7A5A22] dark:border-[#5C4524] dark:bg-[#1F1610] dark:text-[#C89D4F]'
                  : 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
              )}
            >
              <Shield size={11} />
              {isGlobalScope ? 'GLOBAL ENCLAVE ACCESS' : 'ASSIGNED POOL ONLY'}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <div className="micro !text-[9px]">Authenticated Signatory</div>
              <div className="font-mono text-[12px] font-semibold text-[#181210] dark:text-[#F4EFE6]">
                {user?.name} <span className="text-[#8C8177] dark:text-[#6E635B]">({user?.barId || user?.empId})</span>
              </div>
            </div>
            <Avatar name={user?.name || 'User'} size={36} />
          </div>
        </div>

        <div className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <div className="micro mb-2 flex items-center gap-2">
              <span className="w-2 h-2 bg-[#B5893D] dark:bg-[#C89D4F]" />
              CHANCERY DEBT RESTRUCTURING &amp; OTS WORKBENCH
            </div>
            <h1
              id="terminal-heading"
              className="text-[32px] sm:text-[38px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] leading-[1.1]"
            >
              What&apos;s on your Mind?
            </h1>
            <p className="text-[14px] text-[#6E655F] dark:text-[#9E9289] mt-2.5 max-w-2xl leading-relaxed">
              Select a primary operational workflow below. All case mutations, settlement instruments, and signatory clearance changes are cryptographically logged to the enclave audit trail.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-3 gap-2.5">
            <div className="subpanel p-3">
              <div className="micro !text-[9px]">Visible Pool</div>
              <div className="font-mono text-[20px] font-bold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                {String(visibleCases.length).padStart(2, '0')}
              </div>
              <div className="font-mono text-[9px] text-[#7A7067] dark:text-[#8A7E74] uppercase">Mandates</div>
            </div>
            <div className="subpanel p-3">
              <div className="micro !text-[9px]">Pool Dues</div>
              <div className="font-mono text-[16px] font-bold text-[#B5893D] dark:text-[#C89D4F] mt-1 truncate">
                {inrCr(totalOutstanding)}
              </div>
              <div className="font-mono text-[9px] text-[#7A7067] dark:text-[#8A7E74] uppercase">Outstanding</div>
            </div>
            <div className="subpanel p-3">
              <div className="micro !text-[9px]">Proposed OTS</div>
              <div className="font-mono text-[16px] font-bold text-[#18795B] dark:text-[#4CC39A] mt-1 truncate">
                {inrCr(totalOts)}
              </div>
              <div className="font-mono text-[9px] text-[#7A7067] dark:text-[#8A7E74] uppercase">Settlement</div>
            </div>
          </div>
        </div>
      </section>

      {/* Clearance Warning Banner if Associate / Senior Associate clicks Manage Users */}
      {clearanceWarning && (
        <div
          role="alert"
          id="home-clearance-warning"
          className="panel p-4 border-l-[3px] border-l-[#B4472F] dark:border-l-[#D25A3E] bg-[#FCF1EC] dark:bg-[#1F0E0B] flex items-start justify-between gap-4 animate-rise"
        >
          <div className="flex items-start gap-3">
            <ShieldAlert size={18} className="text-[#B4472F] dark:text-[#E58A6F] mt-0.5 shrink-0" />
            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#9A3A22] dark:text-[#E58A6F]">
                ERR_403 · CLEARANCE WARNING · RESTRICTED MODULE
              </div>
              <div className="text-[13px] font-semibold text-[#181210] dark:text-[#F4EFE6] mt-0.5">
                {clearanceWarning}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setClearanceWarning(null)}
            className="font-mono text-[10px] uppercase text-[#9A3A22] dark:text-[#E58A6F] hover:underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 3 Primary Interactive Command Cards */}
      <section aria-label="Primary Command Cards" className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card 1: Onboard a Client */}
        <div
          id="card-onboard-client"
          onClick={handleOnboardClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleOnboardClick()}
          className="group relative panel p-6 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C59B52] dark:hover:border-[#C89D4F]"
        >
          <div className="h-[3px] bg-[#B5893D] dark:bg-[#C89D4F] -mx-6 -mt-6 mb-5" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] tracking-[0.15em] uppercase px-2 py-0.5 border border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]">
                CMD // 01
              </span>
              {canOnboard ? (
                <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#18795B] dark:text-[#4CC39A] flex items-center gap-1">
                  <CheckCircle2 size={11} /> Direct Onboarding
                </span>
              ) : (
                <LockedBadge>Associate · Restricted</LockedBadge>
              )}
            </div>

            <div className="mt-5 flex items-center gap-3">
              <div className="w-11 h-11 flex items-center justify-center border border-[#DFD5C3] bg-[#FBF5E8] text-[#B5893D] dark:border-[#4A3728] dark:bg-[#1F1610] dark:text-[#C89D4F]">
                <FilePlus2 size={20} />
              </div>
              <div>
                <h2 className="text-[19px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">
                  Onboard a Client
                </h2>
                <div className="micro !text-[9px] mt-0.5">CBS · CIBIL · MCA21 Federated Intake</div>
              </div>
            </div>

            <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-4 leading-relaxed">
              Register a new corporate or retail borrower mandate, auto-populate facility &amp; NPA figures from CBS/CIBIL/MCA registries, and assign the legal restructuring pool.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EFEAE1] dark:border-[#261B18] flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#7A5A22] dark:text-[#C89D4F] group-hover:underline">
              {canOnboard ? 'Launch Onboarding Form' : 'Inspect Onboarding Schema'}
            </span>
            <ArrowRight size={15} className="text-[#B5893D] dark:text-[#C89D4F] transition-transform group-hover:translate-x-1" />
          </div>
        </div>

        {/* Card 2: Check on the Client / Loan Settlement */}
        <div
          id="card-check-client"
          onClick={handleCheckClientClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleCheckClientClick()}
          className="group relative panel p-6 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:border-[#18795B] dark:hover:border-[#4CC39A]"
        >
          <div className="h-[3px] bg-[#18795B] dark:bg-[#4CC39A] -mx-6 -mt-6 mb-5" />
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] tracking-[0.15em] uppercase px-2 py-0.5 border border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]">
                CMD // 02
              </span>
              <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#5A5048] dark:text-[#9E9289]">
                {visibleCases.length} Mandate(s) in Scope
              </span>
            </div>

            <div className="mt-5 flex items-center gap-3">
              <div className="w-11 h-11 flex items-center justify-center border border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]">
                <FolderSearch size={20} />
              </div>
              <div>
                <h2 className="text-[19px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">
                  Check on the Client / Loan Settlement
                </h2>
                <div className="micro !text-[9px] mt-0.5">Portfolio Ledger · DOCX Preview · Update Terms</div>
              </div>
            </div>

            <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-4 leading-relaxed">
              Inspect active Loan Settlement files within your RBAC pool scope, generate &amp; download Sanction Letter / DRT Joint Compromise `.docx` instruments, or update OTS terms.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EFEAE1] dark:border-[#261B18] flex items-center justify-between">
            <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#18795B] dark:text-[#4CC39A] group-hover:underline">
              Open Portfolio Table ({visibleCases.length})
            </span>
            <ArrowRight size={15} className="text-[#18795B] dark:text-[#4CC39A] transition-transform group-hover:translate-x-1" />
          </div>
        </div>

        {/* Card 3: Manage Users */}
        <div
          id="card-manage-users"
          onClick={handleManageUsersClick}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && handleManageUsersClick()}
          className={cx(
            'group relative panel p-6 flex flex-col justify-between cursor-pointer transition-all duration-200 hover:-translate-y-0.5',
            canManageUsers
              ? 'hover:border-[#C59B52] dark:hover:border-[#C89D4F]'
              : 'opacity-95 border-[#E2B4A6] dark:border-[#5A2A1F]',
          )}
        >
          <div className={cx('h-[3px] -mx-6 -mt-6 mb-5', canManageUsers ? 'bg-[#B5893D] dark:bg-[#C89D4F]' : 'bg-[#B4472F] dark:bg-[#D25A3E]')} />
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] tracking-[0.15em] uppercase px-2 py-0.5 border border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]">
                CMD // 03
              </span>
              {canManageUsers ? (
                <span className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#18795B] dark:text-[#4CC39A] flex items-center gap-1">
                  <ShieldCheck size={11} /> MP / Admin Unlocked
                </span>
              ) : (
                <LockedBadge>Locked · MP / Admin Only</LockedBadge>
              )}
            </div>

            <div className="mt-5 flex items-center gap-3">
              <div className={cx(
                'w-11 h-11 flex items-center justify-center border',
                canManageUsers
                  ? 'border-[#DFD5C3] bg-[#FBF5E8] text-[#B5893D] dark:border-[#4A3728] dark:bg-[#1F1610] dark:text-[#C89D4F]'
                  : 'border-[#E2B4A6] bg-[#FCF1EC] text-[#B4472F] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
              )}>
                {canManageUsers ? <Users size={20} /> : <Lock size={20} />}
              </div>
              <div>
                <h2 className="text-[19px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">
                  Manage Users
                </h2>
                <div className="micro !text-[9px] mt-0.5">Pool Assignment &amp; Gateway Deactivation</div>
              </div>
            </div>

            <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-4 leading-relaxed">
              Assign or remove Senior Associates and Associates across Loan Settlement cases, or immediately deactivate signatory credentials to block Screen 1 login access.
            </p>
          </div>

          <div className="mt-6 pt-4 border-t border-[#EFEAE1] dark:border-[#261B18] flex items-center justify-between">
            <span className={cx(
              'font-mono text-[10px] tracking-[0.14em] uppercase group-hover:underline',
              canManageUsers ? 'text-[#7A5A22] dark:text-[#C89D4F]' : 'text-[#9A3A22] dark:text-[#E58A6F]',
            )}>
              {canManageUsers ? `Open User & Clearance Console (${db.users.length})` : 'Clearance Required (MP / Admin)'}
            </span>
            <ArrowRight size={15} className={cx('transition-transform group-hover:translate-x-1', canManageUsers ? 'text-[#B5893D] dark:text-[#C89D4F]' : 'text-[#9A3A22] dark:text-[#E58A6F]')} />
          </div>
        </div>
      </section>

      {/* Interactive Client & Loan Settlement Portfolio Table */}
      {portfolioOpen && (
        <section ref={portfolioRef} id="client-portfolio-section" className="panel animate-rise scroll-mt-6">
          <div className="p-6 border-b border-[#EFEAE1] dark:border-[#261B18] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="micro flex items-center gap-2">
                <span className="w-2 h-2 bg-[#18795B] dark:bg-[#4CC39A]" />
                LIVE ENCLAVE LEDGER // {isGlobalScope ? 'GLOBAL PORTFOLIO' : 'ASSIGNED POOL'}
              </div>
              <h2 className="text-[20px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-1">
                Client &amp; Loan Settlement Portfolio
              </h2>
              <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                Showing {filteredCases.length} of {visibleCases.length} accessible case mandates for <strong>{user?.name}</strong> ({role}).
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                id="toggle-inr-unit"
                onClick={() => setUseCrores((c) => !c)}
                className="btn-ghost h-9 px-3 text-[10px]"
              >
                Unit: {useCrores ? '₹ Crores (Cr)' : '₹ Exact INR'}
              </button>
              <button
                type="button"
                onClick={() => nav('/docx')}
                className="btn-gold h-9 px-3.5 text-[10px]"
              >
                <FileText size={13} /> Open DOCX Previewer (Screen 5)
              </button>
              {canManageUsers && (
                <button
                  type="button"
                  onClick={() => setUsersDrawerOpen(true)}
                  className="btn-primary h-9 px-3.5 text-[10px]"
                >
                  <Users size={13} /> Manage Pool &amp; Users
                </button>
              )}
            </div>
          </div>

          {/* Search & Status Filters */}
          <div className="px-6 py-3.5 bg-[#F7F5F0] dark:bg-[#140D0B] border-b border-[#EFEAE1] dark:border-[#261B18] flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[240px]">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B]" />
              <input
                id="portfolio-search"
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by Case No, Borrower Name, PAN, Lender Bank, LAN, or DRT/NCLT Bench…"
                className="field pl-9 h-9 text-[12px] bg-white dark:bg-[#18100E]"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {['ALL', 'ACTIVE', 'PENDING_APPROVAL', 'FINALIZED'].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={cx(
                    'h-9 px-3 font-mono text-[10px] tracking-[0.12em] uppercase border transition-colors',
                    statusFilter === st
                      ? 'bg-[#18110F] text-white border-[#18110F] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:border-[#F4EFE6]'
                      : 'bg-white text-[#5A5048] border-[#E0D8C8] hover:border-[#C59B52] dark:bg-[#18100E] dark:text-[#9E9289] dark:border-[#2E211D]',
                  )}
                >
                  {st === 'ALL' ? 'All' : st.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* Table */}
          {filteredCases.length === 0 ? (
            <Empty
              icon={FolderSearch}
              title="No Matching Loan Settlement Mandates"
              body="No cases match your current search filter or RBAC pool assignment."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#E6DFD1] dark:border-[#261B18] bg-[#FBF9F4] dark:bg-[#160E0D]">
                    <th className="py-3 px-4 lbl !text-[10px]">Case Reference</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Client / Borrower</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Lender &amp; Facility</th>
                    <th className="py-3 px-4 lbl !text-[10px] text-right">Outstanding</th>
                    <th className="py-3 px-4 lbl !text-[10px] text-right">Proposed OTS</th>
                    <th className="py-3 px-4 lbl !text-[10px] text-center">Haircut</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Assigned Pool</th>
                    <th className="py-3 px-4 lbl !text-[10px]">Status</th>
                    <th className="py-3 px-4 lbl !text-[10px] text-right">Actions (Screen 5 / 6)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1] dark:divide-[#261B18]">
                  {filteredCases.map((c) => {
                    const teamMembers = [
                      ...c.team.seniorIds.map((id) => userById(id)).filter(Boolean),
                      ...c.team.associateIds.map((id) => userById(id)).filter(Boolean),
                    ];
                    const hPct = haircutPct(c);

                    return (
                      <tr
                        key={c.id}
                        className="hover:bg-[#FBF9F4] dark:hover:bg-[#1C1311] transition-colors"
                      >
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="font-mono text-[12px] font-bold text-[#B5893D] dark:text-[#C89D4F]">
                            {c.caseNo}
                          </div>
                          <div className="font-mono text-[10px] text-[#7A7067] dark:text-[#8A7E74] mt-0.5">
                            {c.legal?.forum || 'DRT Mumbai-I'}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-[13px] font-bold text-[#181210] dark:text-[#F4EFE6]">
                            {c.client.name}
                          </div>
                          <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                            PAN: {c.client.pan} {c.client.cin ? `· CIN: ${c.client.cin}` : ''}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="text-[13px] font-medium text-[#181210] dark:text-[#F4EFE6]">
                            {c.lender.bank}
                          </div>
                          <div className="font-mono text-[10px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                            {c.loan.type} · LAN: {c.loan.accountNo}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-[12px] text-[#5A5048] dark:text-[#9E9289] whitespace-nowrap">
                          {fmtMoney(c.loan.outstanding)}
                        </td>

                        <td className="py-3.5 px-4 text-right font-mono text-[12px] font-bold text-[#18795B] dark:text-[#4CC39A] whitespace-nowrap">
                          {fmtMoney(c.ots.amount)}
                        </td>

                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          <span className="font-mono text-[11px] px-2 py-0.5 border border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]">
                            {hPct}%
                          </span>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1 flex-wrap">
                            {teamMembers.length === 0 ? (
                              <span className="font-mono text-[10px] text-[#8C8177]">Unassigned</span>
                            ) : (
                              teamMembers.map((m) => (
                                <span key={m.id} title={`${m.name} (${m.role})`}>
                                  <Avatar name={m.name} size={24} />
                                </span>
                              ))
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <StatusChip status={c.status} />
                        </td>

                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              id={`btn-docx-${c.id}`}
                              onClick={() => nav(`/docx/${c.id}`)}
                              className="btn-gold h-8 px-2.5 text-[10px]"
                              title="Open Screen 5 Interactive DOCX Previewer"
                            >
                              <FileText size={12} /> DOCX Preview
                            </button>
                            <button
                              type="button"
                              id={`btn-update-${c.id}`}
                              onClick={() => nav(`/cases?caseId=${c.id}`)}
                              className="btn-ghost h-8 px-2.5 text-[10px]"
                              title="Open Screen 6 Update Client View"
                            >
                              Update <ArrowUpRight size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* Manage Users Drawer */}
      <Drawer
        open={usersDrawerOpen}
        onClose={() => setUsersDrawerOpen(false)}
        code="MODULE 03 // ENCLAVE GOVERNANCE DRAWER"
        title="Manage Signatory Users & Case Pool Clearance"
        width="max-w-[1100px]"
        right={
          <button
            type="button"
            onClick={() => { setUsersDrawerOpen(false); nav('/users'); }}
            className="btn-ghost h-8 px-3 text-[10px]"
          >
            Open Full Page View <ArrowUpRight size={12} />
          </button>
        }
      >
        <ManageUsersContent compact />
      </Drawer>
    </div>
  );
}
