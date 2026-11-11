import { ROLES } from '../lib/rbac';

const PW = 'Enclave-Secured-2025';
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'; // shared demo secret for seeded users

const u = (id, name, email, role, extra = {}) => ({
  id, name, email, role, password: PW, totpSecret: SECRET, mfaEnabled: false, active: true, status: 'active',
  phone: '+91 98' + String(id.charCodeAt(2) * 1234567).slice(0, 8), empId: 'VCA-' + id.toUpperCase(),
  barId: 'MAH/' + (1200 + id.charCodeAt(2) * 7) + '/2014', dept: 'Banking & Restructuring',
  createdAt: '2025-01-06T09:00:00.000Z', ...extra,
});

export const SEED_USERS = [
  u('u01', 'Alexandra Vane', 'alexandra.vane@chancery-restructuring.aura', ROLES.MP),
  u('u02', 'Rohan Mehta', 'rohan.mehta@chancery-restructuring.aura', ROLES.ADMIN, { dept: 'Chambers Technology' }),
  u('u03', 'Priya Iyer', 'priya.iyer@chancery-restructuring.aura', ROLES.SENIOR, { dept: 'DRT Litigation' }),
  u('u04', 'Karan Shah', 'karan.shah@chancery-restructuring.aura', ROLES.SENIOR, { dept: 'Insolvency & NCLT' }),
  u('u05', 'Ananya Rao', 'ananya.rao@chancery-restructuring.aura', ROLES.ASSOCIATE, { dept: 'Retail Debt Resolution' }),
  u('u06', 'Dev Malhotra', 'dev.malhotra@chancery-restructuring.aura', ROLES.ASSOCIATE, { dept: 'DRT Litigation' }),
  u('u07', 'Vikram Sethi', 'vikram.sethi@chancery-restructuring.aura', ROLES.ASSOCIATE, { active: false, dept: 'Retail Debt Resolution' }),
];

const FORUM_BY_CITY = { Pune: 'DRT Pune', Gurugram: 'DRT Delhi-I', Bengaluru: 'NCLT Bengaluru Bench', Chennai: 'DRT Chennai-II', Kolkata: 'DRT Kolkata-I', Ludhiana: 'Pre-Litigation (Lok Adalat)' };

