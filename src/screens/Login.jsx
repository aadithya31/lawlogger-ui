import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  ArrowLeft, ArrowLeftRight, ArrowRight, Check, CircleCheck, Copy, Eye, EyeOff,
  IdCard, KeyRound, Lock, OctagonAlert, RefreshCw, Shield, ShieldCheck, Smartphone, TriangleAlert,
} from 'lucide-react';
import { AuthShell } from '../components/shell/Shell';
import { CornerBrackets, cx } from '../components/ui/primitives';
import OtpInput from '../components/ui/OtpInput';
import { useAuth } from '../context/AuthAndRBACContext';
import { DEMO_PREFIX, ISSUER, newSecret, otpauthUri } from '../lib/totp';
import { fmtTs } from '../data/fields';

const DEMO_EMAIL = 'alexandra.vane@chancery-restructuring.aura';
const DEMO_PW = 'Enclave-Secured-2025';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/** Red/amber terminal alert used for deactivated accounts and other gateway refusals. */
function TerminalAlert({ kind, email }) {
  const map = {
    DEACTIVATED: { tone: 'red', icon: OctagonAlert, code: 'ERR_403 · IDENTITY_LOCKED', title: 'ACCOUNT DEACTIVATED BY MANAGING PARTNER', body: 'This signatory credential has been deactivated by a Managing Partner or Technical Administrator. All sessions are terminated. Contact chambers administration to restore access.' },
    PENDING: { tone: 'amber', icon: TriangleAlert, code: 'ERR_423 · ACTIVATION_PENDING', title: 'Enrolment Awaiting Activation', body: 'Your MFA enrolment is complete but a Managing Partner or Technical Admin has not yet approved this account.' },
    BAD_PASSWORD: { tone: 'amber', icon: TriangleAlert, code: 'ERR_401 · PASSPHRASE_MISMATCH', title: 'Credential Rejected', body: 'The passphrase does not match our enclave record. This attempt has been logged.' },
    NOT_FOUND: { tone: 'amber', icon: TriangleAlert, code: 'ERR_404 · IDENTITY_UNKNOWN', title: 'Identity Not Resolved', body: 'No signatory with this corporate email exists. Check the address or enroll a new account.' },
    NETWORK_ERROR: { tone: 'red', icon: OctagonAlert, code: 'ERR_503 · BACKEND_UNREACHABLE', title: 'Backend Gateway Unreachable', body: 'Direct backend mode (devMode=False) is active, and the FastAPI server could not be reached. Verify that the backend service is running.' },
  }[kind];
  if (!map) return null;
  const red = map.tone === 'red';
  return (
    <div role="alert" id="gateway-alert" className={cx(
      'mt-6 border-l-[3px] border p-3.5 animate-rise',
      red ? 'bg-[#FCF1EC] border-[#E2B4A6] border-l-[#B4472F] dark:bg-[#1F0E0B] dark:border-[#5A2A1F] dark:border-l-[#D25A3E]'
        : 'bg-[#FDF6E7] border-[#ECD5A6] border-l-[#C2852B] dark:bg-[#1F1609] dark:border-[#5C4320] dark:border-l-[#E0A040]',
    )}>
      <div className="flex items-start gap-3">
        <map.icon size={18} className={red ? 'text-[#B4472F] dark:text-[#E5725A] mt-0.5' : 'text-[#B0761E] dark:text-[#E0A040] mt-0.5'} />
        <div className="min-w-0 flex-1">
          <div className={cx('font-mono text-[10px] tracking-[0.14em] uppercase', red ? 'text-[#9A3A22] dark:text-[#E58A6F]' : 'text-[#8A5A12] dark:text-[#E0A040]')}>{map.code}</div>
          <div className="text-[14px] font-bold mt-0.5 text-[#181210] dark:text-[#F4EFE6]">{map.title}</div>
          <p className="text-[12px] mt-1 text-[#5A5048] dark:text-[#9E9289] leading-relaxed">{map.body}</p>
          {email && <div className="font-mono text-[10px] mt-2 text-[#7A7067] dark:text-[#8A7E74] truncate">&gt; {email} · {fmtTs(new Date())}</div>}
        </div>
      </div>
    </div>
  );
}

