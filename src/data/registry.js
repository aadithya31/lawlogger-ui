// Mock Core Banking (CBS) / CIBIL Commercial / MCA21 registry used by the Onboard Client "Fetch" action.
// Values are stored in rupees, matching the case schema.

const PROFILES = [
  {
    client: { name: 'Deccan Agro Exports Ltd.', cin: 'L01403TN2006PLC061287', pan: 'AADCD8823K', aadhaar: '', signatory: 'Ms. Revathi Subramaniam, Whole-time Director', phone: '+91 44 2815 6630', email: 'cs@deccanagro.co.in', address: 'No. 44, Rajaji Salai, Parrys, Chennai 600001' },
    lender: { bank: 'Canara Bank', consortium: 'Canara-led consortium of 3 (Canara, Indian Bank, UBI)', branch: 'Mid Corporate Branch, Chennai', officer: 'S. Venkatesh, Chief Manager', officerContact: '+91 44 2534 8810' },
    loan: { accountNo: '1258261000412', type: 'Working Capital', principal: 214000000, outstanding: 287450000, sanctionDate: '2019-11-04', npaDate: '2025-09-30' },
    ots: { amount: 181000000, upfront: 45250000, tenureMonths: 9, instalments: 3, dueDate: '2027-06-30' },
    legal: { forum: 'DRT Chennai-II', forumCaseNo: 'OA/611/2025' },
    sop: {
      defermentReason: 'Export shipment delays, overseas buyer defaults, and severe working-capital contraction',
      defermentDetails: 'Unforeseen maritime logistics disruptions and delayed export proceeds led to temporary working-capital shortfall.',
      preferredLocation: 'No. 44, Rajaji Salai, Parrys, Chennai 600001',
      parentOrSpouseName: 'Mr. K. Subramaniam',
      familyMembers: 'Mr. K. Subramaniam (Spouse), Ms. Divya Subramaniam (Daughter)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid',
      securityCheques: '2 Security PDCs Recorded',
    },
    cibil: 'CMR-8 · 2 SMA-2 flags',
  },
  {
    client: { name: 'Vasundhara Infra Projects Pvt. Ltd.', cin: 'U45200DL2012PTC238411', pan: 'AAFCV2290M', aadhaar: '', signatory: 'Mr. Anil Vasudev, Director', phone: '+91 11 4105 7720', email: 'finance@vasundharainfra.in', address: '6th Floor, Ansal Bhawan, KG Marg, New Delhi 110001' },
    lender: { bank: 'Punjab National Bank', consortium: 'Sole banking arrangement', branch: 'Large Corporate Branch, New Delhi', officer: 'Meenakshi Arora, DGM', officerContact: '+91 11 2371 9902' },
    loan: { accountNo: '0153008700021190', type: 'Term Loan', principal: 750000000, outstanding: 968300000, sanctionDate: '2017-08-14', npaDate: '2024-12-31' },
    ots: { amount: 590000000, upfront: 147500000, tenureMonths: 18, instalments: 6, dueDate: '2028-03-31' },
    legal: { forum: 'NCLT New Delhi Bench', forumCaseNo: 'CP(IB)/1184/ND/2025' },
    sop: {
      defermentReason: 'Delayed EPC milestone billing clearances and prolonged infrastructure contract arbitration',
      defermentDetails: 'Receivables held up in public-sector infrastructure bills caused acute temporary cash-flow mismatch.',
      preferredLocation: 'VC & Associates, C/o 91 Springboard, Level 2, Augusta Point, Golf Course Road, Sector 53, Gurugram – 122002',
      parentOrSpouseName: 'Mr. Madan Lal Vasudev',
      familyMembers: 'Mrs. Ritu Vasudev (Wife), Mr. Kartik Vasudev (Son)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid',
      securityCheques: '2 Security PDCs Recorded',
    },
    cibil: 'CMR-9 · Wilful default review pending',
  },
  {
    client: { name: 'Konark Specialty Chemicals Ltd.', cin: 'L24110GJ2004PLC044917', pan: 'AABCK6614H', aadhaar: '', signatory: 'Mr. Paresh Konark, Chairman & MD', phone: '+91 79 2658 4410', email: 'investor@konarkchem.com', address: 'Survey No. 212, GIDC Ankleshwar, Bharuch 393002' },
    lender: { bank: 'Bank of Baroda', consortium: 'NCD holders via Axis Trustee (Series A & B)', branch: 'Corporate Financial Services, Vadodara', officer: 'Nikhil Shah, AGM', officerContact: '+91 265 236 1180' },
    loan: { accountNo: 'BOB-NCD-2021-0047', type: 'Non-Convertible Debentures (NCD)', principal: 1250000000, outstanding: 1418000000, sanctionDate: '2021-02-10', npaDate: '2025-03-31' },
    ots: { amount: 1035000000, upfront: 310500000, tenureMonths: 24, instalments: 8, dueDate: '2028-09-30' },
    legal: { forum: 'NCLT Mumbai Bench', forumCaseNo: 'CP(IB)/552/MB/2025' },
    sop: {
      defermentReason: 'Plant shutdown for regulatory environmental upgrade and spike in imported feedstock prices',
      defermentDetails: 'Mandatory 4-month plant retrofit halted production and temporarily disrupted scheduled coupon/EMI servicing.',
      preferredLocation: 'Survey No. 212, GIDC Ankleshwar, Bharuch 393002',
      parentOrSpouseName: 'Mr. Dhirajlal Konark',
      familyMembers: 'Mrs. Bhavna Konark (Wife), Mr. Neel Konark (Son)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid',
      securityCheques: '2 Security PDCs Recorded',
    },
    cibil: 'CRISIL BB- (downgraded) · ICRA watch negative',
  },
  {
    client: { name: 'Meghna Textiles & Garments Pvt. Ltd.', cin: 'U17299WB2010PTC151220', pan: 'AAGCM9031P', aadhaar: '', signatory: 'Mrs. Sushmita Ghosh, Managing Director', phone: '+91 33 4060 2277', email: 'accounts@meghnatex.in', address: '22, Camac Street, Kolkata 700016' },
    lender: { bank: 'Union Bank of India', consortium: 'Multiple banking (UBI, IDBI)', branch: 'Industrial Finance Branch, Kolkata', officer: 'Arindam Bose, Chief Manager', officerContact: '+91 33 2248 6631' },
    loan: { accountNo: '520101004418823', type: 'Cash Credit', principal: 96000000, outstanding: 131700000, sanctionDate: '2020-06-18', npaDate: '2025-10-31' },
    ots: { amount: 84000000, upfront: 21000000, tenureMonths: 6, instalments: 2, dueDate: '2027-03-31' },
    legal: { forum: 'DRT Kolkata-I', forumCaseNo: 'OA/309/2026' },
    sop: {
      defermentReason: 'Cancellation of seasonal apparel export orders and inventory holding losses',
      defermentDetails: 'European retail buyers cancelled Q3 purchase orders, resulting in acute temporary cash-flow strain.',
      preferredLocation: '22, Camac Street, 3rd Floor Conference Room, Kolkata 700016',
      parentOrSpouseName: 'Mr. Debashish Ghosh',
      familyMembers: 'Mr. Debashish Ghosh (Husband), Ms. Ananya Ghosh (Daughter)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid',
      securityCheques: '2 Security PDCs Recorded',
    },
    cibil: 'CMR-7 · 1 SMA-1 flag',
  },
  {
    client: { name: 'Vikramaditya Singhania (Retail Promoter)', cin: '', pan: 'ABVPS4812K', aadhaar: '8419', signatory: 'Mr. Vikramaditya Singhania, Individual Borrower', phone: '+91 98201 44910', email: 'v.singhania@personal-estate.in', address: '14B, Worli Sea Face, Mumbai 400018' },
    lender: { bank: 'HDFC Bank Ltd.', consortium: 'Sole Retail Lending Arrangement', branch: 'Special Operations, Lower Parel, Mumbai', officer: 'Rohan Kulkarni, AVP Recovery', officerContact: '+91 22 6160 7721' },
    loan: { accountNo: 'HDFC-LAP-88392011', type: 'Personal Loan', principal: 45000000, outstanding: 58900000, sanctionDate: '2021-07-15', npaDate: '2025-08-31' },
    ots: { amount: 38500000, upfront: 9625000, tenureMonths: 6, instalments: 3, dueDate: '2027-04-30' },
    legal: { forum: 'DRT Mumbai-I', forumCaseNo: 'OA/892/2026' },
    sop: {
      defermentReason: 'Severe business loss in retail hospitality venture and medical treatment of parents',
      defermentDetails: 'Closure of leased retail outlets combined with family medical emergencies severely impacted personal cash flow.',
      preferredLocation: '14B, Worli Sea Face, Mumbai 400018 (By prior appointment through VC & Associates)',
      parentOrSpouseName: 'Mr. Harshvardhan Singhania',
      familyMembers: 'Mrs. Avantika Singhania (Wife), Mr. Harshvardhan Singhania (Father)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid',
      securityCheques: '2 Security PDCs Recorded',
    },
    cibil: 'Consumer CIBIL 612 · Retail DPD 180+',
  },
  {
    client: { name: 'Suryodaya Logistics & Warehousing LLP', cin: '', pan: 'AALFS7731D', aadhaar: '', signatory: 'Mr. Harshvardhan Mehta, Designated Partner', phone: '+91 79 4002 9182', email: 'partners@suryodayallp.in', address: 'Plot 19, Sarkhej-Bavla Highway, Ahmedabad 382210' },
    lender: { bank: 'ICICI Bank Ltd.', consortium: 'Sole Banking (LLP Commercial Facility)', branch: 'SME & Mid-Market Branch, Ahmedabad', officer: 'Pranav Desai, Chief Manager', officerContact: '+91 79 3011 4490' },
    loan: { accountNo: 'ICICI-LLP-00391822', type: 'Business Loan', principal: 115000000, outstanding: 148200000, sanctionDate: '2020-10-22', npaDate: '2025-06-30' },
    ots: { amount: 96000000, upfront: 24000000, tenureMonths: 9, instalments: 3, dueDate: '2027-05-31' },
    legal: { forum: 'DRT Pune', forumCaseNo: 'OA/418/2026' },
    sop: {
      defermentReason: 'Warehouse lease termination by anchor tenant and fleet operating losses',
      defermentDetails: 'Sudden exit of anchor cold-chain client left 65% of warehousing capacity unutilized for two quarters.',
      preferredLocation: 'Plot 19, Sarkhej-Bavla Highway, Administrative Office, Ahmedabad 382210',
      parentOrSpouseName: 'Mr. Kantilal Mehta',
      familyMembers: 'Mrs.Kinjal Mehta (Wife), Mr. Kantilal Mehta (Father)',
      callForwardingNo: '+91 90356 73295',
      furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
      onboardingFee: '₹ 2,999/- Paid',
      securityCheques: '2 Security PDCs Recorded',
    },
    cibil: 'Commercial CIBIL CMR-6 · LLPIN AAU-4912 Verified',
  },
];

