// Mock Core Banking (CBS) / CIBIL Commercial / MCA21 registry used by the Onboard Client "Fetch" action.
// Values are stored in rupees, matching the case schema.

const PROFILES = [
  {
    client: { name: 'Deccan Agro Exports Ltd.', cin: 'L01403TN2006PLC061287', pan: 'AADCD8823K', aadhaar: '', signatory: 'Ms. Revathi Subramaniam, Whole-time Director', phone: '+91 44 2815 6630', email: 'cs@deccanagro.co.in', address: 'No. 44, Rajaji Salai, Parrys, Chennai 600001' },
    lender: { bank: 'Canara Bank', consortium: 'Canara-led consortium of 3 (Canara, Indian Bank, UBI)', branch: 'Mid Corporate Branch, Chennai', officer: 'S. Venkatesh, Chief Manager', officerContact: '+91 44 2534 8810' },
    loan: { accountNo: '1258261000412', type: 'Working Capital', principal: 214000000, outstanding: 287450000, sanctionDate: '2019-11-04', npaDate: '2025-09-30' },
    ots: { amount: 181000000, upfront: 45250000, tenureMonths: 9, instalments: 3, dueDate: '2027-06-30' },
    legal: { forum: 'DRT Chennai-II', forumCaseNo: 'OA/611/2025' },
    cibil: 'CMR-8 · 2 SMA-2 flags',
  },
  {
    client: { name: 'Vasundhara Infra Projects Pvt. Ltd.', cin: 'U45200DL2012PTC238411', pan: 'AAFCV2290M', aadhaar: '', signatory: 'Mr. Anil Vasudev, Director', phone: '+91 11 4105 7720', email: 'finance@vasundharainfra.in', address: '6th Floor, Ansal Bhawan, KG Marg, New Delhi 110001' },
    lender: { bank: 'Punjab National Bank', consortium: 'Sole banking arrangement', branch: 'Large Corporate Branch, New Delhi', officer: 'Meenakshi Arora, DGM', officerContact: '+91 11 2371 9902' },
    loan: { accountNo: '0153008700021190', type: 'Term Loan', principal: 750000000, outstanding: 968300000, sanctionDate: '2017-08-14', npaDate: '2024-12-31' },
    ots: { amount: 590000000, upfront: 147500000, tenureMonths: 18, instalments: 6, dueDate: '2028-03-31' },
    legal: { forum: 'NCLT New Delhi Bench', forumCaseNo: 'CP(IB)/1184/ND/2025' },
    cibil: 'CMR-9 · Wilful default review pending',
  },
  {
    client: { name: 'Konark Specialty Chemicals Ltd.', cin: 'L24110GJ2004PLC044917', pan: 'AABCK6614H', aadhaar: '', signatory: 'Mr. Paresh Konark, Chairman & MD', phone: '+91 79 2658 4410', email: 'investor@konarkchem.com', address: 'Survey No. 212, GIDC Ankleshwar, Bharuch 393002' },
    lender: { bank: 'Bank of Baroda', consortium: 'NCD holders via Axis Trustee (Series A & B)', branch: 'Corporate Financial Services, Vadodara', officer: 'Nikhil Shah, AGM', officerContact: '+91 265 236 1180' },
    loan: { accountNo: 'BOB-NCD-2021-0047', type: 'Non-Convertible Debentures (NCD)', principal: 1250000000, outstanding: 1418000000, sanctionDate: '2021-02-10', npaDate: '2025-03-31' },
    ots: { amount: 1035000000, upfront: 310500000, tenureMonths: 24, instalments: 8, dueDate: '2028-09-30' },
    legal: { forum: 'NCLT Mumbai Bench', forumCaseNo: 'CP(IB)/552/MB/2025' },
    cibil: 'CRISIL BB- (downgraded) · ICRA watch negative',
  },
  {
    client: { name: 'Meghna Textiles & Garments Pvt. Ltd.', cin: 'U17299WB2010PTC151220', pan: 'AAGCM9031P', aadhaar: '', signatory: 'Mrs. Sushmita Ghosh, Managing Director', phone: '+91 33 4060 2277', email: 'accounts@meghnatex.in', address: '22, Camac Street, Kolkata 700016' },
    lender: { bank: 'Union Bank of India', consortium: 'Multiple banking (UBI, IDBI)', branch: 'Industrial Finance Branch, Kolkata', officer: 'Arindam Bose, Chief Manager', officerContact: '+91 33 2248 6631' },
    loan: { accountNo: '520101004418823', type: 'Cash Credit', principal: 96000000, outstanding: 131700000, sanctionDate: '2020-06-18', npaDate: '2025-10-31' },
    ots: { amount: 84000000, upfront: 21000000, tenureMonths: 6, instalments: 2, dueDate: '2027-03-31' },
    legal: { forum: 'DRT Kolkata-I', forumCaseNo: 'OA/309/2026' },
    cibil: 'CMR-7 · 1 SMA-1 flag',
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

/**
 * Federated lookup against live Backend Registry API (configured via `.env` / `env.prod`)
 * with automatic fallback to local CBS / CIBIL / MCA21 simulation profiles.
 */
export async function fetchRegistry(query = '', onStep = () => {}) {
  const remote = await backendApi.lookupRegistry(query);
  if (remote.ok && remote.data && remote.data.client) {
    for (const s of REGISTRY_SOURCES) {
      await wait(150);
      onStep(s.key);
    }
    return structuredClone(remote.data);
  }

  const q = query.trim().toLowerCase();
  const hit = q && PROFILES.find((p) => [p.client.pan, p.client.cin, p.client.name].some((v) => v.toLowerCase().includes(q)));
  const profile = hit || PROFILES[cursor++ % PROFILES.length];
  for (const s of REGISTRY_SOURCES) {
    await wait(380);
    onStep(s.key);
  }
  return structuredClone(profile);
}