const SOP_BY_CASE = {
  c01: {
    defermentReason: 'Sudden medical emergency in family and hospitalization expenses coupled with multiple existing EMI obligations',
    defermentDetails: 'Prolonged hospitalization and ongoing medical treatment of immediate family member exhausted liquid savings, causing temporary cash-flow disruption since November 2025.',
    preferredLocation: 'C/o VC & Associates Chambers, Office No. 14, Law College Road, Kothrud, Pune – 411038',
    parentOrSpouseName: 'Mr. Prakash Kulkarni',
    familyMembers: 'Mr. Prakash Kulkarni (Husband), Master Aarav Kulkarni (Son), Mrs. Sudha Joshi (Mother)',
  },
  c02: {
    defermentReason: 'Sudden loss of employment due to corporate restructuring and delayed severance settlement',
    defermentDetails: 'Termination of primary employment contract during corporate downsizing resulted in an abrupt halt of monthly salary inflows while servicing multiple credit facilities.',
    preferredLocation: 'VC & Associates, C/o 91 Springboard, Level 2, Augusta Point, Golf Course Road, Sector 53, Gurugram – 122002',
    parentOrSpouseName: 'Mr. Rajendra Thakur',
    familyMembers: 'Mrs. Pooja Thakur (Wife), Mr. Rajendra Thakur (Father), Mrs. Kamla Thakur (Mother)',
  },
  c03: {
    defermentReason: 'Severe business disruption, working-capital lockup in delayed MSME receivables, and decline in operating revenue',
    defermentDetails: 'Key institutional buyers delayed invoice settlements by over 180 days, severely constraining working capital and making scheduled EMI servicing temporarily unviable.',
    preferredLocation: 'VC & Associates, 994/79, 27th A Main Road, Jayanagar 9th Block, Bangalore – 560041',
    parentOrSpouseName: 'Mr. Anwar Qureshi',
    familyMembers: 'Mrs. Zoya Qureshi (Wife), Mr. Rehan Qureshi (Son), Ms. Sara Qureshi (Daughter)',
  },
  c04: {
    defermentReason: 'Reduction in household income and unexpected medical surgery expenses of senior citizen parents',
    defermentDetails: 'Substantial out-of-pocket expenditure on emergency cardiac treatment for dependent parents alongside a 40% reduction in consultancy income.',
    preferredLocation: 'No. 7, Kamarajar Salai, Mylapore, Chennai – 600004 (With 48-hour prior written appointment)',
    parentOrSpouseName: 'Mr. S. Narayanan',
    familyMembers: 'Mr. S. Narayanan (Husband), Mr. Vignesh Narayanan (Son)',
  },
  c05: {
    defermentReason: 'Temporary cash-flow difficulties arising from job transition and cumulative multi-lender EMI burden',
    defermentDetails: 'Three-month employment gap between roles combined with overlapping personal loan obligations created an acute short-term liquidity deficit.',
    preferredLocation: '45A, Ballygunge Place, Ground Floor Meeting Room, Kolkata – 700019',
    parentOrSpouseName: 'Mr. Subrata Banerjee',
    familyMembers: 'Mrs. Nandini Banerjee (Mother), Mr. Subrata Banerjee (Father)',
  },
  c06: {
    defermentReason: 'Agricultural & fleet transport revenue loss due to seasonal disruption and rising fuel/maintenance overheads',
    defermentDetails: 'Commercial vehicle fleet remained idle during regional supply chain disruptions while fixed insurance and maintenance costs continued.',
    preferredLocation: 'Chamber No. 18, District Courts Complex, Ferozepur Road, Ludhiana – 141001',
    parentOrSpouseName: 'S. Balwinder Singh Sandhu',
    familyMembers: 'Mrs. Harpreet Kaur (Wife), S. Balwinder Singh Sandhu (Father)',
  },
  c07: {
    defermentReason: 'Industrial raw-material price spike, export order cancellations, and working-capital stress',
    defermentDetails: 'Sharp contraction in textile export margins and delayed letter-of-credit realizations caused temporary inability to service consortium term-loan obligations.',
    preferredLocation: 'Registered Office Conference Room, Plot C-17, MIDC Tarapur, Boisar, Palghar – 401506',
    parentOrSpouseName: 'Mr. Vallabhdas Shrinath',
    familyMembers: 'Mrs. Kavita Shrinath (Wife / Non-Executive Relative), Mr. Rohan Shrinath (Son)',
  },
};

// Backfills the corporate / legal / Resolve 360 SOP fields so every seed case is complete.
const c = (id, caseNo, client, lender, loan, ots, team, status = 'ACTIVE', updatedAt = '2026-10-10T11:20:00.000Z') => {
  const city = Object.keys(FORUM_BY_CITY).find((k) => lender.branch.includes(k));
  const seq = caseNo.slice(-4);
  const upfrontAmt = ots.upfront ?? Math.round(ots.amount * 0.25);
  const balanceAmt = Math.max(0, ots.amount - upfrontAmt);
  const firstHalf = Math.round(balanceAmt * 0.5);
  const secondHalf = balanceAmt - firstHalf;
  const sopPreset = SOP_BY_CASE[id] || {};
  return {
    id, caseNo,
    client: { cin: '', signatory: `${client.name}, Borrower`, ...client },
    lender: { consortium: '', ...lender },
    loan,
    ots: { upfront: upfrontAmt, ...ots },
    legal: { caseRef: `VCA/REF/2026/${seq}`, forum: FORUM_BY_CITY[city] || 'DRT Mumbai-I', forumCaseNo: `OA/${Number(seq) * 7}/2026` },
    sop: {
      defermentReason: sopPreset.defermentReason || 'Temporary financial hardship and multiple EMI obligations',
      defermentDetails: sopPreset.defermentDetails || 'Unforeseen cash-flow constraints and medical/family expenditure have temporarily affected scheduled EMI repayment capacity.',
      preferredLocation: sopPreset.preferredLocation || 'VC & Associates, C/o 91 Springboard, Level 2, Augusta Point, Golf Course Road, Sector 53, Gurugram, Haryana – 122002',
      parentOrSpouseName: sopPreset.parentOrSpouseName || 'Shri Motilal',
      familyMembers: sopPreset.familyMembers || 'Mrs. Sunita (Wife), Mr. Rohan (Son), Ms. Neha (Daughter)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid (Recorded in Agreement)',
      securityCheques: '2 Security PDCs Recorded',
    },
    tranches: [
      { id: 't1', label: 'Upfront Earnest Deposit', amount: upfrontAmt, dueDate: '2026-10-25', status: status === 'FINALIZED' ? 'PAID' : 'ESCROW_LOCKED', mode: 'RTGS / No-Lien Escrow' },
      { id: 't2', label: 'Interim Settlement Instalment', amount: firstHalf, dueDate: '2026-11-30', status: status === 'FINALIZED' ? 'PAID' : 'SCHEDULED', mode: 'NEFT / RTGS' },
      { id: 't3', label: 'Final Settlement & NDC Release', amount: secondHalf, dueDate: ots.dueDate || '2026-12-15', status: status === 'FINALIZED' ? 'PAID' : 'SCHEDULED', mode: 'RTGS · Joint Compromise' },
    ],
    team,
    status,
    notes: `[2026-10-08 · CHAMBERS DIARY] Joint meeting convened with ${lender.officer} (${lender.bank}, ${lender.branch}). Principal waiver and penal interest reversal under OTS policy examined. Next DRT/Settlement hearing listed for compliance verification.`,
    docs: [],
    createdAt: '2026-08-01T10:00:00.000Z',
    updatedAt,
  };
};

