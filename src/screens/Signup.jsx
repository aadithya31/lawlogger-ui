import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft, ArrowRight, AtSign, BadgeCheck, Building2, Check, CircleCheck, Copy, Eye, EyeOff, IdCard,
  KeyRound, Lock, Phone, RefreshCw, ShieldCheck, Smartphone, TriangleAlert, UserRound,
} from 'lucide-react';
import { AuthShell } from '../components/shell/Shell';
import { CornerBrackets, cx } from '../components/ui/primitives';
import OtpInput from '../components/ui/OtpInput';
import { useAuth } from '../context/AuthAndRBACContext';
import { ISSUER, newSecret, otpauthUri, verifyTotp } from '../lib/totp';
import { ROLE_LIST, ROLES } from '../lib/rbac';
import { DEPARTMENTS } from '../data/fields';

const DOMAIN = '@chancery-restructuring.aura';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const ROLE_INFO = {
  [ROLES.ASSOCIATE]: { code: 'ASC', desc: 'Assigned pool · edits routed for approval' },
  [ROLES.SENIOR]: { code: 'SNR', desc: 'Assigned pool · direct finalize · request associates' },
  [ROLES.MP]: { code: 'MP', desc: 'Global enclave · team & user governance' },
  [ROLES.ADMIN]: { code: 'ADM', desc: 'Global enclave · gated record deletion' },
};

