import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight, Building2, CheckCircle2, CloudDownload, Database, FilePlus2,
  FileText, FolderCheck, Landmark, Lock, Paperclip, Percent, Plus, Scale,
  ShieldAlert, Sparkles, Trash2, Users,
} from 'lucide-react';
import { useAuth } from '../context/AuthAndRBACContext';
import { ROLES } from '../lib/rbac';
import {
  BANKS, FORUMS, LOAN_TYPES, emptyCase, fromCr, haircutPct,
  inr, inrCr, toCr, validateCase,
} from '../data/fields';
import { fetchRegistry, getRoutingSourcesForEntity } from '../data/registry';
import { identifyEntity, useIdentifierDetector } from '../lib/identifierDetector';
import IdentifierInput from '../components/ui/IdentifierInput';
import {
  Avatar, CornerBrackets, FormField, GoldPill, LockedBadge,
  PageHeader, RoleBadge, SectionCard, cx,
} from '../components/ui/primitives';

const SAMPLE_IDENTIFIERS = [
  { label: 'CIN (21)', value: 'U72900KA2020PTC123456' },
  { label: 'Company PAN (C)', value: 'AADCD8823K' },
  { label: 'Individual PAN (P)', value: 'ABVPS4812K' },
  { label: 'LLP / Firm PAN (F)', value: 'AALFS7731D' },
];

const INITIAL_DOCS = [
  { id: 'd1', name: 'Board_Resolution_Authorized_Signatory.pdf', category: 'KYC / MCA21', size: '418 KB', uploadedAt: '2026-10-15' },
  { id: 'd2', name: 'NPA_Demand_Notice_Sec13_2_SARFAESI.pdf', category: 'Lender Notice', size: '1.14 MB', uploadedAt: '2026-10-15' },
];