let cursor = 0;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export const REGISTRY_SOURCES = [
  { key: 'CBS', label: 'Core Banking (CBS)', detail: 'Facility & dues ledger' },
  { key: 'CIBIL', label: 'CIBIL Commercial', detail: 'CMR rank & SMA flags' },
  { key: 'MCA', label: 'MCA21 Registry', detail: 'CIN, signatories, charges' },
];

import { backendApi } from '../lib/apiClient';
import { isDevMode } from '../config/runtimeEnv';
import { identifyEntity } from '../lib/identifierDetector';

/**
 * Computes active registry steps and dynamic source metadata based on the detected identifier.
 */
export function getRoutingSourcesForEntity(identification) {
  const route = identification?.downstreamRoute || 'NONE';

  if (route === 'CONSUMER_CIBIL') {
    return [
      { key: 'CBS', label: 'Core Banking (CBS)', detail: 'Retail LAN & dues ledger', skipped: false },
      { key: 'CIBIL', label: 'Consumer CIBIL Bureau', detail: 'Individual credit score & DPD', skipped: false },
      { key: 'MCA', label: 'MCA21 Corporate Registry', detail: 'Skipped for Individual PAN (P)', skipped: true },
    ];
  }

  if (route === 'LLP_MCA') {
    return [
      { key: 'CBS', label: 'Core Banking (CBS)', detail: 'Firm / LLP facility ledger', skipped: false },
      { key: 'CIBIL', label: 'CIBIL Commercial', detail: 'Firm CMR rank & credit exposure', skipped: false },
      { key: 'MCA', label: 'MCA21 (LLPIN Registry)', detail: 'LLP master data & partners via LLPIN', skipped: false },
    ];
  }

  if (route === 'MCA_CORPORATE') {
    return [
      { key: 'CBS', label: 'Core Banking (CBS)', detail: 'Corporate facility & dues ledger', skipped: false },
      { key: 'CIBIL', label: 'CIBIL Commercial', detail: 'Corporate CMR rank & SMA flags', skipped: false },
      { key: 'MCA', label: 'Corporate MCA21 Records', detail: '21-char CIN master data & charges', skipped: false },
    ];
  }

  return REGISTRY_SOURCES.map((s) => ({ ...s, skipped: false }));
}