export const SEED_CASES = [
  c('c01', 'VCA/OTS/2026/0142',
    { name: 'Meera Kulkarni', pan: 'AKLPK4821M', aadhaar: '4821', phone: '+91 98201 44120', email: 'meera.k@mailbox.in', address: '14, Shanti Kunj, Kothrud, Pune 411038' },
    { bank: 'HDFC Bank Ltd.', branch: 'Kothrud, Pune', officer: 'Sanjay Deshpande', officerContact: '+91 20 6612 0045' },
    { accountNo: '50100234889712', type: 'Personal Loan', principal: 850000, outstanding: 1124500, npaDate: '2025-11-30', sanctionDate: '2022-04-12' },
    { amount: 640000, tenureMonths: 6, instalments: 3, dueDate: '2026-12-15' },
    { seniorIds: ['u03'], associateIds: ['u05'] }),
  c('c02', 'VCA/OTS/2026/0157',
    { name: 'Arjun Thakur', pan: 'BQTPT7712K', aadhaar: '9034', phone: '+91 99103 22871', email: 'arjun.thakur@corpmail.com', address: 'B-402, Palm Grove, Sector 54, Gurugram 122011' },
    { bank: 'ICICI Bank Ltd.', branch: 'Golf Course Rd, Gurugram', officer: 'Neha Batra', officerContact: '+91 124 470 1100' },
    { accountNo: 'LBGUR00041237765', type: 'Credit Card Dues', principal: 412000, outstanding: 598300, npaDate: '2026-02-28', sanctionDate: '2021-09-01' },
    { amount: 285000, tenureMonths: 3, instalments: 1, dueDate: '2026-11-05' },
    { seniorIds: ['u03'], associateIds: ['u05', 'u06'] }, 'PENDING_APPROVAL'),
  c('c03', 'VCA/OTS/2026/0163',
    { name: 'Farhan Qureshi', pan: 'CFQPQ3390H', aadhaar: '1176', phone: '+91 98450 77310', email: 'farhan.q@inbox.co.in', address: '22/1, Frazer Town, Bengaluru 560005' },
    { bank: 'Bajaj Finance Ltd.', branch: 'MG Road, Bengaluru', officer: 'Ravi Shankar', officerContact: '+91 80 4110 2233' },
    { accountNo: 'P4BLR0812345', type: 'Business Loan', principal: 1500000, outstanding: 2034000, npaDate: '2025-08-31', sanctionDate: '2021-01-20' },
    { amount: 1180000, tenureMonths: 9, instalments: 4, dueDate: '2027-03-31' },
    { seniorIds: ['u04'], associateIds: ['u06'] }, 'FINALIZED', '2026-10-02T15:45:00.000Z'),
  c('c04', 'VCA/OTS/2026/0171',
    { name: 'Lakshmi Narayanan', pan: 'DLNPN5520C', aadhaar: '6620', phone: '+91 94440 18822', email: 'lakshmi.n@post.in', address: '7, Kamarajar Salai, Mylapore, Chennai 600004' },
    { bank: 'Axis Bank Ltd.', branch: 'Mylapore, Chennai', officer: 'Karthik Subramanian', officerContact: '+91 44 2499 7700' },
    { accountNo: '921020045568712', type: 'Home Loan Top-up', principal: 2200000, outstanding: 2615000, npaDate: '2026-01-31', sanctionDate: '2019-06-15' },
    { amount: 1950000, tenureMonths: 12, instalments: 6, dueDate: '2027-06-30' },
    { seniorIds: ['u04'], associateIds: [] }),
  c('c05', 'VCA/OTS/2026/0178',
    { name: 'Sneha Banerjee', pan: 'EBNPB9981Q', aadhaar: '3307', phone: '+91 98300 66123', email: 'sneha.b@mailhub.in', address: '45A, Ballygunge Place, Kolkata 700019' },
    { bank: 'Kotak Mahindra Bank', branch: 'Park Street, Kolkata', officer: 'Abhishek Ghosh', officerContact: '+91 33 4022 9911' },
    { accountNo: 'PL7712009834', type: 'Personal Loan', principal: 600000, outstanding: 781200, npaDate: '2026-04-30', sanctionDate: '2023-02-08' },
    { amount: 455000, tenureMonths: 4, instalments: 2, dueDate: '2026-12-31' },
    { seniorIds: ['u03'], associateIds: ['u06'] }),
  c('c06', 'VCA/OTS/2026/0184',
    { name: 'Gurpreet Singh Sandhu', pan: 'FSGPS1204L', aadhaar: '8812', phone: '+91 98140 33219', email: 'gurpreet.s@agromail.in', address: 'Village Dakha, Ludhiana, Punjab 141102' },
    { bank: 'Tata Capital Ltd.', branch: 'Ferozepur Rd, Ludhiana', officer: 'Manpreet Kaur', officerContact: '+91 161 501 4400' },
    { accountNo: 'TCFLDH0099123', type: 'Vehicle Loan', principal: 980000, outstanding: 1150000, npaDate: '2025-12-31', sanctionDate: '2022-10-03' },
    { amount: 720000, tenureMonths: 6, instalments: 3, dueDate: '2027-01-20' },
    { seniorIds: [], associateIds: [] }),
  c('c07', 'VCA/OTS/2026/0189',
    { name: 'Shrinath Polyfab Pvt. Ltd.', cin: 'U17110MH2011PTC215432', pan: 'AAKCS4471R', aadhaar: '', signatory: 'Mr. Hemant Shrinath, Managing Director', phone: '+91 22 4970 1180', email: 'legal@shrinathpolyfab.in', address: 'Plot C-17, MIDC Tarapur, Boisar, Palghar 401506' },
    { bank: 'State Bank of India', consortium: 'SBI-led consortium of 4 (SBI, PNB, Canara, BoB)', branch: 'SAMB-II, Mumbai', officer: 'Rajesh Kulkarni, AGM', officerContact: '+91 22 2274 0221' },
    { accountNo: '38812004567', type: 'Term Loan', principal: 486000000, outstanding: 612500000, npaDate: '2025-06-30', sanctionDate: '2018-03-22' },
    { amount: 398000000, upfront: 99500000, tenureMonths: 12, instalments: 4, dueDate: '2027-09-30' },
    { seniorIds: ['u04'], associateIds: ['u06'] }),
];