export default function OnboardClient() {
  const nav = useNavigate();
  const {
    db, user, role, can, createCase, toast, devMode,
  } = useAuth();

  const canCreate = can('case.create');
  const canManageTeam = can('case.manageTeam');

  const [data, setData] = useState(() => {
    const base = emptyCase();
    const nextSeq = String((db.caseSeq || 190) + 1).padStart(4, '0');
    base.legal.caseRef = `VCA/REF/2026/${nextSeq}`;
    base.legal.forum = FORUMS[0];
    return base;
  });

  const [unitMode, setUnitMode] = useState('CR'); // 'CR' | 'INR'
  const {
    value: registryQuery,
    setValue: setRegistryQuery,
    result: registryDetection,
  } = useIdentifierDetector('', { expectedType: 'ANY', maxLength: 21 });
  const [fetching, setFetching] = useState(false);
  const [resolvedSources, setResolvedSources] = useState([]);
  const [cibilBadge, setCibilBadge] = useState('');
  const [errors, setErrors] = useState({});

  const routingSources = useMemo(
    () => getRoutingSourcesForEntity(registryDetection),
    [registryDetection],
  );

  // Pool assignment state
  const [seniorIds, setSeniorIds] = useState(() =>
    role === ROLES.SENIOR && user ? [user.id] : ['u03'],
  );
  const [associateIds, setAssociateIds] = useState(['u05']);
  const [docs, setDocs] = useState(INITIAL_DOCS);
  const [newDocName, setNewDocName] = useState('');
  const [newDocCategory, setNewDocCategory] = useState('OTS Proposal Draft');

  const seniors = useMemo(
    () => db.users.filter((u) => u.role === ROLES.SENIOR && u.active),
    [db.users],
  );
  const associates = useMemo(
    () => db.users.filter((u) => u.role === ROLES.ASSOCIATE && u.active),
    [db.users],
  );

  const setField = (section, key, val) => {
    setData((prev) => ({
      ...prev,
      [section]: { ...prev[section], [key]: val },
    }));
    setErrors((prev) => ({ ...prev, [`${section}.${key}`]: undefined }));
  };

  const handleMoneyChange = (section, key, rawInput) => {
    if (rawInput === '') {
      setField(section, key, '');
      return;
    }
    const num = Number(rawInput);
    if (isNaN(num)) return;
    const rupees = unitMode === 'CR' ? fromCr(num) : Math.round(num);
    setField(section, key, rupees);
  };

  const displayMoneyInput = (rupeeVal) => {
    if (rupeeVal === '' || rupeeVal == null) return '';
    return unitMode === 'CR' ? toCr(rupeeVal) : rupeeVal;
  };

  const computedHaircut = useMemo(() => haircutPct(data), [data]);

  const applyTargetHaircut = (pctStr) => {
    const pct = Number(pctStr);
    const out = Number(data.loan.outstanding);
    if (isNaN(pct) || pct < 0 || pct > 99 || !out) return;
    const nextOts = Math.round(out * (1 - pct / 100));
    const nextUpfront = Math.round(nextOts * 0.25);
    setData((prev) => ({
      ...prev,
      ots: { ...prev.ots, amount: nextOts, upfront: nextUpfront },
    }));
  };

  const handleFetchRegistry = async () => {
    const check = identifyEntity(registryQuery, { blurred: true });
    if (registryQuery && !check.isValid) {
      toast({
        priority: 'HIGH',
        title: 'Invalid Identifier Format',
        body: check.errorMessage || 'Please enter a valid 10-character PAN or 21-character CIN before querying the registry.',
      });
      return;
    }

    setFetching(true);
    setResolvedSources([]);
    const profile = await fetchRegistry(registryQuery, (stepKey) => {
      setResolvedSources((prev) => [...prev, stepKey]);
    });
    if (!profile) {
      setFetching(false);
      toast({
        priority: 'HIGH',
        title: 'Registry Service Unreachable',
        body: 'Direct backend mode (devMode=False) is active and no registry record was returned from the backend.',
      });
      return;
    }
    const nextSeq = String((db.caseSeq || 190) + 1).padStart(4, '0');
    const routeSummary = check.isValid && check.routeLabel ? ` [Route: ${check.routeLabel}]` : '';
    setData({
      client: { ...emptyCase().client, ...profile.client },
      lender: { ...emptyCase().lender, ...profile.lender },
      loan: { ...emptyCase().loan, ...profile.loan },
      ots: { ...emptyCase().ots, ...profile.ots },
      legal: {
        caseRef: `VCA/REF/2026/${nextSeq}`,
        forum: profile.legal?.forum || FORUMS[0],
        forumCaseNo: profile.legal?.forumCaseNo || `OA/${nextSeq}/2026`,
      },
      sop: { ...emptyCase().sop, ...(profile.sop || {}) },
      notes: `Auto-populated via Federated Registry (${profile.cibil || 'Verified'})${routeSummary}.`,
    });
    setCibilBadge(profile.cibil || 'CMR-7 Verified');
    setErrors({});
    setFetching(false);
    toast({
      title: 'Registry Fetch Complete',
      body: `Populated ${profile.client.name} (${profile.lender.bank})${check.isValid ? ` via ${check.routeLabel}` : ' from CBS, CIBIL Commercial & MCA21'}.`,
    });
  };

  const handleAddDoc = () => {
    const clean = newDocName.trim();
    if (!clean) return;
    const fileName = clean.includes('.') ? clean : `${clean}.pdf`;
    setDocs((prev) => [
      ...prev,
      {
        id: `d_${Date.now()}`,
        name: fileName,
        category: newDocCategory,
        size: `${Math.floor(180 + Math.random() * 750)} KB`,
        uploadedAt: new Date().toISOString().slice(0, 10),
      },
    ]);
    setNewDocName('');
  };

  const handleFileInput = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocs((prev) => [
      ...prev,
      {
        id: `d_${Date.now()}`,
        name: file.name,
        category: newDocCategory,
        size: `${Math.max(1, Math.round(file.size / 1024))} KB`,
        uploadedAt: new Date().toISOString().slice(0, 10),
      },
    ]);
    e.target.value = '';
  };

  const sec1Complete = Boolean(data.client.name && data.client.pan && data.client.phone && data.client.address);
  const sec2Complete = Boolean(data.lender.bank && data.lender.branch && data.loan.accountNo && data.loan.type);
  const sec3Complete = Boolean(data.loan.principal && data.loan.outstanding && data.ots.amount);
  const sec4Complete = Boolean(data.legal.caseRef && data.legal.forum && seniorIds.length > 0);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!canCreate) {
      toast({
        priority: 'HIGH',
        title: 'Clearance Restriction',
        body: 'Associate role cannot directly onboard new cases. Switch to Senior Associate, Managing Partner, or Technical Admin.',
      });
      return;
    }

    const vErrors = validateCase(data);
    if (Object.keys(vErrors).length > 0) {
      setErrors(vErrors);
      toast({
        priority: 'HIGH',
        title: 'Validation Failed',
        body: `Please resolve ${Object.keys(vErrors).length} required/invalid field(s) highlighted in the form.`,
      });
      return;
    }

    const team = {
      seniorIds,
      associateIds: canManageTeam ? associateIds : [],
    };
    const res = createCase(data, team, {
      requestedAssociateIds: role === ROLES.SENIOR ? associateIds : [],
      docs,
    });

    if (res.ok) {
      toast({
        title: 'Client Mandate Onboarded',
        body: `${data.client.name} registered as ${res.caseNo}${res.pendingAssign ? ` (${res.pendingAssign} Associate request routed to MP)` : ''}.`,
      });
      nav(`/cases?caseId=${res.id}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <PageHeader
        code="CLIENT & LOAN SETTLEMENT ONBOARDING"
        title="Onboard Corporate / Retail Client Mandate"
        subtitle="Ingest verified KYC, CBS loan ledger, and OTS financial restructuring parameters into the enclave registry."
        right={
          <div className="flex items-center gap-2">
            <RoleBadge role={role} />
            {!canCreate && <LockedBadge>View / Draft Only</LockedBadge>}
          </div>
        }
      />

      {/* Associate RBAC Restriction Notice */}
      {!canCreate && (
        <div
          role="alert"
          className="panel p-4 border-l-[3px] border-l-[#C2852B] bg-[#FDF6E7] dark:bg-[#1F1609] flex items-start gap-3"
        >
          <ShieldAlert size={18} className="text-[#B0761E] dark:text-[#E0A040] mt-0.5 shrink-0" />
          <div>
            <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8A5A12] dark:text-[#E0A040]">
              RBAC POLICY · ASSOCIATE CLEARANCE
            </div>
            <p className="text-[12px] text-[#5A5048] dark:text-[#9E9289] mt-0.5">
              You are viewing the Onboarding Engine as an <strong>Associate</strong>. You may test the CBS / CIBIL / MCA Registry Auto-Populate workflow below, but committing a new case requires <strong>Senior Associate</strong>, <strong>Managing Partner</strong>, or <strong>Technical Admin</strong> clearance.
            </p>
          </div>
        </div>
      )}

      {/* Federated CBS / CIBIL / MCA Registry Auto-Populate Console */}
      <section className="relative panel p-6 border-l-[3px] border-l-[#B5893D] dark:border-l-[#C89D4F] animate-rise">
        <CornerBrackets />
        <div className="space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <GoldPill>
                  <Database size={11} className="text-[#B5893D] dark:text-[#C89D4F]" />
                  FEDERATED REGISTRY CONNECTOR
                </GoldPill>
                {cibilBadge && (
                  <span className="font-mono text-[10px] tracking-[0.12em] uppercase px-2 py-0.5 border border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]">
                    {cibilBadge}
                  </span>
                )}
              </div>
              <h2 className="text-[17px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-2">
                Fetch / Auto-Populate from CBS / CIBIL / MCA Registry
              </h2>
              <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
                Type a 10-character Income Tax PAN or 21-character MCA21 CIN for real-time entity detection &amp; downstream routing (or leave blank to cycle verified mandates).
              </p>
            </div>


          </div>

          {/* Sample Identifier Quick-Test Presets (Dev Mode Only) */}
          {devMode && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="micro !text-[9px] mr-1">Test Presets:</span>
              {SAMPLE_IDENTIFIERS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => setRegistryQuery(s.value)}
                  className={cx(
                    'h-6 px-2 font-mono text-[9px] tracking-[0.08em] uppercase border transition-colors',
                    registryQuery === s.value
                      ? 'border-[#B5893D] bg-[#FBF5E8] text-[#7A5A22] dark:border-[#C89D4F] dark:bg-[#1F1610] dark:text-[#C89D4F]'
                      : 'border-[#DED6C6] bg-[#F7F5F0] text-[#5A5048] hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B] dark:text-[#9E9289]',
                  )}
                >
                  {s.label}: {s.value}
                </button>
              ))}
              {registryQuery && (
                <button
                  type="button"
                  onClick={() => setRegistryQuery('')}
                  className="h-6 px-2 font-mono text-[9px] uppercase text-[#9A3A22] dark:text-[#E58A6F] hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          )}

          {/* Full-Width Real-Time Identifier Input Row */}
          <div className="w-full">
            <IdentifierInput
              id="registry-query-input"
              value={registryQuery}
              onChange={(sanitized) => setRegistryQuery(sanitized)}
              expectedType="ANY"
              maxLength={21}
              placeholder="Enter 10-char PAN or 21-char CIN…"
              inputClassName="h-11 w-full bg-white dark:bg-[#140D0B]"
              containerClassName="w-full"
            />
          </div>
          <button
              type="button"
              id="btn-fetch-registry"
              disabled={fetching}
              onClick={handleFetchRegistry}
              className="btn-gold h-11 px-5 text-[11px] shrink-0"
            >
              <CloudDownload size={15} className={fetching ? 'animate-bounce' : ''} />
              {fetching
                ? 'Querying CBS · CIBIL · MCA21…'
                : 'Fetch / Auto-Populate from CBS / CIBIL / MCA Registry'}
            </button>
        </div>

        {/* Source Resolution Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#EFEAE1] dark:border-[#261B18]">
          {routingSources.map((src) => {
            const done = resolvedSources.includes(src.key);
            const skipped = src.skipped;
            return (
              <div
                key={src.key}
                className={cx(
                  'p-2.5 border flex items-center justify-between transition-colors',
                  skipped
                    ? 'border-dashed border-[#DED6C6] bg-[#F7F5F0]/50 opacity-65 dark:border-[#2C201C] dark:bg-[#140D0B]/40'
                    : done
                      ? 'border-[#A3D9C6] bg-[#EFFAF5] dark:border-[#1E4638] dark:bg-[#11241E]'
                      : 'border-[#E4DEC9] bg-[#F7F5F0] dark:border-[#2C201C] dark:bg-[#140D0B]',
                )}
              >
                <div>
                  <div className="font-mono text-[11px] font-bold text-[#181210] dark:text-[#F4EFE6]">
                    {src.label}
                  </div>
                  <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74]">{src.detail}</div>
                </div>
                <span className={cx(
                  'font-mono text-[9px] tracking-[0.14em] uppercase px-2 py-0.5 border whitespace-nowrap',
                  skipped
                    ? 'border-[#E9C38C] bg-[#FDF3E3] text-[#9A5B0E] dark:border-[#6A4416] dark:bg-[#26180A] dark:text-[#F0A548]'
                    : done
                      ? 'border-[#18795B] text-[#18795B] dark:border-[#4CC39A] dark:text-[#4CC39A]'
                      : 'border-[#DED6C6] text-[#8C8177] dark:border-[#3A2B25]',
                )}>
                  {skipped ? 'SKIPPED' : done ? '✓ SYNCED' : 'STANDBY'}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Client & Borrower KYC */}
      <SectionCard
        id="sec-client-kyc"
        code="KYC"
        title="Client & Borrower KYC"
        subtitle="Corporate identification (MCA21 CIN / Income Tax PAN), registered office, and authorized signatory credentials."
        complete={sec1Complete}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FormField
            id="f-client-name"
            label="Borrower / Corporate Legal Name"
            req
            error={errors['client.name']}
            className="lg:col-span-2"
          >
            <input
              id="f-client-name"
              type="text"
              value={data.client.name}
              onChange={(e) => setField('client', 'name', e.target.value)}
              placeholder="e.g. Deccan Agro Exports Ltd."
              className={cx('field font-sans', errors['client.name'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-client-pan"
            label="Permanent Account Number (PAN)"
            req
            error={errors['client.pan']}
          >
            <IdentifierInput
              id="f-client-pan"
              expectedType="PAN"
              maxLength={10}
              value={data.client.pan}
              onChange={(val) => setField('client', 'pan', val)}
              placeholder="AADCD8823K"
              externalError={errors['client.pan']}
            />
          </FormField>

          <FormField
            id="f-client-cin"
            label="Corporate Identity Number (CIN)"
            error={errors['client.cin']}
          >
            <IdentifierInput
              id="f-client-cin"
              expectedType="CIN"
              maxLength={21}
              value={data.client.cin}
              onChange={(val) => setField('client', 'cin', val)}
              placeholder="U72900KA2020PTC123456"
              externalError={errors['client.cin']}
            />
          </FormField>

          <FormField
            id="f-client-signatory"
            label="Authorized Signatory & Designation"
            req
          >
            <input
              id="f-client-signatory"
              type="text"
              value={data.client.signatory}
              onChange={(e) => setField('client', 'signatory', e.target.value)}
              placeholder="e.g. Ms. Revathi Subramaniam, Director"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-client-aadhaar"
            label="Promoter Aadhaar (Last 4 Digits)"
            hint="Redacted UIDAI reference"
            error={errors['client.aadhaar']}
          >
            <input
              id="f-client-aadhaar"
              type="text"
              maxLength={4}
              value={data.client.aadhaar}
              onChange={(e) => setField('client', 'aadhaar', e.target.value.replace(/\D/g, ''))}
              placeholder="4821"
              className="field"
            />
          </FormField>

          <FormField
            id="f-client-phone"
            label="Contact Direct Line / Mobile"
            req
            error={errors['client.phone']}
          >
            <input
              id="f-client-phone"
              type="tel"
              value={data.client.phone}
              onChange={(e) => setField('client', 'phone', e.target.value)}
              placeholder="+91 44 2815 6630"
              className={cx('field', errors['client.phone'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-client-email"
            label="Corporate / Borrower Email"
            error={errors['client.email']}
          >
            <input
              id="f-client-email"
              type="email"
              value={data.client.email}
              onChange={(e) => setField('client', 'email', e.target.value)}
              placeholder="cs@deccanagro.co.in"
              className={cx('field', errors['client.email'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-client-address"
            label="Registered Office / Communication Address"
            req
            className="md:col-span-2 lg:col-span-3"
          >
            <input
              id="f-client-address"
              type="text"
              value={data.client.address}
              onChange={(e) => setField('client', 'address', e.target.value)}
              placeholder="No. 44, Rajaji Salai, Parrys, Chennai 600001"
              className="field font-sans"
            />
          </FormField>
        </div>
      </SectionCard>

      {/* Lender & Facility Details */}
      <SectionCard
        id="sec-lender-facility"
        code="LENDER"
        title="Lender & Facility Details"
        subtitle="Lead bank / consortium composition, Core Banking Loan Account Number (LAN), facility classification, and NPA date."
        complete={sec2Complete}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FormField
            id="f-lender-bank"
            label="Lead Bank / Financial Institution"
            req
            error={errors['lender.bank']}
          >
            <select
              id="f-lender-bank"
              value={data.lender.bank}
              onChange={(e) => setField('lender', 'bank', e.target.value)}
              className={cx('field', errors['lender.bank'] && 'field-invalid')}
            >
              <option value="">Select Lead Lender…</option>
              {BANKS.map((b) => (
                <option key={b} value={b}>{b}</option>
              ))}
            </select>
          </FormField>

          <FormField
            id="f-lender-consortium"
            label="Consortium / Multiple Banking Details"
            className="lg:col-span-2"
          >
            <input
              id="f-lender-consortium"
              type="text"
              value={data.lender.consortium}
              onChange={(e) => setField('lender', 'consortium', e.target.value)}
              placeholder="e.g. SBI-led consortium of 4 banks / Sole banking arrangement"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-lender-branch"
            label="SAMB / Mid-Corporate Branch"
            req
            error={errors['lender.branch']}
          >
            <input
              id="f-lender-branch"
              type="text"
              value={data.lender.branch}
              onChange={(e) => setField('lender', 'branch', e.target.value)}
              placeholder="e.g. SAMB-II, Mumbai"
              className={cx('field font-sans', errors['lender.branch'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-loan-account"
            label="Loan Account Number (LAN)"
            req
            error={errors['loan.accountNo']}
          >
            <input
              id="f-loan-account"
              type="text"
              value={data.loan.accountNo}
              onChange={(e) => setField('loan', 'accountNo', e.target.value)}
              placeholder="1258261000412"
              className={cx('field', errors['loan.accountNo'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-loan-type"
            label="Credit Facility Type"
            req
            error={errors['loan.type']}
          >
            <select
              id="f-loan-type"
              value={data.loan.type}
              onChange={(e) => setField('loan', 'type', e.target.value)}
              className={cx('field', errors['loan.type'] && 'field-invalid')}
            >
              <option value="">Select Facility Type…</option>
              {LOAN_TYPES.map((t) => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </FormField>

          <FormField
            id="f-loan-sanction"
            label="Original Sanction Date"
          >
            <input
              id="f-loan-sanction"
              type="date"
              value={data.loan.sanctionDate}
              onChange={(e) => setField('loan', 'sanctionDate', e.target.value)}
              className="field"
            />
          </FormField>

          <FormField
            id="f-loan-npa"
            label="NPA Classification Date"
            req
          >
            <input
              id="f-loan-npa"
              type="date"
              value={data.loan.npaDate}
              onChange={(e) => setField('loan', 'npaDate', e.target.value)}
              className="field"
            />
          </FormField>

          <FormField
            id="f-lender-officer"
            label="Authorized Recovery Officer / AGM"
          >
            <input
              id="f-lender-officer"
              type="text"
              value={data.lender.officer}
              onChange={(e) => setField('lender', 'officer', e.target.value)}
              placeholder="S. Venkatesh, Chief Manager"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-lender-contact"
            label="Recovery Officer Direct Contact"
          >
            <input
              id="f-lender-contact"
              type="text"
              value={data.lender.officerContact}
              onChange={(e) => setField('lender', 'officerContact', e.target.value)}
              placeholder="+91 44 2534 8810"
              className="field"
            />
          </FormField>
        </div>
      </SectionCard>

      {/* Financial & Settlement Figures (in ₹ / Cr) */}
      <SectionCard
        id="sec-financial-ots"
        code="FINANCE"
        title="Financial & Settlement Figures (in ₹ / Cr)"
        subtitle="Sanctioned principal, total outstanding dues, haircut percentage, proposed One-Time Settlement (OTS) offer, and tranche schedule."
        complete={sec3Complete}
        right={
          <div className="inline-flex border border-[#DED6C6] dark:border-[#2C201C]">
            {['CR', 'INR'].map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setUnitMode(m)}
                className={cx(
                  'h-7 px-2.5 font-mono text-[10px] tracking-[0.12em] uppercase transition-colors',
                  unitMode === m
                    ? 'bg-[#18110F] text-white dark:bg-[#F4EFE6] dark:text-[#18110F]'
                    : 'bg-white text-[#6E655F] dark:bg-[#140D0B] dark:text-[#9E9289]',
                )}
              >
                {m === 'CR' ? '₹ Crores (Cr)' : '₹ Exact INR'}
              </button>
            ))}
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FormField
            id="f-loan-principal"
            label={`Sanctioned Principal (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
            req
            hint={data.loan.principal ? `${inr(data.loan.principal)} (${inrCr(data.loan.principal)})` : 'Enter amount'}
            error={errors['loan.principal']}
          >
            <input
              id="f-loan-principal"
              type="number"
              step="any"
              value={displayMoneyInput(data.loan.principal)}
              onChange={(e) => handleMoneyChange('loan', 'principal', e.target.value)}
              placeholder={unitMode === 'CR' ? '21.40' : '214000000'}
              className={cx('field', errors['loan.principal'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-loan-outstanding"
            label={`Total Outstanding Dues (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
            req
            hint={data.loan.outstanding ? `${inr(data.loan.outstanding)} (${inrCr(data.loan.outstanding)})` : 'Principal + accrued interest'}
            error={errors['loan.outstanding']}
          >
            <input
              id="f-loan-outstanding"
              type="number"
              step="any"
              value={displayMoneyInput(data.loan.outstanding)}
              onChange={(e) => handleMoneyChange('loan', 'outstanding', e.target.value)}
              placeholder={unitMode === 'CR' ? '28.745' : '287450000'}
              className={cx('field', errors['loan.outstanding'] && 'field-invalid')}
            />
          </FormField>

          <FormField
            id="f-ots-amount"
            label={`Proposed OTS Settlement (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
            req
            hint={data.ots.amount ? `${inr(data.ots.amount)} (${inrCr(data.ots.amount)})` : 'Must be ≤ Total Outstanding'}
            error={errors['ots.amount']}
          >
            <input
              id="f-ots-amount"
              type="number"
              step="any"
              value={displayMoneyInput(data.ots.amount)}
              onChange={(e) => handleMoneyChange('ots', 'amount', e.target.value)}
              placeholder={unitMode === 'CR' ? '18.10' : '181000000'}
              className={cx('field font-bold text-[#18795B] dark:text-[#4CC39A]', errors['ots.amount'] && 'field-invalid')}
            />
          </FormField>

          {/* Haircut % Live Readout + Quick Presets */}
          <FormField
            id="f-haircut-pct"
            label="Computed Haircut / Waiver (%)"
            hint="Auto-computed from Outstanding vs Proposed OTS"
          >
            <div className="flex items-center gap-2">
              <div className="field flex items-center justify-between bg-[#FBF5E8] border-[#C59B52] text-[#7A5A22] dark:bg-[#1F1610] dark:border-[#9E7B3B] dark:text-[#C89D4F] font-bold">
                <span>{computedHaircut === '—' ? '0.0' : computedHaircut}% Waiver</span>
                <Percent size={13} />
              </div>
              {[25, 35, 45].map((pct) => (
                <button
                  key={pct}
                  type="button"
                  onClick={() => applyTargetHaircut(pct)}
                  className="h-11 px-2.5 border border-[#DED6C6] bg-white hover:border-[#C59B52] font-mono text-[10px] dark:bg-[#140D0B] dark:border-[#2C201C]"
                  title={`Set OTS to ${pct}% haircut`}
                >
                  {pct}%
                </button>
              ))}
            </div>
          </FormField>

          <FormField
            id="f-ots-upfront"
            label={`Upfront Tranche Deposit (${unitMode === 'CR' ? '₹ Cr' : '₹'})`}
            hint={data.ots.upfront ? `${inr(data.ots.upfront)} (${inrCr(data.ots.upfront)})` : 'No-Lien Account deposit'}
            error={errors['ots.upfront']}
          >
            <input
              id="f-ots-upfront"
              type="number"
              step="any"
              value={displayMoneyInput(data.ots.upfront)}
              onChange={(e) => handleMoneyChange('ots', 'upfront', e.target.value)}
              placeholder={unitMode === 'CR' ? '4.525' : '45250000'}
              className={cx('field', errors['ots.upfront'] && 'field-invalid')}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField id="f-ots-tenure" label="Repayment Tenure (Months)">
              <input
                id="f-ots-tenure"
                type="number"
                value={data.ots.tenureMonths}
                onChange={(e) => setField('ots', 'tenureMonths', e.target.value)}
                placeholder="9"
                className="field"
              />
            </FormField>
            <FormField id="f-ots-instalments" label="No. of Tranches">
              <input
                id="f-ots-instalments"
                type="number"
                value={data.ots.instalments}
                onChange={(e) => setField('ots', 'instalments', e.target.value)}
                placeholder="3"
                className="field"
              />
            </FormField>
          </div>

          <FormField
            id="f-ots-duedate"
            label="Final Tranche Due Date"
          >
            <input
              id="f-ots-duedate"
              type="date"
              value={data.ots.dueDate}
              onChange={(e) => setField('ots', 'dueDate', e.target.value)}
              className="field"
            />
          </FormField>
        </div>
      </SectionCard>

      {/* Legal & Pool Assignment */}
      <SectionCard
        id="sec-legal-pool"
        code="LEGAL"
        title="Legal & Pool Assignment"
        subtitle="Case Reference ID, DRT / NCLT judicial bench, lead Senior Associate, Associate execution pool, and initial document metadata."
        complete={sec4Complete}
      >
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <FormField id="f-legal-ref" label="Chambers Case Reference ID" req>
              <input
                id="f-legal-ref"
                type="text"
                value={data.legal.caseRef}
                onChange={(e) => setField('legal', 'caseRef', e.target.value)}
                placeholder="VCA/REF/2026/0191"
                className="field"
              />
            </FormField>

            <FormField id="f-legal-forum" label="Adjudicating DRT / NCLT Bench" req>
              <select
                id="f-legal-forum"
                value={data.legal.forum}
                onChange={(e) => setField('legal', 'forum', e.target.value)}
                className="field"
              >
                {FORUMS.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </FormField>

            <FormField id="f-legal-caseno" label="Tribunal / Forum Petition No.">
              <input
                id="f-legal-caseno"
                type="text"
                value={data.legal.forumCaseNo}
                onChange={(e) => setField('legal', 'forumCaseNo', e.target.value)}
                placeholder="OA/611/2025 or CP(IB)/1184/ND/2025"
                className="field"
              />
            </FormField>
          </div>

          {/* Pool Assignment Pickers */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 pt-2 border-t border-[#EFEAE1] dark:border-[#261B18]">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="lbl !text-[10px]">Assigned Senior Associate (Lead Counsel) *</span>
                <span className="micro">{seniorIds.length} Selected</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {seniors.map((s) => {
                  const active = seniorIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() =>
                        setSeniorIds((prev) =>
                          prev.includes(s.id) ? prev.filter((x) => x !== s.id) : [...prev, s.id],
                        )
                      }
                      className={cx(
                        'p-3 border text-left flex items-center justify-between gap-2 transition-colors',
                        active
                          ? 'border-[#18795B] bg-[#EFFAF5] dark:border-[#2A8A6A] dark:bg-[#11241E]'
                          : 'border-[#E0D8C8] bg-white hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B]',
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={s.name} size={26} />
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold truncate">{s.name}</div>
                          <div className="font-mono text-[9px] text-[#6E655F] dark:text-[#8A7E74] truncate">{s.dept}</div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[#18795B] dark:text-[#4CC39A]">
                        {active ? '✓' : '+'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="lbl !text-[10px]">
                  Assigned Associates {role === ROLES.SENIOR && '(Routed for MP Approval)'}
                </span>
                <span className="micro">{associateIds.length} Selected</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {associates.map((a) => {
                  const active = associateIds.includes(a.id);
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() =>
                        setAssociateIds((prev) =>
                          prev.includes(a.id) ? prev.filter((x) => x !== a.id) : [...prev, a.id],
                        )
                      }
                      className={cx(
                        'p-3 border text-left flex items-center justify-between gap-2 transition-colors',
                        active
                          ? 'border-[#C59B52] bg-[#FBF5E8] dark:border-[#9E7B3B] dark:bg-[#1F1610]'
                          : 'border-[#E0D8C8] bg-white hover:border-[#C59B52] dark:border-[#2C201C] dark:bg-[#140D0B]',
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar name={a.name} size={26} />
                        <div className="min-w-0">
                          <div className="text-[12px] font-semibold truncate">{a.name}</div>
                          <div className="font-mono text-[9px] text-[#6E655F] dark:text-[#8A7E74] truncate">{a.dept}</div>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-[#7A5A22] dark:text-[#C89D4F]">
                        {active ? '✓' : '+'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Initial Document Upload Metadata */}
          <div className="pt-4 border-t border-[#EFEAE1] dark:border-[#261B18]">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <div className="lbl !text-[10px]">Initial Document Upload Metadata</div>
                <p className="text-[11px] text-[#6E655F] dark:text-[#9E9289]">
                  Attach sanction letters, SARFAESI notices, or MCA charge certificates to the case docket.
                </p>
              </div>
              <label className="btn-ghost h-8 px-3 text-[10px] cursor-pointer">
                <Paperclip size={12} /> Browse Local File
                <input type="file" onChange={handleFileInput} className="hidden" />
              </label>
            </div>

            <div className="flex flex-wrap gap-2 mb-3">
              <input
                type="text"
                value={newDocName}
                onChange={(e) => setNewDocName(e.target.value)}
                placeholder="Document filename (e.g. CIBIL_Commercial_Report_2026.pdf)…"
                className="field h-9 flex-1 min-w-[220px]"
              />
              <select
                value={newDocCategory}
                onChange={(e) => setNewDocCategory(e.target.value)}
                className="field h-9 w-auto"
              >
                <option>OTS Proposal Draft</option>
                <option>KYC / MCA21</option>
                <option>Lender Notice</option>
                <option>CIBIL / Valuation</option>
                <option>Tribunal Pleading</option>
              </select>
              <button
                type="button"
                onClick={handleAddDoc}
                className="btn-gold h-9 px-3.5 text-[10px]"
              >
                <Plus size={12} /> Log Document Metadata
              </button>
            </div>

            <div className="divide-y divide-[#E4DEC9] dark:divide-[#2C201C] subpanel">
              {docs.map((d) => (
                <div key={d.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText size={14} className="text-[#B5893D] dark:text-[#C89D4F] shrink-0" />
                    <span className="font-mono text-[12px] font-semibold truncate">{d.name}</span>
                    <span className="font-mono text-[9px] uppercase px-1.5 py-0.5 border border-[#DED6C6] dark:border-[#3A2B25]">
                      {d.category}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span className="micro !text-[9px]">{d.size} · {d.uploadedAt}</span>
                    <button
                      type="button"
                      onClick={() => setDocs((prev) => prev.filter((x) => x.id !== d.id))}
                      className="text-[#9A3A22] hover:text-[#B4472F]"
                      aria-label={`Remove ${d.name}`}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </SectionCard>

      {/* Resolve 360 Deferment & Representation Profile */}
      <SectionCard
        id="sec-resolve360-sop"
        code="DEFERMENT"
        title="Resolve 360 Deferment & Representation Profile"
        subtitle="Record EMI deferment reason, preferred meeting location, protected family members, call forwarding, onboarding retainer status, and security cheque particulars."
        complete={Boolean(data.sop?.defermentReason && data.sop?.preferredLocation)}
      >
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <FormField
            id="f-sop-reason"
            label="Reason for EMI Deferment"
            hint="Feeds Intimation, Loan Recall, Demand & Section 21 templates"
            className="lg:col-span-2"
          >
            <input
              id="f-sop-reason"
              type="text"
              value={data.sop?.defermentReason || ''}
              onChange={(e) => setField('sop', 'defermentReason', e.target.value)}
              placeholder="e.g. Sudden loss of employment / medical emergency / business loss & multiple EMI obligations"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-parent"
            label="S/o · D/o · W/o (Parent / Spouse Name)"
            hint="Used in Letter of Authorization"
          >
            <input
              id="f-sop-parent"
              type="text"
              value={data.sop?.parentOrSpouseName || ''}
              onChange={(e) => setField('sop', 'parentOrSpouseName', e.target.value)}
              placeholder="e.g. Shri Motilal"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-details"
            label="Client-Specific Hardship Circumstances"
            className="md:col-span-2 lg:col-span-3"
          >
            <input
              id="f-sop-details"
              type="text"
              value={data.sop?.defermentDetails || ''}
              onChange={(e) => setField('sop', 'defermentDetails', e.target.value)}
              placeholder="Detailed facts giving rise to the financial difficulty for bank-wise intimation notices"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-location"
            label="Preferred Physical Meeting Location"
            className="lg:col-span-2"
          >
            <input
              id="f-sop-location"
              type="text"
              value={data.sop?.preferredLocation || ''}
              onChange={(e) => setField('sop', 'preferredLocation', e.target.value)}
              placeholder="e.g. VC & Associates, C/o 91 Springboard, Level 2, Augusta Point, Sector 53, Gurugram – 122002"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-forwarding"
            label="Assigned Call Forwarding Number"
          >
            <input
              id="f-sop-forwarding"
              type="text"
              value={data.sop?.callForwardingNo || ''}
              onChange={(e) => setField('sop', 'callForwardingNo', e.target.value)}
              placeholder="+91 90356 73295"
              className="field"
            />
          </FormField>

          <FormField
            id="f-sop-family"
            label="Family Members & Protected Relatives"
            className="lg:col-span-2"
          >
            <input
              id="f-sop-family"
              type="text"
              value={data.sop?.familyMembers || ''}
              onChange={(e) => setField('sop', 'familyMembers', e.target.value)}
              placeholder="e.g. Mrs. Sunita (Wife), Mr. Rohan (Son), Ms. Neha (Daughter)"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-contact"
            label="Designated Settlement Officer Contact"
          >
            <input
              id="f-sop-contact"
              type="text"
              value={data.sop?.furtherContact || ''}
              onChange={(e) => setField('sop', 'furtherContact', e.target.value)}
              placeholder="Nischal (Settlement Officer) — +91 90356 73295"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-fee"
            label="Onboarding Retainer Status"
          >
            <input
              id="f-sop-fee"
              type="text"
              value={data.sop?.onboardingFee || ''}
              onChange={(e) => setField('sop', 'onboardingFee', e.target.value)}
              placeholder="₹ 2,999/- Paid"
              className="field font-sans"
            />
          </FormField>

          <FormField
            id="f-sop-cheques"
            label="Security Cheques Recorded"
            className="lg:col-span-2"
          >
            <input
              id="f-sop-cheques"
              type="text"
              value={data.sop?.securityCheques || ''}
              onChange={(e) => setField('sop', 'securityCheques', e.target.value)}
              placeholder="2 Security PDCs Recorded in Client Agreement"
              className="field font-sans"
            />
          </FormField>
        </div>
      </SectionCard>

      {/* Bottom Action Bar */}
      <div className="panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="micro">
          {sec1Complete && sec2Complete && sec3Complete && sec4Complete
            ? '✓ ALL MANDATORY SECTIONS COMPLETE — READY FOR ENCLAVE COMMIT'
            : 'COMPLETE REQUIRED FIELDS MARKED WITH (*) BEFORE SEALING MANDATE'}
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => nav('/home')}
            className="btn-ghost h-11 px-5 text-[11px]"
          >
            Cancel
          </button>
          <button
            id="btn-submit-onboard"
            type="submit"
            disabled={!canCreate}
            className="btn-primary h-11 px-6 text-[11px]"
          >
            <FolderCheck size={15} /> Seal &amp; Onboard Client Mandate <ArrowRight size={14} />
          </button>
        </div>
      </div>
    </form>
  );
}