function CardFooter({ rightIcon: R, right, bordered }) {
  return (
    <div className={cx('mt-6 flex items-center justify-between font-mono uppercase', bordered ? 'pt-4 border-t border-[#EFEAE1] dark:border-[#261B18] text-[10px] tracking-[0.14em]' : 'pt-3 border-t border-[#EFEAE1] dark:border-[#261B18] text-[11px] tracking-[0.12em]', 'text-[#5A5048] dark:text-[#8E8279]')}>
      <span className="flex items-center gap-1.5"><Lock size={bordered ? 12 : 13} className="text-[#1F7A5A] dark:text-[#4CC39A]" />E2E Encrypted Handshake</span>
      <span className="flex items-center gap-1.5"><R size={bordered ? 12 : 14} className="text-[#B5893D] dark:text-[#C89D4F]" />{right}</span>
    </div>
  );
}

function CredentialsStep({ onNext }) {
  const { login, flash, setFlash, toast, devMode } = useAuth();
  const [email, setEmail] = useState(flash?.email || (devMode ? DEMO_EMAIL : ''));
  const [password, setPassword] = useState(devMode ? DEMO_PW : '');
  const [show, setShow] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(flash?.type || null);
  const [errEmail, setErrEmail] = useState(flash?.email || '');

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setFlash(null);
    await wait(350);
    const res = await login(email, password);
    setBusy(false);
    if (!res.ok) { setError(res.error); setErrEmail(email); return; }
    onNext(res);
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="flex h-[3px] -mx-px -mt-px">
        <span className="w-1/2 bg-[#B5893D] dark:bg-[#C89D4F]" />
        <span className="w-1/2 bg-[#E9E2D4] dark:bg-[#2B1F1B]" />
      </div>
      <div className="p-10">
        <div className="flex items-start justify-between">
          <span className="border px-2.5 py-1 text-[10px] font-mono tracking-[0.15em] uppercase flex items-center gap-1.5 bg-[#F7F4EC] border-[#DFD5C3] text-[#4A3F35] dark:bg-[#1E1412] dark:border-[#4A3728] dark:text-[#C89D4F]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1F7A5A] dark:hidden" />
            <Shield size={11} className="text-[#B5893D] dark:text-[#C89D4F]" />
            Auth Gateway
          </span>
          <span className="font-mono text-[11px] tracking-[0.15em] uppercase text-[#9A9086] dark:text-[#6E635B]">Gateway</span>
        </div>

        <h1 className="text-[26px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-4 leading-tight">Institutional Access</h1>
        <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1 pb-6 border-b border-[#EFEAE1] dark:border-[#261B18]">Authenticate identity to access Case Logger Terminal</p>

        {error && <TerminalAlert kind={error} email={errEmail} />}

        <div className="flex justify-between items-center mt-6 mb-2">
          <label htmlFor="login-email" className="text-[11px] font-mono tracking-[0.12em] uppercase text-[#4A4039] dark:text-[#9E9289]">User ID / Corporate Email</label>
          <span className="border border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:bg-transparent dark:border-transparent dark:text-[#4CC39A] px-2.5 py-0.5 dark:px-0 text-[10px] font-mono tracking-[0.12em] uppercase flex items-center gap-1">
            <CircleCheck size={11} /> Role Resolved by Backend
          </span>
        </div>
        <div className="relative">
          <input
            id="login-email"
            type="email"
            autoComplete="username"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-13 px-4 pr-12 w-full font-sans text-[15px] bg-white border-[1.5px] border-[#C59B52] text-[#181210] outline-none focus:ring-0 focus:shadow-glow dark:bg-[#140D0B] dark:border-[#9E7B3B] dark:text-[#F4EFE6] transition-shadow duration-150"
          />
          <IdCard size={17} className="absolute right-4 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none" />
        </div>

        <div className="flex justify-between items-center mt-5 mb-2">
          <label htmlFor="login-password" className="text-[11px] font-mono tracking-[0.12em] uppercase text-[#4A4039] dark:text-[#9E9289]">Password / Hardware Passphrase</label>
          <button type="button" id="forgot-password" onClick={() => toast({ title: 'Passphrase reset', body: 'Contact your Technical Administrator to rotate your hardware passphrase.' })} className="text-[11px] font-mono tracking-[0.12em] uppercase text-[#B5893D] dark:text-[#C89D4F] hover:underline">Forgot Password?</button>
        </div>
        <div className="relative">
          <input
            id="login-password"
            type={show ? 'text' : 'password'}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-13 px-4 pr-12 w-full font-mono text-[15px] tracking-wider bg-[#F6F3EC] border border-[#DED6C6] text-[#181210] outline-none focus:ring-0 focus:border-[#C59B52] dark:bg-[#120B0A] dark:border-[#291E1A] dark:text-[#F4EFE6] dark:focus:border-[#9E7B3B] transition-colors duration-150"
          />
          <button type="button" id="toggle-password" onClick={() => setShow((s) => !s)} aria-label={show ? 'Hide passphrase' : 'Show passphrase'} className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6]">
            {show ? <Eye size={17} /> : <EyeOff size={17} />}
          </button>
        </div>

        <button id="continue-auth" type="submit" disabled={busy} className="w-full h-13 mt-7 font-mono text-[12px] font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors duration-150 bg-[#18110F] text-white hover:bg-[#2A1F1C] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:hover:bg-[#E5DEC9] disabled:opacity-70">
          {busy ? <>Resolving Identity<span className="animate-blink">_</span></> : <>Continue to Authenticate <ArrowRight size={15} /></>}
        </button>

        <CardFooter rightIcon={KeyRound} right="Hardware Token Direct" />
      </div>
    </form>
  );
}

/**
 * First-Time Login ("At First Go") Google Authenticator MFA Setup Step.
 * Displayed when `mfaSetupRequired` is true so the signatory binds Google Authenticator
 * via QR code / Base32 secret before entering their first 6-digit TOTP code.
 */
function MfaSetupStep({ authState, onBack, onSwitch }) {
  const { verifyMfa, devMode, toast } = useAuth();
  const nav = useNavigate();
  const user = authState.user;
  const [secret, setSecret] = useState(
    authState.totpSecret || user?.totpSecret || 'JBSWY3DPEHPK3PXP',
  );
  const [code, setCode] = useState(devMode ? `${DEMO_PREFIX}0` : '');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const uri = useMemo(
    () => otpauthUri(secret, user?.email || 'signatory@chancery-restructuring.aura'),
    [secret, user?.email],
  );
  const grouped = secret.match(/.{1,4}/g)?.join(' ') || secret;

  const copySecret = async () => {
    try { await navigator.clipboard.writeText(secret); } catch { /* ignore */ }
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== 6) {
      setError('Scan the QR code in Google Authenticator and enter all 6 digits.');
      return;
    }
    setBusy(true);
    setError('');
    await wait(400);
    const r = await verifyMfa(user.id, code, {
      mfaToken: authState.mfaToken,
      totpSecret: secret,
      email: user.email,
      user,
    });
    setBusy(false);
    if (!r.ok) {
      setError(
        r.error === 'DEACTIVATED'
          ? 'Account deactivated during MFA setup.'
          : 'TOTP verification failed — ensure your Google Authenticator clock is synced and retry.',
      );
      setCode('');
      return;
    }
    toast({
      title: 'Google Authenticator MFA Bound',
      body: `TOTP authenticator successfully configured for ${user.name} (${user.role}).`,
    });
    nav('/home');
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="h-[3px] -mx-px -mt-px bg-[#C59B52] dark:bg-[#C89D4F]" />
      <div className="p-10">
        <div className="flex items-start justify-between pb-4 border-b border-[#EFEAE1] dark:border-[#261B18]">
          <span className="inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-mono tracking-[0.15em] uppercase border-[#2A7B5C] text-[#1F6A4D] bg-[#F2FAF6] dark:border-[#5C4524] dark:text-[#C89D4F] dark:bg-[#1F1610]">
            <ShieldCheck size={11} /> First-Time MFA Setup Required
          </span>
          <span className="font-mono text-[10px] tracking-[0.14em] uppercase text-[#9A9086] dark:text-[#6E635B]">
            Google Authenticator
          </span>
        </div>

        <h1 className="text-[22px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-4 flex items-center gap-2.5 leading-tight">
          <span className="hidden dark:inline-block w-2 h-2 bg-[#C89D4F]" />
          Set Up Google Authenticator MFA
        </h1>
        <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1.5 leading-relaxed">
          First-time sign-in detected for <strong>{user.name}</strong> ({user.role}). Scan the QR code below with <strong>Google Authenticator</strong> (or enter the Base32 key manually), then enter the 6-digit code to bind your device.
        </p>

        <div className="mt-4 p-3 border flex items-center justify-between gap-3 bg-[#F7F5F0] border-[#E4DEC9] dark:bg-[#140D0B] dark:border-[#2C201C]">
          <div className="flex items-center gap-3 min-w-0">
            <IdCard size={16} className="text-[#7A7067] dark:text-[#8A7E74] shrink-0" />
            <div className="min-w-0">
              <div className="text-[9px] font-mono tracking-[0.14em] uppercase text-[#7A7067] dark:text-[#8A7E74]">
                Enrolling Signatory Identity ({user.role})
              </div>
              <div className="font-mono text-[12px] font-semibold text-[#181210] dark:text-[#F4EFE6] truncate">
                {user.email}
              </div>
            </div>
          </div>
          <button
            type="button"
            id="switch-user-setup"
            onClick={onSwitch}
            className="shrink-0 border px-2.5 py-1 text-[10px] font-mono tracking-[0.12em] uppercase flex items-center gap-1.5 bg-white border-[#E0D8C8] text-[#7A5A22] hover:border-[#C59B52] dark:bg-transparent dark:border-transparent dark:text-[#C89D4F] dark:hover:underline"
          >
            Switch User <ArrowLeftRight size={11} />
          </button>
        </div>

        {/* Google Authenticator QR Code + Metadata */}
        <div className="mt-5 grid grid-cols-[auto_1fr] gap-5 items-start">
          <div className="relative p-3 bg-white border border-[#E2D9C8] dark:border-[#3A2B25]">
            <CornerBrackets />
            <QRCodeSVG id="login-mfa-qr" value={uri} size={140} level="M" bgColor="#FFFFFF" fgColor="#18110F" marginSize={0} />
          </div>
          <div className="min-w-0 space-y-2.5">
            {[
              ['Issuer', ISSUER],
              ['Account', user.email],
              ['Algorithm', 'SHA1 · 6 Digits · 30s'],
            ].map(([k, v]) => (
              <div key={k}>
                <div className="micro !text-[9px]">{k}</div>
                <div className="font-mono text-[12px] text-[#181210] dark:text-[#F4EFE6] truncate" title={v}>{v}</div>
              </div>
            ))}
            <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.12em] uppercase text-[#18795B] dark:text-[#4CC39A]">
              <Smartphone size={11} /> Google Authenticator → + → Scan QR
            </div>
          </div>
        </div>

        {/* Manual Base32 Secret Key */}
        <div className="mt-4">
          <div className="flex justify-between items-center mb-1.5">
            <span className="text-[10px] font-mono tracking-[0.12em] uppercase text-[#4A4039] dark:text-[#9E9289]">
              Base32 Secret Key · Manual Setup
            </span>
            <button
              type="button"
              id="login-mfa-regen"
              onClick={() => { setSecret(newSecret()); setCode(''); }}
              className="font-mono text-[10px] tracking-[0.12em] uppercase text-[#B5893D] dark:text-[#C89D4F] hover:underline flex items-center gap-1"
            >
              <RefreshCw size={10} /> Regenerate
            </button>
          </div>
          <div className="flex h-10 border border-[#DED6C6] dark:border-[#291E1A] bg-[#F6F3EC] dark:bg-[#120B0A]">
            <code id="login-mfa-secret" className="flex-1 min-w-0 px-3 flex items-center font-mono text-[12px] font-semibold tracking-[0.12em] text-[#181210] dark:text-[#F4EFE6] truncate select-all">
              {grouped}
            </code>
            <button
              type="button"
              id="login-mfa-copy"
              onClick={copySecret}
              className={cx(
                'px-3 border-l font-mono text-[10px] tracking-[0.12em] uppercase flex items-center gap-1.5 transition-colors duration-150',
                copied
                  ? 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]'
                  : 'border-[#DED6C6] bg-white text-[#7A5A22] hover:bg-[#FBF5E8] dark:border-[#291E1A] dark:bg-[#18100E] dark:text-[#C89D4F]',
              )}
            >
              {copied ? <><Check size={12} />Copied</> : <><Copy size={12} />Copy</>}
            </button>
          </div>
        </div>

        {/* 6-Digit Verification Input */}
        <div className="flex justify-between items-center mt-5 mb-2">
          <span className="text-[10px] font-mono tracking-[0.14em] uppercase text-[#6E655F] dark:text-[#8A7E74]">
            Confirm 6-Digit Google Authenticator Code
          </span>
          <span className="flex items-center gap-1 text-[10px] font-mono tracking-[0.1em] border px-2 py-0.5 bg-[#F7F4EC] border-[#E4DEC9] text-[#6E5A3B] dark:bg-transparent dark:border-transparent dark:text-[#57B894] dark:px-0">
            <ShieldCheck size={11} className="text-[#B5893D] dark:text-[#57B894]" /> HMAC-SHA1 (30S)
          </span>
        </div>
        <OtpInput value={code} onChange={(v) => { setCode(v); setError(''); }} error={!!error} autoFocus idPrefix="mfa-setup" />
        {error && (
          <div role="alert" className="mt-3 font-mono text-[11px] tracking-[0.06em] text-[#9A3A22] dark:text-[#E58A6F] flex items-center gap-2">
            <TriangleAlert size={13} />{error}
          </div>
        )}

        <button
          id="verify-mfa-setup"
          type="submit"
          disabled={busy}
          className="w-full h-13 mt-5 font-mono text-[12px] font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors duration-150 bg-[#18110F] text-white hover:bg-[#2A1F1C] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:hover:bg-[#E5DEC9] disabled:opacity-70"
        >
          {busy ? <>Binding Authenticator<span className="animate-blink">_</span></> : <>Bind Google Authenticator &amp; Enter Terminal <ArrowRight size={15} /></>}
        </button>
        <button
          id="back-to-login-from-setup"
          type="button"
          onClick={onBack}
          className="w-full h-11 mt-3 font-mono text-[11px] tracking-[0.16em] uppercase border flex items-center justify-center gap-2 transition-colors duration-150 bg-white border-[#E0D8C8] text-[#181210] hover:border-[#C59B52] dark:bg-[#160F0D] dark:border-[#2C201C] dark:text-[#9E9289] dark:hover:text-[#F4EFE6]"
        >
          <ArrowLeft size={13} /> Back to Login Credentials
        </button>

        <CardFooter rightIcon={ShieldCheck} right="First-Login MFA Binding" bordered />
      </div>
    </form>
  );
}