export const SEED_REQUESTS = [
  {
    id: 'r01', type: 'EDIT', status: 'PENDING', requesterId: 'u05', caseId: 'c02', createdAt: '2026-10-13T16:42:00.000Z',
    summary: 'Revised OTS amount after lender call & updated final payment tranche date',
    finalize: true,
    changes: [
      { path: 'ots.amount', label: 'Proposed OTS Amount (₹)', from: 265000, to: 285000 },
      { path: 'ots.upfront', label: 'Upfront Tranche (₹)', from: 66250, to: 71250 },
      { path: 'ots.dueDate', label: 'Final Payment Due', from: '2026-10-30', to: '2026-11-05' },
    ],
  },
  {
    id: 'r02', type: 'ASSIGN', status: 'PENDING', requesterId: 'u04', caseId: 'c04', createdAt: '2026-10-14T09:10:00.000Z',
    summary: 'Requesting Associate support (Ananya Rao) for DRT Chennai-II document collation & OTS annexures',
    payload: { associateId: 'u05' },
  },
  {
    id: 'r03', type: 'DELETE', status: 'PENDING', requesterId: 'u02', caseId: 'c06', createdAt: '2026-10-14T14:25:00.000Z',
    summary: 'Duplicate Lok Adalat vehicle loan docket; borrower settled directly at branch prior to mandate execution',
    payload: { reason: 'Duplicate Lok Adalat vehicle loan docket; borrower settled directly at branch prior to mandate execution' },
  },
  {
    id: 'r04', type: 'EDIT', status: 'APPROVED', requesterId: 'u06', decidedBy: 'u01', decidedAt: '2026-10-02T15:45:00.000Z', caseId: 'c03', createdAt: '2026-10-02T11:20:00.000Z',
    summary: 'Finalized Bajaj Finance OTS terms across 4 instalments',
    comment: 'Verified against sanction letter ref BFL/OTS/BLR/2026/889. Approved for execution.',
    finalize: true,
    changes: [
      { path: 'ots.amount', label: 'Proposed OTS Amount (₹)', from: 1250000, to: 1180000 },
      { path: 'ots.instalments', label: 'No. of Instalments', from: 3, to: 4 },
    ],
  },
];

