export const inr = (n) =>
  n === '' || n == null || isNaN(n) ? '—' : new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(Number(n));

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) : '—');

export const fmtTs = (d) => {
  const x = new Date(d);
  const p = (n) => String(n).padStart(2, '0');
  return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())} ${p(x.getHours())}:${p(x.getMinutes())}:${p(x.getSeconds())}`;
};

export const relTime = (d) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
};

export const waiverPct = (c) => {
  const o = Number(c?.loan?.outstanding), a = Number(c?.ots?.amount);
  return o > 0 && a >= 0 ? (((o - a) / o) * 100).toFixed(1) : '—';
};
export const haircutPct = waiverPct;

// ₹ Crore helpers — money is always stored in rupees.
export const CR = 1e7;
export const toCr = (n) => (n === '' || n == null || isNaN(n) ? '' : +(Number(n) / CR).toFixed(4));
export const fromCr = (s) => (s === '' || s == null || isNaN(s) ? '' : Math.round(Number(s) * CR));
export const inrCr = (n) => (n === '' || n == null || isNaN(n) ? '—' : `₹ ${(Number(n) / CR).toFixed(4)} Cr`);

// Convert an integer INR amount into Indian numbering system words (Crore, Lakh, Thousand, Hundred).
export function numberToIndianWords(amount) {
  if (amount === '' || amount == null || isNaN(amount)) return '';
  const n = Math.round(Number(amount));
  if (n <= 0) return 'Zero';
  const ones = [
    '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine',
    'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen',
    'Seventeen', 'Eighteen', 'Nineteen',
  ];
  const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
  const twoDigit = (num) => {
    if (num < 20) return ones[num];
    return `${tens[Math.floor(num / 10)]}${num % 10 ? ' ' + ones[num % 10] : ''}`;
  };
  const threeDigit = (num) => {
    const h = Math.floor(num / 100);
    const rem = num % 100;
    return `${h ? ones[h] + ' Hundred' : ''}${h && rem ? ' and ' : ''}${rem ? twoDigit(rem) : ''}`;
  };
  const parts = [];
  let rem = n;
  const crore = Math.floor(rem / 10000000);
  if (crore > 0) {
    parts.push(`${threeDigit(crore)} Crore`);
    rem %= 10000000;
  }
  const lakh = Math.floor(rem / 100000);
  if (lakh > 0) {
    parts.push(`${twoDigit(lakh)} Lakh`);
    rem %= 100000;
  }
  const thousand = Math.floor(rem / 1000);
  if (thousand > 0) {
    parts.push(`${twoDigit(thousand)} Thousand`);
    rem %= 1000;
  }
  if (rem > 0) {
    parts.push(threeDigit(rem));
  }
  return parts.join(' ').trim();
}

export const BANKS = ['State Bank of India', 'HDFC Bank Ltd.', 'ICICI Bank Ltd.', 'Axis Bank Ltd.', 'Kotak Mahindra Bank', 'Punjab National Bank', 'Canara Bank', 'Bank of Baroda', 'Union Bank of India', 'Bajaj Finance Ltd.', 'Tata Capital Ltd.', 'IDFC FIRST Bank', 'Yes Bank Ltd.', 'Aditya Birla Finance'];
export const LOAN_TYPES = ['Term Loan', 'Working Capital', 'Cash Credit', 'Non-Convertible Debentures (NCD)', 'Personal Loan', 'Credit Card Dues', 'Business Loan', 'Home Loan Top-up', 'Vehicle Loan', 'Gold Loan', 'Consumer Durable Loan'];
export const FORUMS = ['DRT Mumbai-I', 'DRT Mumbai-II', 'DRT Delhi-I', 'DRT Chennai-II', 'DRT Pune', 'DRT Kolkata-I', 'NCLT Mumbai Bench', 'NCLT New Delhi Bench', 'NCLT Bengaluru Bench', 'NCLT Kolkata Bench', 'Pre-Litigation (Lok Adalat)'];
export const DEPARTMENTS = ['Banking & Restructuring', 'Insolvency & NCLT', 'DRT Litigation', 'Corporate Advisory', 'Retail Debt Resolution', 'Chambers Technology'];

// Single schema for onboarding, update view, diff labels and DOCX generation.
export const SECTIONS = [
  {
    key: 'client', code: '§ 01', title: 'Client Particulars',
    fields: [
      { k: 'name', label: 'Borrower Name', req: true, ph: 'As per KYC / MCA' },
      { k: 'cin', label: 'CIN', ph: 'U17110MH2011PTC215432', pattern: /^[LU]\d{5}[A-Z]{2}\d{4}[A-Z]{3}\d{6}$/, upper: true, hint: '21-char MCA Corporate ID (corporates only)' },
      { k: 'pan', label: 'PAN', req: true, ph: 'ABCDE1234F', pattern: /^[A-Z]{5}\d{4}[A-Z]$/, upper: true, hint: '10-char PAN' },
      { k: 'aadhaar', label: 'Aadhaar (Last 4)', ph: '1234', pattern: /^\d{4}$/, hint: 'Masked — last 4 digits only' },
      { k: 'signatory', label: 'Authorized Signatory', ph: 'Name, Designation' },
      { k: 'phone', label: 'Mobile', req: true, ph: '+91 98XXX XXXXX' },
      { k: 'email', label: 'Email', type: 'email', ph: 'client@domain.in', pattern: /^\S+@\S+\.\S+$/ },
      { k: 'address', label: 'Registered Address', wide: true, ph: 'Flat, Street, City, PIN' },
    ],
  },
  {
    key: 'lender', code: '§ 02', title: 'Lender / Financial Institution',
    fields: [
      { k: 'bank', label: 'Lender Name', req: true, type: 'select', options: BANKS },
      { k: 'consortium', label: 'Consortium', ph: 'e.g. SBI-led consortium of 4' },
      { k: 'branch', label: 'Branch', req: true, ph: 'Branch, City' },
      { k: 'officer', label: 'Recovery Officer', ph: 'Name' },
      { k: 'officerContact', label: 'Officer Contact', ph: '+91 …' },
    ],
  },
  {
    key: 'loan', code: '§ 03', title: 'Loan Account',
    fields: [
      { k: 'accountNo', label: 'Loan Account No.', req: true, ph: 'Account / LAN' },
      { k: 'type', label: 'Facility Type', req: true, type: 'select', options: LOAN_TYPES },
      { k: 'principal', label: 'Sanctioned Principal (₹)', req: true, type: 'money' },
      { k: 'outstanding', label: 'Total Outstanding (₹)', req: true, type: 'money' },
      { k: 'sanctionDate', label: 'Sanction Date', type: 'date' },
      { k: 'npaDate', label: 'NPA Classification Date', type: 'date' },
    ],
  },
  {
    key: 'ots', code: '§ 04', title: 'One-Time Settlement (OTS)',
    fields: [
      { k: 'amount', label: 'Proposed OTS Amount (₹)', req: true, type: 'money' },
      { k: 'upfront', label: 'Upfront Tranche (₹)', type: 'money' },
      { k: 'tenureMonths', label: 'Tenure (Months)', type: 'number', ph: '6' },
      { k: 'instalments', label: 'No. of Instalments', type: 'number', ph: '3' },
      { k: 'dueDate', label: 'Final Payment Due', type: 'date' },
    ],
  },
  {
    key: 'legal', code: '§ 05', title: 'Legal Forum',
    fields: [
      { k: 'caseRef', label: 'Case Reference ID', ph: 'VCA/REF/…' },
      { k: 'forum', label: 'DRT / NCLT Bench', type: 'select', options: FORUMS },
      { k: 'forumCaseNo', label: 'Forum Case No.', ph: 'OA/1234/2026' },
    ],
  },
  {
    key: 'sop', code: '§ 06', title: 'Resolve 360 SOP & Deferment Profile',
    fields: [
      { k: 'defermentReason', label: 'Reason for EMI Deferment (Step 6)', wide: true, ph: 'e.g. Loss of employment / medical emergency / business disruption' },
      { k: 'defermentDetails', label: 'Detailed Hardship Circumstances', wide: true, ph: 'Specific facts giving rise to temporary repayment difficulty' },
      { k: 'preferredLocation', label: 'Preferred Meeting Location (Step 8–9)', wide: true, ph: 'e.g. Client office / Chamber of VC & Associates' },
      { k: 'parentOrSpouseName', label: 'S/o / D/o / W/o (Parent / Spouse Name)', ph: 'For Letter of Authorization' },
      { k: 'familyMembers', label: 'Family Members (Step 5 Annexure B)', wide: true, ph: 'e.g. Mrs. Sunita (Wife), Mr. Rohan (Son)' },
      { k: 'callForwardingNo', label: 'Call Forwarding Number (Step 10)', ph: '+91 90356 73295' },
      { k: 'furtherContact', label: 'Registered Further Contact (Step 5)', ph: 'Nischal (Settlement Officer) — +91 90356 73295' },
      { k: 'onboardingFee', label: 'Onboarding Fee Status (Step 1)', ph: '₹ 2,999/- Paid' },
      { k: 'securityCheques', label: 'Security Cheques Recorded (Step 1)', ph: 'e.g. 2 PDCs recorded in Annexure F Agreement' },
    ],
  },
];

export const FIELD_INDEX = Object.fromEntries(
  SECTIONS.flatMap((s) => s.fields.map((f) => [`${s.key}.${f.k}`, { ...f, section: s.title }])),
);

export const formatValue = (path, v) => {
  const f = FIELD_INDEX[path];
  if (!f) return v === '' || v == null ? '—' : String(v);
  if (f.type === 'money') return inr(v);
  if (f.type === 'date') return fmtDate(v);
  return v === '' || v == null ? '—' : String(v);
};

export const emptyCase = () => ({
  client: { name: '', cin: '', pan: '', aadhaar: '', signatory: '', phone: '', email: '', address: '' },
  lender: { bank: '', consortium: '', branch: '', officer: '', officerContact: '' },
  loan: { accountNo: '', type: '', principal: '', outstanding: '', sanctionDate: '', npaDate: '' },
  ots: { amount: '', upfront: '', tenureMonths: '', instalments: '', dueDate: '' },
  legal: { caseRef: '', forum: '', forumCaseNo: '' },
  sop: {
    defermentReason: '',
    defermentDetails: '',
    preferredLocation: '',
    parentOrSpouseName: '',
    familyMembers: '',
    callForwardingNo: '+91 90356 73295',
    furtherContact: 'Nischal (Settlement Officer) — +91 90356 73295',
    onboardingFee: '₹ 2,999/- Paid',
    securityCheques: '2 Security PDCs Recorded (Annexure F)',
  },
  notes: '',
});

export function validateCase(data) {
  const errors = {};
  for (const s of SECTIONS) {
    for (const f of s.fields) {
      const v = data[s.key]?.[f.k];
      const p = `${s.key}.${f.k}`;
      if (f.req && (v === '' || v == null)) errors[p] = 'Required';
      else if (v && f.pattern && !f.pattern.test(String(v))) errors[p] = 'Invalid format';
      else if (f.type === 'money' && v !== '' && (isNaN(v) || Number(v) < 0)) errors[p] = 'Invalid amount';
    }
  }
  if (!errors['ots.amount'] && Number(data.ots.amount) > Number(data.loan.outstanding)) errors['ots.amount'] = 'Exceeds outstanding';
  if (!errors['ots.upfront'] && data.ots.upfront !== '' && data.ots.upfront != null && Number(data.ots.upfront) > Number(data.ots.amount)) errors['ots.upfront'] = 'Exceeds OTS amount';
  return errors;
}

export function diffCase(before, after) {
  const changes = [];
  for (const s of SECTIONS)
    for (const f of s.fields) {
      const a = before[s.key]?.[f.k] ?? '', b = after[s.key]?.[f.k] ?? '';
      if (String(a) !== String(b)) changes.push({ path: `${s.key}.${f.k}`, label: f.label, from: a, to: b });
    }
  if ((before.notes || '') !== (after.notes || '')) {
    changes.push({ path: 'notes', label: 'Hearing / Negotiation Notes', from: before.notes || '', to: after.notes || '' });
  }
  if (after.status && before.status && before.status !== after.status) {
    changes.push({ path: 'status', label: 'Settlement Status', from: before.status, to: after.status });
  }
  if (Array.isArray(after.tranches)) {
    const beforeT = JSON.stringify(before.tranches || []);
    const afterT = JSON.stringify(after.tranches || []);
    if (beforeT !== afterT) {
      const fmtTranches = (arr) =>
        (arr || []).map((t, i) => `T${i + 1}: ${inr(t.amount)} (${t.status || 'SCHEDULED'} · ${t.dueDate || '—'})`).join(' | ');
      changes.push({
        path: 'tranches',
        label: 'Tranche Payment Milestones',
        from: fmtTranches(before.tranches),
        to: fmtTranches(after.tranches),
        rawTo: structuredClone(after.tranches),
      });
    }
  }
  return changes;
}

export function applyChanges(obj, changes) {
  const next = structuredClone(obj);
  for (const ch of changes) {
    if (ch.path === 'tranches' && ch.rawTo) {
      next.tranches = structuredClone(ch.rawTo);
      continue;
    }
    const [a, b] = ch.path.split('.');
    if (b) next[a] = { ...next[a], [b]: ch.to };
    else next[a] = ch.to;
  }
  return next;
}