const PW_RULES = [
  { k: 'len', label: '12+ chars', test: (p) => p.length >= 12 },
  { k: 'case', label: 'Upper & lower', test: (p) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { k: 'num', label: 'Digit', test: (p) => /\d/.test(p) },
  { k: 'sym', label: 'Symbol', test: (p) => /[^A-Za-z0-9]/.test(p) },
];

const inputCls = (err) => cx(
  'h-11 w-full pl-3.5 pr-10 font-sans text-[14px] bg-[#F6F3EC] border text-[#181210] outline-none transition-colors duration-150 placeholder:text-[#A89D90]',
  'focus:border-[#C59B52] focus:bg-white dark:bg-[#120B0A] dark:text-[#F4EFE6] dark:placeholder:text-[#5E534C] dark:focus:border-[#9E7B3B] dark:focus:bg-[#140D0B]',
  err ? 'border-[#B4472F] dark:border-[#C2563D]' : 'border-[#DED6C6] dark:border-[#291E1A]',
);

function Label({ htmlFor, children, right }) {
  return (
    <div className="flex justify-between items-center mb-1.5">
      <label htmlFor={htmlFor} className="text-[10px] font-mono tracking-[0.12em] uppercase text-[#4A4039] dark:text-[#9E9289]">{children}</label>
      {right}
    </div>
  );
}

function Err({ children }) {
  if (!children) return null;
  return <div className="mt-1 font-mono text-[10px] tracking-[0.04em] text-[#9A3A22] dark:text-[#E58A6F]">! {children}</div>;
}

function Progress({ step }) {
  return (
    <div className="flex h-[3px] -mx-px -mt-px">
      <span className="w-1/2 bg-[#B5893D] dark:bg-[#C89D4F]" />
      <span className={cx('w-1/2 transition-colors duration-300', step >= 2 ? 'bg-[#B5893D] dark:bg-[#C89D4F]' : 'bg-[#E9E2D4] dark:bg-[#2B1F1B]')} />
    </div>
  );
}

function StepHeader({ badge = 'Identity Enrolment', label }) {
  return (
    <div className="flex items-start justify-between">
      <span className="border px-2.5 py-1 text-[10px] font-mono tracking-[0.15em] uppercase flex items-center gap-1.5 bg-[#F7F4EC] border-[#DFD5C3] text-[#4A3F35] dark:bg-[#1E1412] dark:border-[#4A3728] dark:text-[#C89D4F]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#1F7A5A] dark:hidden" />
        <ShieldCheck size={11} className="text-[#B5893D] dark:text-[#C89D4F]" />
        {label}
      </span>
      <span className="font-mono text-[11px] tracking-[0.15em] uppercase text-[#9A9086] dark:text-[#6E635B]">{badge}</span>
    </div>
  );
}

function Footer({ right, icon: I }) {
  return (
    <div className="mt-6 pt-4 border-t border-[#EFEAE1] dark:border-[#261B18] flex items-center justify-between font-mono uppercase text-[10px] tracking-[0.14em] text-[#5A5048] dark:text-[#8E8279]">
      <span className="flex items-center gap-1.5"><Lock size={12} className="text-[#1F7A5A] dark:text-[#4CC39A]" />E2E Encrypted Handshake</span>
      <span className="flex items-center gap-1.5"><I size={12} className="text-[#B5893D] dark:text-[#C89D4F]" />{right}</span>
    </div>
  );
}

/* ------------------------------ Step 1 ------------------------------ */

function DetailsStep({ initial, onNext }) {
  const { db, devMode } = useAuth();
  const [f, setF] = useState(initial);
  const [errors, setErrors] = useState({});
  const [show, setShow] = useState(false);
  const [banner, setBanner] = useState('');
  const set = (k) => (e) => { setF((x) => ({ ...x, [k]: e.target.value })); setErrors((x) => ({ ...x, [k]: undefined })); };
  const pwScore = PW_RULES.filter((r) => r.test(f.password)).length;

  const validate = () => {
    const e = {};
    if (f.name.trim().split(/\s+/).length < 2) e.name = 'Enter full legal name (first & last)';
    const handle = f.handle.trim().toLowerCase();
    if (!/^[a-z][a-z0-9.\-_]{2,}$/.test(handle)) e.handle = 'Use letters, digits, dot or hyphen';
    else if (db.users.some((u) => u.email.toLowerCase() === handle + DOMAIN)) e.handle = 'Identity already enrolled';
    if (!/^\+?[\d\s-]{10,}$/.test(f.phone.trim())) e.phone = 'Enter a valid direct line';
    if (!/^[A-Z0-9/-]{5,}$/i.test(f.barId.trim())) e.barId = 'Employee / Bar enrolment ID required';
    if (!f.dept) e.dept = 'Select practice group';
    if (!f.role) e.role = 'Select a clearance level';
    if (pwScore < 4) e.password = 'Passphrase does not meet policy';
    if (f.confirm !== f.password) e.confirm = 'Passphrases do not match';
    return e;
  };

  const submit = (ev) => {
    ev.preventDefault();
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) { setBanner(`${Object.keys(e).length} field(s) require attention before cryptographic binding.`); return; }
    setBanner('');
    onNext(f);
  };

  const fillSample = () => {
    if (!devMode) return;
    const suffix = Math.floor(100 + Math.random() * 899);
    setF({
      name: 'Siddharth Singhania',
      handle: `siddharth.singhania${suffix}`,
      phone: '+91 98204 77190',
      barId: `MAH/${4100 + suffix}/2021`,
      dept: DEPARTMENTS[0],
      role: ROLES.SENIOR,
      password: 'Enclave-Secured-2026!',
      confirm: 'Enclave-Secured-2026!',
    });
    setErrors({});
    setBanner('');
  };

  return (
    <form onSubmit={submit} noValidate>
      <Progress step={1} />
      <div className="p-10">
        <StepHeader badge="Identity Profile" label="Signatory Registration" />
        <div className="flex items-start justify-between gap-3 mt-4">
          <div>
            <h1 className="text-[26px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] leading-tight">Enterprise Enrolment</h1>
            <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1">Register signatory credentials &amp; bind hardware MFA authenticator.</p>
          </div>
          {devMode && (
            <button
              type="button"
              id="su-prefill-sample"
              onClick={fillSample}
              className="shrink-0 h-8 px-2.5 border font-mono text-[10px] tracking-[0.12em] uppercase bg-[#FBF5E8] border-[#C59B52] text-[#7A5A22] hover:bg-[#F5EAD2] dark:bg-[#1F1610] dark:border-[#5C4524] dark:text-[#C89D4F]"
            >
              Auto-Fill Demo
            </button>
          )}
        </div>
        <div className="pb-5 border-b border-[#EFEAE1] dark:border-[#261B18]" />

        {banner && (
          <div role="alert" className="mt-5 border border-l-[3px] p-3 animate-rise bg-[#FDF6E7] border-[#ECD5A6] border-l-[#C2852B] dark:bg-[#1F1609] dark:border-[#5C4320] dark:border-l-[#E0A040] flex gap-2.5">
            <TriangleAlert size={15} className="text-[#B0761E] dark:text-[#E0A040] mt-0.5 shrink-0" />
            <div>
              <div className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#8A5A12] dark:text-[#E0A040]">ERR_422 · VALIDATION_FAILED</div>
              <div className="text-[12px] text-[#5A5048] dark:text-[#9E9289] mt-0.5">{banner}</div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-2 gap-x-4 gap-y-4 mt-5">
          <div className="col-span-2">
            <Label htmlFor="su-name">Full Legal Name</Label>
            <div className="relative">
              <input id="su-name" autoComplete="name" value={f.name} onChange={set('name')} placeholder="As per Bar Council / HR records" className={inputCls(errors.name)} />
              <UserRound size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none" />
            </div>
            <Err>{errors.name}</Err>
          </div>

          <div className="col-span-2">
            <Label htmlFor="su-email" right={<span className="font-mono text-[9px] tracking-[0.12em] uppercase text-[#18795B] dark:text-[#4CC39A] flex items-center gap-1"><CircleCheck size={10} />Domain enforced</span>}>Corporate Email</Label>
            <div className={cx('flex h-11 border transition-colors duration-150 focus-within:border-[#C59B52] dark:focus-within:border-[#9E7B3B]', errors.handle ? 'border-[#B4472F] dark:border-[#C2563D]' : 'border-[#DED6C6] dark:border-[#291E1A]')}>
              <span className="pl-3 flex items-center text-[#8C7A6B] bg-[#F6F3EC] dark:bg-[#120B0A]"><AtSign size={14} /></span>
              <input id="su-email" autoComplete="username" value={f.handle} onChange={set('handle')} placeholder="firstname.lastname" className="flex-1 min-w-0 px-2 font-mono text-[13px] bg-[#F6F3EC] text-[#181210] outline-none focus:bg-white dark:bg-[#120B0A] dark:text-[#F4EFE6] dark:focus:bg-[#140D0B] placeholder:text-[#A89D90] dark:placeholder:text-[#5E534C]" />
              <span className="px-3 flex items-center font-mono text-[11px] border-l border-[#DED6C6] bg-[#EFEAE0] text-[#6E5A3B] dark:bg-[#1A1210] dark:border-[#291E1A] dark:text-[#9E7B3B] whitespace-nowrap">{DOMAIN}</span>
            </div>
            <Err>{errors.handle}</Err>
          </div>

          <div>
            <Label htmlFor="su-phone">Mobile / Direct Line</Label>
            <div className="relative">
              <input id="su-phone" type="tel" autoComplete="tel" value={f.phone} onChange={set('phone')} placeholder="+91 98XXX XXXXX" className={cx(inputCls(errors.phone), 'font-mono text-[13px]')} />
              <Phone size={14} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none" />
            </div>
            <Err>{errors.phone}</Err>
          </div>
          <div>
            <Label htmlFor="su-bar">Employee / Bar ID</Label>
            <div className="relative">
              <input id="su-bar" value={f.barId} onChange={set('barId')} placeholder="MAH/1234/2018" className={cx(inputCls(errors.barId), 'font-mono text-[13px] uppercase')} />
              <IdCard size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none" />
            </div>
            <Err>{errors.barId}</Err>
          </div>

          <div className="col-span-2">
            <Label htmlFor="su-dept">Department / Practice Group</Label>
            <div className="relative">
              <select id="su-dept" value={f.dept} onChange={set('dept')} className={cx(inputCls(errors.dept), 'appearance-none cursor-pointer')}>
                <option value="">Select practice group…</option>
                {DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}
              </select>
              <Building2 size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none" />
            </div>
            <Err>{errors.dept}</Err>
          </div>

          <fieldset className="col-span-2">
            <legend className="text-[10px] font-mono tracking-[0.12em] uppercase text-[#4A4039] dark:text-[#9E9289] mb-1.5">Requested Role / Clearance</legend>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_LIST.map((r) => {
                const on = f.role === r;
                return (
                  <button
                    type="button" key={r} id={`su-role-${ROLE_INFO[r].code.toLowerCase()}`} aria-pressed={on}
                    onClick={() => { setF((x) => ({ ...x, role: r })); setErrors((x) => ({ ...x, role: undefined })); }}
                    className={cx('text-left p-3 border transition-all duration-150',
                      on ? 'border-[#C59B52] bg-[#FBF5E8] shadow-glow dark:bg-[#1F1610] dark:border-[#9E7B3B]'
                        : 'border-[#E0D8C8] bg-white hover:border-[#C59B52] dark:bg-[#140D0B] dark:border-[#2C201C] dark:hover:border-[#5C4524]')}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-[#181210] dark:text-[#F4EFE6]">{r}</span>
                      <span className={cx('font-mono text-[9px] tracking-[0.14em] px-1.5 border', on ? 'border-[#C59B52] text-[#7A5A22] dark:text-[#C89D4F]' : 'border-[#DFD5C3] text-[#8C8177] dark:border-[#3A2B25] dark:text-[#6E635B]')}>{ROLE_INFO[r].code}</span>
                    </div>
                    <div className="text-[11px] text-[#6E655F] dark:text-[#8A7E74] mt-1 leading-snug">{ROLE_INFO[r].desc}</div>
                  </button>
                );
              })}
            </div>
            <Err>{errors.role}</Err>
          </fieldset>

          <div className="col-span-2">
            <Label htmlFor="su-pass" right={<button type="button" onClick={() => setShow((s) => !s)} className="text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6]" aria-label={show ? 'Hide passphrase' : 'Show passphrase'}>{show ? <Eye size={14} /> : <EyeOff size={14} />}</button>}>Hardware Passphrase</Label>
            <div className="relative">
              <input id="su-pass" type={show ? 'text' : 'password'} autoComplete="new-password" value={f.password} onChange={set('password')} placeholder="Minimum 12 characters" className={cx(inputCls(errors.password), 'font-mono text-[13px] tracking-wider')} />
              <KeyRound size={15} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none" />
            </div>
            <div className="grid grid-cols-4 gap-1 mt-2">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cx('h-1 transition-colors duration-200', i < pwScore ? (pwScore === 4 ? 'bg-[#18795B] dark:bg-[#4CC39A]' : pwScore >= 2 ? 'bg-[#C59B52]' : 'bg-[#C2563D]') : 'bg-[#E9E2D4] dark:bg-[#2B1F1B]')} />
              ))}
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
              {PW_RULES.map((r) => {
                const ok = r.test(f.password);
                return <span key={r.k} className={cx('font-mono text-[9px] tracking-[0.1em] uppercase flex items-center gap-1', ok ? 'text-[#18795B] dark:text-[#4CC39A]' : 'text-[#9A9086] dark:text-[#5E534C]')}>{ok ? <Check size={10} /> : '·'} {r.label}</span>;
              })}
            </div>
            <Err>{errors.password}</Err>
          </div>
          <div className="col-span-2">
            <Label htmlFor="su-confirm">Confirm Passphrase</Label>
            <input id="su-confirm" type={show ? 'text' : 'password'} autoComplete="new-password" value={f.confirm} onChange={set('confirm')} className={cx(inputCls(errors.confirm), 'font-mono text-[13px] tracking-wider')} />
            <Err>{errors.confirm}</Err>
          </div>
        </div>

        <button id="su-continue" type="submit" className="w-full h-13 mt-7 font-mono text-[12px] font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors duration-150 bg-[#18110F] text-white hover:bg-[#2A1F1C] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:hover:bg-[#E5DEC9]">
          Bind Authenticator <ArrowRight size={15} />
        </button>
        <Footer right="Identity Verification" icon={IdCard} />
      </div>
    </form>
  );
}