const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
const log = (id, m, actorId, actorName, role, action, clientName, caseNo, status, detail, extra = {}) => ({
  id, ts: ago(m), actorId, actorName, role, action, clientName, caseNo, status, detail, ...extra,
});

export const seedAudit = () => [
  log('a01', 4320, 'u01', 'Alexandra Vane', ROLES.MP, 'LOGIN', '', '', 'SUCCESS', 'Credentials verified — gateway session initialized', {
    payload: { gateway: 'ENCLAVE-MUM-01', ip: '10.24.18.102', tls: 'TLS_AES_256_GCM_SHA384' },
  }),
  log('a02', 4318, 'u01', 'Alexandra Vane', ROLES.MP, 'MFA_VERIFIED', '', '', 'SUCCESS', 'TOTP RFC-6238 SHA1 challenge passed', {
    payload: { factor: 'TOTP-SHA1-6DIGIT', driftWindow: '±1 step (30s)', verified: true },
  }),
  log('a03', 3900, 'u04', 'Karan Shah', ROLES.SENIOR, 'CASE_FINALIZED', 'Farhan Qureshi', 'VCA/OTS/2026/0163', 'SUCCESS', 'Settlement terms finalized & notification dispatched', {
    changes: [
      { path: 'ots.amount', label: 'Proposed OTS Amount (₹)', from: 1250000, to: 1180000 },
      { path: 'status', label: 'Settlement Status', from: 'ACTIVE', to: 'FINALIZED' },
    ],
  }),
  log('a04', 2880, 'u02', 'Rohan Mehta', ROLES.ADMIN, 'USER_DEACTIVATED', '', '', 'DEACTIVATED', 'Vikram Sethi (Associate) access revoked', {
    payload: { targetUserId: 'u07', targetName: 'Vikram Sethi', targetEmail: 'vikram.sethi@chancery-restructuring.aura', previousState: 'ACTIVE', nextState: 'DEACTIVATED' },
  }),
  log('a05', 1500, 'u07', 'Vikram Sethi', ROLES.ASSOCIATE, 'LOGIN_BLOCKED', '', '', 'DENIED', 'ERR_403 · Account deactivated by Managing Partner', {
    payload: { errorCode: 'ERR_403_IDENTITY_LOCKED', email: 'vikram.sethi@chancery-restructuring.aura' },
  }),
  log('a06', 980, 'u05', 'Ananya Rao', ROLES.ASSOCIATE, 'EDIT_SUBMITTED', 'Arjun Thakur', 'VCA/OTS/2026/0157', 'PENDING', '3 field(s) changed — routed for approval (Request #r01)', {
    changes: [
      { path: 'ots.amount', label: 'Proposed OTS Amount (₹)', from: 265000, to: 285000 },
      { path: 'ots.upfront', label: 'Upfront Tranche (₹)', from: 66250, to: 71250 },
      { path: 'ots.dueDate', label: 'Final Payment Due', from: '2026-10-30', to: '2026-11-05' },
    ],
  }),
  log('a07', 420, 'u03', 'Priya Iyer', ROLES.SENIOR, 'DOCUMENT_DOWNLOAD', 'Meera Kulkarni', 'VCA/OTS/2026/0142', 'ALERTED', 'SECURITY ALERT: Document VCA_OTS_2026_0142_OTS_Sanction.docx downloaded by Priya Iyer (Senior Associate)', {
    fileName: 'VCA_OTS_2026_0142_OTS_Sanction.docx',
    payload: { document: 'VCA_OTS_2026_0142_OTS_Sanction.docx', template: 'OTS Sanction Letter', mandatoryMpAlert: true },
  }),
  log('a08', 160, 'u04', 'Karan Shah', ROLES.SENIOR, 'ASSIGN_REQUEST', 'Lakshmi Narayanan', 'VCA/OTS/2026/0171', 'PENDING', 'Requested Associate Ananya Rao for pool assignment (Request #r02)', {
    payload: { requestId: 'r02', associateId: 'u05', associateName: 'Ananya Rao', caseNo: 'VCA/OTS/2026/0171' },
  }),
  log('a09', 95, 'u02', 'Rohan Mehta', ROLES.ADMIN, 'DELETE_REQUEST', 'Gurpreet Singh Sandhu', 'VCA/OTS/2026/0184', 'PENDING', 'Record deletion requested — awaiting Managing Partner approval (Request #r03)', {
    payload: { requestId: 'r03', caseNo: 'VCA/OTS/2026/0184', reason: 'Duplicate Lok Adalat vehicle loan docket; borrower settled directly at branch' },
  }),
  log('a10', 35, 'u06', 'Dev Malhotra', ROLES.ASSOCIATE, 'MFA_FAILED', '', '', 'FAILED', 'Invalid TOTP code entered at authenticator challenge', {
    payload: { factor: 'TOTP-SHA1', attempt: 1, actionTaken: 'CHALLENGE_RETRY' },
  }),
];

