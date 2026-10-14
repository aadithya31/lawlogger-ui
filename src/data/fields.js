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

export const BANKS = ['HDFC Bank Ltd.', 'ICICI Bank Ltd.', 'State Bank of India', 'Axis Bank Ltd.', 'Kotak Mahindra Bank', 'Bajaj Finance Ltd.', 'Tata Capital Ltd.', 'IDFC FIRST Bank', 'Yes Bank Ltd.', 'Aditya Birla Finance'];
export const LOAN_TYPES = ['Personal Loan', 'Credit Card Dues', 'Business Loan', 'Home Loan Top-up', 'Vehicle Loan', 'Gold Loan', 'Consumer Durable Loan'];

// Single schema for onboarding, update view, diff labels and DOCX generation.
export const SECTIONS = [
  {
    key: 'client', code: '§ 01', title: 'Client Particulars',
    fields: [
      { k: 'name', label: 'Client Full Name', req: true, ph: 'As per KYC' },
      { k: 'pan', label: 'PAN', req: true, ph: 'ABCDE1234F', pattern: /^[A-Z]{5}\d{4}[A-Z]$/, upper: true, hint: '10-char PAN' },
      { k: 'aadhaar', label: 'Aadhaar (Last 4)', ph: '1234', pattern: /^\d{4}$/, hint: 'Masked — last 4 digits only' },
      { k: 'phone', label: 'Mobile', req: true, ph: '+91 98XXX XXXXX' },
      { k: 'email', label: 'Email', type: 'email', ph: 'client@domain.in', pattern: /^\S+@\S+\.\S+$/ },
      { k: 'address', label: 'Residential Address', wide: true, ph: 'Flat, Street, City, PIN' },
    ],
  },
  {
    key: 'lender', code: '§ 02', title: 'Lender / Financial Institution',
    fields: [
      { k: 'bank', label: 'Lender Name', req: true, type: 'select', options: BANKS },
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
      { k: 'tenureMonths', label: 'Tenure (Months)', type: 'number', ph: '6' },
      { k: 'instalments', label: 'No. of Instalments', type: 'number', ph: '3' },
      { k: 'dueDate', label: 'Final Payment Due', type: 'date' },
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
  client: { name: '', pan: '', aadhaar: '', phone: '', email: '', address: '' },
  lender: { bank: '', branch: '', officer: '', officerContact: '' },
  loan: { accountNo: '', type: '', principal: '', outstanding: '', sanctionDate: '', npaDate: '' },
  ots: { amount: '', tenureMonths: '', instalments: '', dueDate: '' },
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
  return errors;
}

export function diffCase(before, after) {
  const changes = [];
  for (const s of SECTIONS)
    for (const f of s.fields) {
      const a = before[s.key]?.[f.k] ?? '', b = after[s.key]?.[f.k] ?? '';
      if (String(a) !== String(b)) changes.push({ path: `${s.key}.${f.k}`, label: f.label, from: a, to: b });
    }
  if ((before.notes || '') !== (after.notes || '')) changes.push({ path: 'notes', label: 'Case Notes', from: before.notes || '', to: after.notes || '' });
  return changes;
}

export function applyChanges(obj, changes) {
  const next = structuredClone(obj);
  for (const ch of changes) {
    const [a, b] = ch.path.split('.');
    if (b) next[a] = { ...next[a], [b]: ch.to };
    else next[a] = ch.to;
  }
  return next;
}