/* ------------------------------ Step 2 ------------------------------ */

function EnrollStep({ details, onBack, onDone }) {
  const { signup, toast, devMode } = useAuth();
  const email = details.handle.trim().toLowerCase() + DOMAIN;
  const [secret, setSecret] = useState('JBSWY3DPEHPK3PXP');
  const [code, setCode] = useState(devMode ? '592810' : '');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const uri = useMemo(() => otpauthUri(secret, email), [secret, email]);
  const grouped = secret.match(/.{1,4}/g)?.join(' ') || secret;

  const copy = async () => {
    try { await navigator.clipboard.writeText(secret); } catch { /* clipboard blocked — still show feedback */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== 6) { setError('Enter all six digits from your authenticator.'); return; }
    setBusy(true); setError('');
    await wait(600);
    if (!verifyTotp(secret, code, { allowDemo: devMode })) { setBusy(false); setError('Token mismatch — check device time sync and retry.'); setCode(''); return; }
    const res = await signup({ name: details.name.trim(), email, phone: details.phone.trim(), barId: details.barId.trim().toUpperCase(), dept: details.dept, role: details.role, password: details.password, totpSecret: secret });
    setBusy(false);
    if (!res.ok) { setError(res.error === 'EXISTS' ? 'This identity was enrolled moments ago.' : 'Enrolment failed.'); return; }
    toast({ title: 'Enrolment sealed', body: `${details.name} · Google Authenticator MFA bound` });
    onDone({ ...res, email });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Progress step={2} />
      <div className="p-10">
        <StepHeader badge="MFA Binding" label="TOTP Enrollment" />
        <h1 className="text-[23px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-4 flex items-center gap-2.5 leading-tight">
          <span className="hidden dark:inline-block w-2 h-2 bg-[#C89D4F]" />Cryptographic Onboarding
        </h1>
        <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1.5 leading-relaxed">Scan with Google Authenticator (or any RFC 6238 app), then confirm the 6-digit token to bind this device.</p>

        <div className="mt-5 grid grid-cols-[auto_1fr] gap-5 items-start">
          <div className="relative p-3 bg-white border border-[#E2D9C8] dark:border-[#3A2B25]">
            <CornerBrackets />
            <QRCodeSVG id="su-qr" value={uri} size={148} level="M" bgColor="#FFFFFF" fgColor="#18110F" marginSize={0} />
          </div>
          <div className="min-w-0 space-y-2.5">
            {[['Issuer', ISSUER], ['Account', email], ['Algorithm', 'SHA1 · 6 Digits · 30s']].map(([k, v]) => (
              <div key={k}>
                <div className="micro !text-[9px]">{k}</div>
                <div className="font-mono text-[12px] text-[#181210] dark:text-[#F4EFE6] truncate" title={v}>{v}</div>
              </div>
            ))}
            <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] uppercase text-[#6E5A3B] dark:text-[#9E7B3B]"><Smartphone size={11} />Open app → + → Scan QR</div>
          </div>
        </div>

        <div className="mt-5">
          <Label htmlFor="su-secret" right={
            <button type="button" id="su-regen" onClick={() => { setSecret(newSecret()); setCode(''); }} className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#B5893D] dark:text-[#C89D4F] hover:underline flex items-center gap-1"><RefreshCw size={10} />Regenerate</button>
          }>Base32 Secret Key · Manual Entry</Label>
          <div className="flex h-11 border border-[#DED6C6] dark:border-[#291E1A] bg-[#F6F3EC] dark:bg-[#120B0A]">
            <code id="su-secret" className="flex-1 min-w-0 px-3.5 flex items-center font-mono text-[13px] font-semibold tracking-[0.12em] text-[#181210] dark:text-[#F4EFE6] truncate select-all">{grouped}</code>
            <button type="button" id="su-copy" onClick={copy} className={cx('px-3.5 border-l font-mono text-[10px] tracking-[0.12em] uppercase flex items-center gap-1.5 transition-colors duration-150', copied ? 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]' : 'border-[#DED6C6] bg-white text-[#7A5A22] hover:bg-[#FBF5E8] dark:border-[#291E1A] dark:bg-[#18100E] dark:text-[#C89D4F]')}>
              {copied ? <><Check size={12} />Copied</> : <><Copy size={12} />Copy</>}
            </button>
          </div>
        </div>

        <div className="flex justify-between items-center mt-6 mb-2.5">
          <span className="text-[10px] font-mono tracking-[0.14em] uppercase text-[#6E655F] dark:text-[#8A7E74]">Verify 6-Digit TOTP Token</span>
          <span className="flex items-center gap-1 text-[10px] font-mono tracking-[0.1em] border px-2 py-0.5 bg-[#F7F4EC] border-[#E4DEC9] text-[#6E5A3B] dark:bg-transparent dark:border-transparent dark:text-[#57B894] dark:px-0">
            <ShieldCheck size={11} className="text-[#B5893D] dark:text-[#57B894]" /> HMAC-SHA1 (30S)
          </span>
        </div>
        <OtpInput value={code} onChange={(v) => { setCode(v); setError(''); }} error={!!error} idPrefix="enroll" />
        {error
          ? <div role="alert" className="mt-3 font-mono text-[11px] tracking-[0.06em] text-[#9A3A22] dark:text-[#E58A6F] flex items-center gap-2"><TriangleAlert size={13} />{error}</div>
          : devMode && <div className="mt-3 micro !text-[9px]">Demo bypass: <span className="text-[#B5893D] dark:text-[#C89D4F]">000000</span></div>}

        <button id="su-verify" type="submit" disabled={busy} className="w-full h-13 mt-5 font-mono text-[12px] font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors duration-150 bg-[#18110F] text-white hover:bg-[#2A1F1C] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:hover:bg-[#E5DEC9] disabled:opacity-70">
          {busy ? <>Sealing Enrolment<span className="animate-blink">_</span></> : <>Verify &amp; Seal Enrolment <ArrowRight size={15} /></>}
        </button>
        <button id="su-back" type="button" onClick={onBack} className="w-full h-11 mt-3 font-mono text-[11px] tracking-[0.16em] uppercase border flex items-center justify-center gap-2 transition-colors duration-150 bg-white border-[#E0D8C8] text-[#181210] hover:border-[#C59B52] dark:bg-[#160F0D] dark:border-[#2C201C] dark:text-[#9E9289] dark:hover:text-[#F4EFE6]">
          <ArrowLeft size={13} /> Back to Registration Details
        </button>
        <Footer right="Zero-Trust Enclave" icon={ShieldCheck} />
      </div>
    </form>
  );
}

function DoneStep({ result, details }) {
  const nav = useNavigate();
  const { impersonate, devMode } = useAuth();
  return (
    <div>
      <div className="h-[3px] -mx-px -mt-px bg-[#18795B] dark:bg-[#4CC39A]" />
      <div className="p-10">
        <span className="inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-mono tracking-[0.15em] uppercase border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]">
          <BadgeCheck size={12} /> Enrolment Sealed &amp; Active
        </span>
        <h1 className="text-[24px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-4">Signatory Onboarded</h1>
        <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1.5 leading-relaxed">Your Google Authenticator TOTP token is cryptographically bound and your signatory profile has been added to the live enclave directory (`USER_ONBOARDED` recorded in Audit Logger).</p>
        <dl className="mt-5 subpanel divide-y divide-[#E4DEC9] dark:divide-[#2C201C]">
          {[['Signatory', details.name], ['Identity', result.email], ['Clearance Assigned', details.role], ['Employee / Bar ID', details.barId.toUpperCase()], ['Practice Group', details.dept], ['Base32 Secret Bound', 'JBSWY3DPEHPK3PXP']].map(([k, v]) => (
            <div key={k} className="flex items-center justify-between gap-4 px-4 py-2.5">
              <dt className="micro !text-[9px]">{k}</dt>
              <dd className="font-mono text-[12px] text-right text-[#181210] dark:text-[#F4EFE6] truncate">{v}</dd>
            </div>
          ))}
        </dl>
        <div className={cx('grid grid-cols-1 gap-3 mt-6', devMode && 'sm:grid-cols-2')}>
          {devMode && (
            <button
              id="su-enter-terminal"
              type="button"
              onClick={() => { impersonate(result.userId); nav('/home'); }}
              className="w-full h-12 font-mono text-[11px] font-semibold tracking-[0.16em] uppercase flex items-center justify-center gap-2 bg-[#18110F] text-white hover:bg-[#2A1F1C] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:hover:bg-[#E5DEC9]"
            >
              Enter Terminal <ArrowRight size={14} />
            </button>
          )}
          <button
            id="su-return"
            type="button"
            onClick={() => nav('/login')}
            className="w-full h-12 font-mono text-[11px] font-semibold tracking-[0.16em] uppercase border flex items-center justify-center gap-2 bg-white border-[#E0D8C8] text-[#181210] hover:border-[#C59B52] dark:bg-[#160F0D] dark:border-[#2C201C] dark:text-[#9E9289] dark:hover:text-[#F4EFE6]"
          >
            Return to Login
          </button>
        </div>
        <Footer right="USER_ONBOARDED · Logged" icon={ShieldCheck} />
      </div>
    </div>
  );
}

const EMPTY = { name: '', handle: '', phone: '', barId: '', dept: '', role: '', password: '', confirm: '' };

export default function Signup() {
  const [step, setStep] = useState(1);
  const [details, setDetails] = useState(EMPTY);
  const [result, setResult] = useState(null);

  return (
    <AuthShell>
      <div className="w-full max-w-[540px] my-auto">
        <div className="relative w-full rounded-none border bg-white border-[#E2D9C8] shadow-xl dark:bg-[#18100E] dark:border-[#2E211D] dark:shadow-2xl dark:shadow-black/60">
          {step >= 2 && <CornerBrackets className="opacity-50 dark:opacity-100" />}
          <div key={step} className="animate-rise">
            {step === 1 && <DetailsStep initial={details} onNext={(d) => { setDetails(d); setStep(2); }} />}
            {step === 2 && <EnrollStep details={details} onBack={() => setStep(1)} onDone={(r) => { setResult(r); setStep(3); }} />}
            {step === 3 && <DoneStep result={result} details={details} />}
          </div>
        </div>
        {step < 3 && (
          <p className="mt-6 text-center micro">
            Already enrolled? <Link id="goto-login" to="/login" className="text-[#B5893D] dark:text-[#C89D4F] hover:underline">← Return to Gateway</Link>
          </p>
        )}
      </div>
    </AuthShell>
  );
}