export const PRIMARY_TRIGGERS = [
  {
    key: 'DOCUMENT_DOWNLOAD',
    code: 'DOCX_ALERT',
    title: 'Document Downloaded by Any User (Mandatory MD/MP Alert)',
    desc: 'Fires an immediate high-priority security alert whenever any signatory exports or downloads a .docx legal instrument from the Document Previewer.',
    category: 'Security & Exfiltration',
    priority: 'HIGH',
    lockedForMp: true,
  },
  {
    key: 'EDIT_SUBMITTED',
    code: 'CASE_EDIT',
    title: 'Associate Case Edit & Finalization Requested',
    desc: 'Alerts when an Associate submits revised OTS figures, tranche milestones, or settlement notes for review in the Case & Settlement Workspace.',
    category: 'Maker-Checker Queue',
    priority: 'NORMAL',
  },
  {
    key: 'ASSIGN_REQUEST',
    code: 'POOL_ASSIGN',
    title: 'Senior Associate Team Assignment Requested',
    desc: 'Alerts when a Senior Associate requests Managing Partner approval to add an Associate to a case pool.',
    category: 'Pool Governance',
    priority: 'NORMAL',
  },
  {
    key: 'DELETE_REQUEST',
    code: 'RECORD_DELETE',
    title: 'Technical Admin Record Deletion Requested',
    desc: 'High-severity alert when a Technical Admin initiates a gated case/client record deletion requiring Managing Partner sign-off.',
    category: 'Destructive Governance',
    priority: 'HIGH',
  },
  {
    key: 'CASE_FINALIZED',
    code: 'OTS_FINAL',
    title: 'Case / Loan Settlement Status Finalized',
    desc: 'Alerts when a Senior Associate, Managing Partner, or Admin directly finalizes settlement terms or executes an approved update.',
    category: 'Settlement Lifecycle',
    priority: 'NORMAL',
  },
  {
    key: 'USER_DEACTIVATED',
    code: 'USER_ACCESS',
    title: 'User Account Deactivated or Reactivated',
    desc: 'Alerts whenever a signatory identity is revoked (ERR_403 gateway lockout) or restored in the Manage Users console.',
    category: 'Identity & Access',
    priority: 'HIGH',
  },
];