/**
 * Federated lookup against live Backend Registry API (configured via `.env` / `env.prod`)
 * with automatic fallback to local CBS / CIBIL / MCA21 simulation profiles.
 */
export async function fetchRegistry(query = '', onStep = () => {}) {
  const identification = identifyEntity(query);
  const routingSources = getRoutingSourcesForEntity(identification);
  const activeSteps = routingSources.filter((s) => !s.skipped);

  const remote = await backendApi.lookupRegistry(query);
  if (remote.ok && remote.data && remote.data.client) {
    for (const s of activeSteps) {
      await wait(150);
      onStep(s.key);
    }
    return structuredClone(remote.data);
  }

  if (!isDevMode()) {
    return null;
  }

  const q = query.trim().toLowerCase();
  let hit = q && PROFILES.find((p) => [p.client.pan, p.client.cin, p.client.name].some((v) => v && v.toLowerCase().includes(q)));

  // If user entered a valid PAN or CIN not in static hits, select matching category profile and stamp the user's exact identifier
  if (!hit && identification.isValid) {
    if (identification.subType === 'INDIVIDUAL') {
      hit = PROFILES.find((p) => p.client.pan[3] === 'P');
    } else if (identification.subType === 'PARTNERSHIP_LLP') {
      hit = PROFILES.find((p) => p.client.pan[3] === 'F');
    } else {
      hit = PROFILES[cursor++ % 4];
    }
  }

  const baseProfile = structuredClone(hit || PROFILES[cursor++ % 4]);

  if (identification.isValid) {
    if (identification.type === 'CIN') {
      baseProfile.client.cin = identification.normalizedInput;
    } else if (identification.type === 'PAN') {
      baseProfile.client.pan = identification.normalizedInput;
      if (identification.subType === 'INDIVIDUAL' || identification.subType === 'PARTNERSHIP_LLP') {
        baseProfile.client.cin = '';
      }
    }
  }

  for (const s of activeSteps) {
    await wait(340);
    onStep(s.key);
  }
  return baseProfile;
}