function MfaStep({ authState, onBack, onSwitch }) {
  const { verifyMfa, devMode } = useAuth();
  const nav = useNavigate();
  const user = authState.user;
  const [code, setCode] = useState(devMode ? DEMO_PREFIX : '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (code.length !== 6) { setError('Enter all six digits of the TOTP token.'); return; }
    setBusy(true);
    setError('');
    await wait(400);
    const r = await verifyMfa(user.id, code, {
      mfaToken: authState.mfaToken,
      email: user.email,
      user,
    });
    setBusy(false);
    if (!r.ok) { setError(r.error === 'DEACTIVATED' ? 'Account deactivated during challenge.' : 'Verification failed — token invalid or expired. Attempt logged.'); setCode(''); return; }
    nav('/home');
  };

  return (
    <form onSubmit={submit} noValidate>
      <div className="h-[3px] -mx-px -mt-px bg-[#C59B52] dark:bg-transparent" />
      <div className="p-10">
        <div className="pb-4 dark:border-b border-[#261B18]">
          <span className="inline-flex items-center gap-1.5 border px-2.5 py-1 text-[10px] font-mono tracking-[0.15em] uppercase border-[#2A7B5C] text-[#1F6A4D] bg-[#F2FAF6] dark:border-[#5C4524] dark:text-[#C89D4F] dark:bg-[#1F1610]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#1F6A4D] dark:hidden" />
            <span className="hidden dark:inline">[</span> Auth Gateway <span className="hidden dark:inline">]</span>
          </span>
        </div>

        <h1 className="text-[22px] dark:text-[23px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-1 dark:mt-5 flex items-center gap-2.5 leading-tight">
          <span className="hidden dark:inline-block w-2 h-2 bg-[#C89D4F]" />
          Authenticator Security Challenge
        </h1>
        <p className="text-[14px] text-[#6E655F] dark:text-[#9E9289] mt-2 pb-4 border-b border-[#EFEAE1] dark:border-transparent leading-relaxed">
          Enter the 6-digit cryptographic verification code generated by your Authenticator Application or registered TOTP app.
        </p>

        <div className="mt-4 p-3.5 border flex items-center justify-between gap-3 bg-[#F7F5F0] border-[#E4DEC9] dark:bg-[#140D0B] dark:border-[#2C201C]">
          <div className="flex items-center gap-3 min-w-0">
            <IdCard size={16} className="text-[#7A7067] dark:text-[#8A7E74] shrink-0" />
            <div className="min-w-0">
              <div className="text-[9px] font-mono tracking-[0.14em] uppercase text-[#7A7067] dark:text-[#8A7E74]">
                <span className="dark:hidden">Signatory Credential Verified</span><span className="hidden dark:inline">Authenticated Identity:</span>
              </div>
              <div className="font-mono text-[12px] font-semibold text-[#181210] dark:text-[#F4EFE6] dark:font-normal truncate">{user.email}</div>
            </div>
          </div>
          <button type="button" id="switch-user" onClick={onSwitch} className="shrink-0 border px-2.5 py-1 text-[10px] font-mono tracking-[0.12em] uppercase flex items-center gap-1.5 bg-white border-[#E0D8C8] text-[#7A5A22] hover:border-[#C59B52] dark:bg-transparent dark:border-transparent dark:text-[#C89D4F] dark:hover:underline">
            Switch User <ArrowLeftRight size={11} />
          </button>
        </div>

        <div className="flex justify-between items-center mt-6 mb-2.5">
          <span className="text-[10px] font-mono tracking-[0.14em] uppercase text-[#6E655F] dark:text-[#8A7E74]">6-Digit TOTP Token Code</span>
          <span className="flex items-center gap-1 text-[10px] font-mono tracking-[0.1em] border px-2 py-0.5 bg-[#F7F4EC] border-[#E4DEC9] text-[#6E5A3B] dark:bg-transparent dark:border-transparent dark:text-[#57B894] dark:px-0">
            <ShieldCheck size={11} className="text-[#B5893D] dark:text-[#57B894]" /> HMAC-SHA1 (60S)
          </span>
        </div>
        <OtpInput value={code} onChange={(v) => { setCode(v); setError(''); }} error={!!error} autoFocus idPrefix="mfa" />
        {error && <div role="alert" className="mt-3 font-mono text-[11px] tracking-[0.06em] text-[#9A3A22] dark:text-[#E58A6F] flex items-center gap-2"><TriangleAlert size={13} />{error}</div>}

        <button id="verify-mfa" type="submit" disabled={busy} className="w-full h-13 mt-5 dark:mt-6 font-mono text-[12px] font-semibold tracking-[0.18em] uppercase flex items-center justify-center gap-2 transition-colors duration-150 bg-[#18110F] text-white hover:bg-[#2A1F1C] dark:bg-[#F4EFE6] dark:text-[#18110F] dark:hover:bg-[#E5DEC9] disabled:opacity-70">
          {busy ? <>Verifying Token<span className="animate-blink">_</span></> : <>Verify &amp; Enter Terminal <ArrowRight size={15} /></>}
        </button>
        <button id="back-to-login" type="button" onClick={onBack} className="w-full h-12 dark:h-9 mt-4 font-mono text-[11px] dark:text-[10px] tracking-[0.16em] uppercase border flex items-center justify-center gap-2 transition-colors duration-150 bg-white border-[#E0D8C8] text-[#181210] hover:border-[#C59B52] dark:bg-[#160F0D] dark:border-[#2C201C] dark:text-[#9E9289] dark:hover:text-[#F4EFE6]">
          <ArrowLeft size={13} /> Back to Login Credentials
        </button>

        <div className="dark:mt-14"><CardFooter rightIcon={ShieldCheck} right="Zero-Trust Enclave Verified" bordered /></div>
      </div>
    </form>
  );
}

