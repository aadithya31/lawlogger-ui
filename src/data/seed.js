import { ROLES } from '../lib/rbac';

const PW = 'Enclave-Secured-2025';
const SECRET = 'JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP'; // shared demo secret for seeded users

const u = (id, name, email, role, extra = {}) => ({
  id, name, email, role, password: PW, totpSecret: SECRET, active: true, status: 'active',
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

// Backfills the corporate / legal fields added in schema v2 so every seed case is complete.
const c = (id, caseNo, client, lender, loan, ots, team, status = 'ACTIVE', updatedAt = '2026-10-10T11:20:00.000Z') => {
  const city = Object.keys(FORUM_BY_CITY).find((k) => lender.branch.includes(k));
  const seq = caseNo.slice(-4);
  return {
    id, caseNo,
    client: { cin: '', signatory: `${client.name}, Borrower`, ...client },
    lender: { consortium: '', ...lender },
    loan,
    ots: { upfront: Math.round(ots.amount * 0.25), ...ots },
    legal: { caseRef: `VCA/REF/2026/${seq}`, forum: FORUM_BY_CITY[city] || 'DRT Mumbai-I', forumCaseNo: `OA/${Number(seq) * 7}/2026` },
    team, status, notes: '', docs: [], createdAt: '2026-08-01T10:00:00.000Z', updatedAt,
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
    summary: 'Revised OTS amount after lender call',
    changes: [
      { path: 'ots.amount', label: 'OTS Settlement Amount', from: 265000, to: 285000 },
      { path: 'ots.dueDate', label: 'OTS Due Date', from: '2026-10-30', to: '2026-11-05' },
    ],
  },
  {
    id: 'r02', type: 'ASSIGN', status: 'PENDING', requesterId: 'u04', caseId: 'c04', createdAt: '2026-10-14T09:10:00.000Z',
    summary: 'Requesting Associate support for document collation', payload: { associateId: 'u05' },
  },
];

const ago = (m) => new Date(Date.now() - m * 60000).toISOString();
const log = (id, m, actorId, actorName, role, action, clientName, caseNo, status, detail) => ({ id, ts: ago(m), actorId, actorName, role, action, clientName, caseNo, status, detail });

export const seedAudit = () => [
  log('a01', 4320, 'u01', 'Alexandra Vane', ROLES.MP, 'LOGIN', '', '', 'SUCCESS', 'Credentials verified'),
  log('a02', 4318, 'u01', 'Alexandra Vane', ROLES.MP, 'MFA_VERIFIED', '', '', 'SUCCESS', 'TOTP challenge passed'),
  log('a03', 3900, 'u04', 'Karan Shah', ROLES.SENIOR, 'CASE_FINALIZED', 'Farhan Qureshi', 'VCA/OTS/2026/0163', 'SUCCESS', 'Settlement terms finalized'),
  log('a04', 2880, 'u02', 'Rohan Mehta', ROLES.ADMIN, 'USER_DEACTIVATED', '', '', 'SUCCESS', 'Vikram Sethi access revoked'),
  log('a05', 1500, 'u07', 'Vikram Sethi', ROLES.ASSOCIATE, 'LOGIN_BLOCKED', '', '', 'DENIED', 'Account deactivated'),
  log('a06', 980, 'u05', 'Ananya Rao', ROLES.ASSOCIATE, 'EDIT_SUBMITTED', 'Arjun Thakur', 'VCA/OTS/2026/0157', 'PENDING', '2 field(s) changed — routed for approval'),
  log('a07', 420, 'u03', 'Priya Iyer', ROLES.SENIOR, 'DOCUMENT_DOWNLOAD', 'Meera Kulkarni', 'VCA/OTS/2026/0142', 'ALERTED', 'Settlement Proposal downloaded'),
  log('a08', 160, 'u04', 'Karan Shah', ROLES.SENIOR, 'ASSIGN_REQUEST', 'Lakshmi Narayanan', 'VCA/OTS/2026/0171', 'PENDING', 'Requested Ananya Rao'),
  log('a09', 35, 'u06', 'Dev Malhotra', ROLES.ASSOCIATE, 'MFA_FAILED', '', '', 'FAILED', 'Invalid TOTP code'),
];

export const EVENT_TYPES = [
  { key: 'LOGIN', group: 'Access', label: 'Successful login', desc: 'Credentials accepted at the gateway' },
  { key: 'LOGIN_BLOCKED', group: 'Access', label: 'Blocked / failed login', desc: 'Wrong password or deactivated account' },
  { key: 'MFA_FAILED', group: 'Access', label: 'MFA challenge failed', desc: 'Invalid TOTP code entered' },
  { key: 'USER_ONBOARDED', group: 'Access', label: 'New signatory onboarded', desc: 'Sign-up with MFA awaiting activation' },
  { key: 'CASE_CREATED', group: 'Cases', label: 'Client onboarded', desc: 'New case & loan record created' },
  { key: 'CASE_EDITED', group: 'Cases', label: 'Case edited directly', desc: 'Senior/MP/Admin direct update' },
  { key: 'CASE_FINALIZED', group: 'Cases', label: 'Case finalized', desc: 'Settlement terms locked' },
  { key: 'EDIT_SUBMITTED', group: 'Cases', label: 'Edit submitted for approval', desc: 'Associate change routed to queue' },
  { key: 'ASSIGN_REQUEST', group: 'Team', label: 'Associate assignment requested', desc: 'Senior Associate team request' },
  { key: 'TEAM_CHANGED', group: 'Team', label: 'Case team changed', desc: 'Assignment added or removed' },
  { key: 'USER_DEACTIVATED', group: 'Team', label: 'User deactivated / reactivated', desc: 'Access state toggled' },
  { key: 'ROLE_CHANGED', group: 'Team', label: 'Role changed', desc: 'User role reassigned' },
  { key: 'APPROVAL_DECISION', group: 'Governance', label: 'Approval decided', desc: 'Request approved or rejected' },
  { key: 'DELETE_REQUEST', group: 'Governance', label: 'Deletion requested', desc: 'Technical Admin delete request' },
  { key: 'RECORD_DELETED', group: 'Governance', label: 'Record deleted', desc: 'Deletion executed after approval' },
  { key: 'DOCUMENT_DOWNLOAD', group: 'Governance', label: 'Document downloaded', desc: 'Always alerts Managing Partner (locked)', locked: true },
];

export const defaultPrefs = () =>
  Object.fromEntries(EVENT_TYPES.map((e) => [e.key, ['DOCUMENT_DOWNLOAD', 'LOGIN_BLOCKED', 'DELETE_REQUEST', 'EDIT_SUBMITTED', 'ASSIGN_REQUEST', 'USER_DEACTIVATED', 'USER_ONBOARDED'].includes(e.key)]));