export const EVENT_TYPES = [
  { key: 'DOCUMENT_DOWNLOAD', group: 'Governance', label: 'Document Downloaded by Any User (Mandatory MD/MP Alert)', desc: 'Always alerts Managing Partner (locked)', locked: true },
  { key: 'EDIT_SUBMITTED', group: 'Cases', label: 'Associate Case Edit & Finalization Requested', desc: 'Associate change routed to approval queue' },
  { key: 'ASSIGN_REQUEST', group: 'Team', label: 'Senior Associate Team Assignment Requested', desc: 'Senior Associate team assignment request' },
  { key: 'DELETE_REQUEST', group: 'Governance', label: 'Technical Admin Record Deletion Requested', desc: 'Technical Admin gated delete request' },
  { key: 'CASE_FINALIZED', group: 'Cases', label: 'Case / Loan Settlement Status Finalized', desc: 'Settlement terms finalized or updated' },
  { key: 'USER_DEACTIVATED', group: 'Team', label: 'User Account Deactivated or Reactivated', desc: 'Signatory gateway access toggled' },
  { key: 'LOGIN', group: 'Access', label: 'Successful login', desc: 'Credentials accepted at the gateway' },
  { key: 'LOGIN_BLOCKED', group: 'Access', label: 'Blocked / failed login', desc: 'Wrong password or deactivated account' },
  { key: 'MFA_FAILED', group: 'Access', label: 'MFA challenge failed', desc: 'Invalid TOTP code entered' },
  { key: 'USER_ONBOARDED', group: 'Access', label: 'New signatory onboarded', desc: 'Sign-up with MFA bound' },
  { key: 'CASE_CREATED', group: 'Cases', label: 'Client onboarded', desc: 'New case & loan record created' },
  { key: 'CASE_EDITED', group: 'Cases', label: 'Case edited directly', desc: 'Senior/MP/Admin direct update' },
  { key: 'TEAM_CHANGED', group: 'Team', label: 'Case team changed', desc: 'Assignment added or removed' },
  { key: 'ROLE_CHANGED', group: 'Team', label: 'Role changed', desc: 'User role reassigned' },
  { key: 'APPROVAL_DECISION', group: 'Governance', label: 'Approval decided', desc: 'Request approved or rejected' },
  { key: 'RECORD_DELETED', group: 'Governance', label: 'Record deleted', desc: 'Deletion executed after approval' },
];

export const defaultPrefs = () =>
  Object.fromEntries(EVENT_TYPES.map((e) => [e.key, ['DOCUMENT_DOWNLOAD', 'LOGIN_BLOCKED', 'DELETE_REQUEST', 'EDIT_SUBMITTED', 'ASSIGN_REQUEST', 'CASE_FINALIZED', 'CASE_EDITED', 'USER_DEACTIVATED', 'USER_ONBOARDED'].includes(e.key)]));

export const defaultChannelPrefs = () =>
  Object.fromEntries(EVENT_TYPES.map((e) => [
    e.key,
    {
      inApp: ['DOCUMENT_DOWNLOAD', 'LOGIN_BLOCKED', 'DELETE_REQUEST', 'EDIT_SUBMITTED', 'ASSIGN_REQUEST', 'CASE_FINALIZED', 'CASE_EDITED', 'USER_DEACTIVATED', 'USER_ONBOARDED'].includes(e.key),
      email: ['DOCUMENT_DOWNLOAD', 'DELETE_REQUEST', 'EDIT_SUBMITTED', 'ASSIGN_REQUEST', 'CASE_FINALIZED', 'USER_DEACTIVATED'].includes(e.key),
      audioBanner: ['DOCUMENT_DOWNLOAD', 'DELETE_REQUEST', 'USER_DEACTIVATED', 'LOGIN_BLOCKED'].includes(e.key),
    },
  ]));