export default function Login() {
  const [step, setStep] = useState(1);
  const [authState, setAuthState] = useState(null);

  return (
    <AuthShell>
      <div className="w-full max-w-[540px] my-auto">
        <div className={cx(
          'relative w-full rounded-none border',
          'bg-white border-[#E2D9C8] shadow-xl dark:bg-[#18100E] dark:border-[#2E211D] dark:shadow-2xl dark:shadow-black/60',
        )}>
          {step === 2 && <CornerBrackets className="opacity-50 dark:opacity-100" />}
          <div key={step} className="animate-rise">
            {step === 1 ? (
              <CredentialsStep
                onNext={(res) => {
                  setAuthState(res);
                  setStep(2);
                }}
              />
            ) : authState?.mfaSetupRequired ? (
              <MfaSetupStep
                authState={authState}
                onBack={() => setStep(1)}
                onSwitch={() => {
                  setAuthState(null);
                  setStep(1);
                }}
              />
            ) : (
              <MfaStep
                authState={authState}
                onBack={() => setStep(1)}
                onSwitch={() => {
                  setAuthState(null);
                  setStep(1);
                }}
              />
            )}
          </div>
        </div>
        <p className="mt-6 text-center micro">
          New signatory? <Link id="goto-signup" to="/signup" className="text-[#B5893D] dark:text-[#C89D4F] hover:underline">Enroll with MFA →</Link>
        </p>
      </div>
    </AuthShell>
  );
}
