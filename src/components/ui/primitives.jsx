import { useEffect } from 'react';
import { X } from 'lucide-react';

export const cx = (...a) => a.filter(Boolean).join(' ');

/** L-shaped gold reticle brackets on the outer corners of a card. */
export function CornerBrackets({ className = '' }) {
  const base = 'pointer-events-none absolute w-3.5 h-3.5 border-[#C59B52] dark:border-[#9E7B3B]';
  return (
    <span aria-hidden className={className}>
      <span className={cx(base, '-top-2 -left-2 border-t-2 border-l-2')} />
      <span className={cx(base, '-top-2 -right-2 border-t-2 border-r-2')} />
      <span className={cx(base, '-bottom-2 -left-2 border-b-2 border-l-2')} />
      <span className={cx(base, '-bottom-2 -right-2 border-b-2 border-r-2')} />
    </span>
  );
}

const STATUS = {
  ACTIVE: 'border-[#C9DCEA] bg-[#F1F6FA] text-[#2D5872] dark:border-[#24384A] dark:bg-[#111A22] dark:text-[#7FB2D4]',
  PENDING_APPROVAL: 'border-[#E8D3A4] bg-[#FBF5E6] text-[#8A6418] dark:border-[#5C4524] dark:bg-[#1F1610] dark:text-[#D9AE5E]',
  PENDING: 'border-[#E8D3A4] bg-[#FBF5E6] text-[#8A6418] dark:border-[#5C4524] dark:bg-[#1F1610] dark:text-[#D9AE5E]',
  FINALIZED: 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
  SUCCESS: 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
  APPROVED: 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
  REACTIVATED: 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
  REJECTED: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
  FAILED: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
  DENIED: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
  DEACTIVATED: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
  ALERTED: 'border-[#E9C38C] bg-[#FDF3E3] text-[#9A5B0E] dark:border-[#6A4416] dark:bg-[#26180A] dark:text-[#F0A548]',
  DELETED: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
};

export function StatusChip({ status, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase whitespace-nowrap', STATUS[status] || STATUS.ACTIVE, className)}>
      <span className="w-1.5 h-1.5 rounded-full bg-current opacity-80" />
      {String(status).replace(/_/g, ' ')}
    </span>
  );
}

export function GoldPill({ children, className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 border px-2.5 py-1 font-mono text-[10px] tracking-[0.15em] uppercase bg-[#F7F4EC] border-[#DFD5C3] text-[#4A3F35] dark:bg-[#1E1412] dark:border-[#4A3728] dark:text-[#C89D4F]', className)}>
      {children}
    </span>
  );
}

export function PageHeader({ code, title, subtitle, right }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 pb-5 mb-6 border-b border-[#E6DFD1] dark:border-[#261B18] animate-rise">
      <div>
        {code && <div className="micro mb-2 flex items-center gap-2"><span className="w-2 h-2 bg-[#B5893D] dark:bg-[#C89D4F]" />{code}</div>}
        <h1 className="text-[26px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">{title}</h1>
        {subtitle && <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-1 max-w-2xl">{subtitle}</p>}
      </div>
      {right && <div className="flex items-center gap-2">{right}</div>}
    </header>
  );
}

export function Toggle({ checked, onChange, disabled, id, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={cx(
        'relative w-11 h-6 border transition-colors duration-150 shrink-0 disabled:opacity-50 disabled:cursor-not-allowed',
        checked ? 'bg-[#18795B] border-[#18795B] dark:bg-[#1E6B52] dark:border-[#2A8A6A]' : 'bg-[#EDE7DA] border-[#D8CEBE] dark:bg-[#1E1513] dark:border-[#3A2B25]',
      )}
    >
      <span className={cx('absolute top-[3px] w-4 h-4 transition-all duration-150 ease-terminal', checked ? 'left-[22px] bg-white' : 'left-[3px] bg-[#A89D90] dark:bg-[#5E534C]')} />
    </button>
  );
}

export function Modal({ open, onClose, title, code, children, footer, width = 'max-w-lg' }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#181210]/40 dark:bg-black/60 backdrop-blur-[4px]" onClick={onClose} />
      <div className={cx('relative w-full panel animate-rise', width)}>
        <div className="h-[3px] bg-[#B5893D] dark:bg-[#C89D4F]" />
        <div className="flex items-start justify-between px-6 pt-5 pb-4 border-b border-[#EFEAE1] dark:border-[#261B18]">
          <div>
            {code && <div className="micro mb-1">{code}</div>}
            <h2 className="text-[18px] font-bold tracking-tight">{title}</h2>
          </div>
          <button onClick={onClose} className="p-1 text-[#8C7A6B] hover:text-[#181210] dark:hover:text-[#F4EFE6]" aria-label="Close"><X size={18} /></button>
        </div>
        <div className="px-6 py-5">{children}</div>
        {footer && <div className="px-6 pb-5 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export function Empty({ icon: Icon, title, body }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-16 px-6 border border-dashed border-[#DED6C6] dark:border-[#2E211D]">
      {Icon && <Icon size={28} className="text-[#C59B52] dark:text-[#9E7B3B] mb-3" strokeWidth={1.5} />}
      <div className="lbl">{title}</div>
      {body && <p className="text-[13px] text-[#6E655F] dark:text-[#9E9289] mt-2 max-w-sm">{body}</p>}
    </div>
  );
}

export function Avatar({ name, size = 28 }) {
  const ini = name.split(' ').map((p) => p[0]).slice(0, 2).join('');
  return (
    <span style={{ width: size, height: size }} className="inline-flex items-center justify-center shrink-0 font-mono text-[10px] font-bold tracking-wider border bg-[#F7F4EB] border-[#D8CEBE] text-[#7A5A22] dark:bg-[#1F1610] dark:border-[#4A3728] dark:text-[#C89D4F]">
      {ini}
    </span>
  );
}

/** Right-side full-height sheet. */
export function Drawer({ open, onClose, title, code, children, width = 'max-w-[1040px]', right }) {
  useEffect(() => {
    if (!open) return;
    const h = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="absolute inset-0 bg-[#181210]/40 dark:bg-black/60 backdrop-blur-[4px]" onClick={onClose} />
      <aside className={cx('relative h-full w-full flex flex-col animate-slideIn bg-[#FBF9F4] border-l border-[#E2D9C8] shadow-2xl dark:bg-[#140D0B] dark:border-[#2E211D]', width)}>
        <div className="h-[3px] bg-[#B5893D] dark:bg-[#C89D4F] shrink-0" />
        <div className="flex items-start justify-between gap-4 px-7 pt-5 pb-4 border-b border-[#E6DFD1] dark:border-[#261B18] bg-white dark:bg-[#18100E] shrink-0">
          <div>
            {code && <div className="micro mb-1 flex items-center gap-2"><span className="w-2 h-2 bg-[#B5893D] dark:bg-[#C89D4F]" />{code}</div>}
            <h2 className="text-[20px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">{title}</h2>
          </div>
          <div className="flex items-center gap-2">
            {right}
            <button onClick={onClose} className="h-8 w-8 flex items-center justify-center border bg-white border-[#E0D8C8] text-[#6E655C] hover:border-[#C59B52] dark:bg-[#18100E] dark:border-[#2E211D] dark:text-[#8A7E74]" aria-label="Close drawer"><X size={15} /></button>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-7 py-6">{children}</div>
      </aside>
    </div>
  );
}

/** Label + control + hint/error line. Pass the input as children. */
export function FormField({ id, label, req, hint, error, right, className = '', children }) {
  return (
    <div className={className}>
      <div className="flex items-center justify-between mb-1.5 gap-2">
        <label htmlFor={id} className="lbl !text-[10px]">{label}{req && <span className="text-[#B5893D] dark:text-[#C89D4F] ml-1">*</span>}</label>
        {right}
      </div>
      {children}
      {(error || hint) && (
        <div className={cx('mt-1 font-mono text-[10px] tracking-[0.04em]', error ? 'text-[#9A3A22] dark:text-[#E58A6F]' : 'text-[#8C8177] dark:text-[#6E635B]')}>
          {error ? `! ${error}` : hint}
        </div>
      )}
    </div>
  );
}

/** Form section card with a completion tick. */
export function SectionCard({ code, title, subtitle, complete, children, id, right }) {
  return (
    <section id={id} className="panel animate-rise scroll-mt-24">
      <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-[#EFEAE1] dark:border-[#261B18]">
        <div className="flex items-start gap-3">
          {code && (
            <span className="font-mono text-[10px] tracking-[0.12em] uppercase font-bold px-2 py-0.5 border border-[#DFD5C3] text-[#7A5A22] bg-[#F7F4EC] dark:border-[#4A3728] dark:text-[#C89D4F] dark:bg-[#1E1412]">
              {code}
            </span>
          )}
          <div>
            <h3 className="text-[15px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6]">{title}</h3>
            {subtitle && <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">{subtitle}</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {right}
          <span className={cx('font-mono text-[9px] tracking-[0.14em] uppercase px-2 py-0.5 border flex items-center gap-1',
            complete ? 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]' : 'border-[#E4DEC9] text-[#8C8177] dark:border-[#2C201C] dark:text-[#6E635B]')}>
            {complete ? '✓ Complete' : 'Incomplete'}
          </span>
        </div>
      </div>
      <div className="p-6">{children}</div>
    </section>
  );
}

const ROLE_TONE = {
  'Managing Partner': 'border-[#C59B52] bg-[#FBF5E8] text-[#7A5A22] dark:border-[#5C4524] dark:bg-[#1F1610] dark:text-[#C89D4F]',
  'Technical Admin': 'border-[#C9DCEA] bg-[#F1F6FA] text-[#2D5872] dark:border-[#24384A] dark:bg-[#111A22] dark:text-[#7FB2D4]',
  'Senior Associate': 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
  Associate: 'border-[#DED6C6] bg-[#F6F3EC] text-[#5A5048] dark:border-[#3A2B25] dark:bg-[#1A1210] dark:text-[#9E9289]',
};

export function RoleBadge({ role, short = false, className = '' }) {
  const code = { 'Managing Partner': 'MP', 'Technical Admin': 'ADM', 'Senior Associate': 'SNR', Associate: 'ASC' }[role];
  return (
    <span className={cx('inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[10px] tracking-[0.12em] uppercase whitespace-nowrap', ROLE_TONE[role], className)}>
      <span className="font-bold">{code}</span>{!short && <span className="opacity-80">· {role}</span>}
    </span>
  );
}

export function LockedBadge({ children = 'Restricted', className = '' }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[9px] tracking-[0.14em] uppercase whitespace-nowrap border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]', className)}>
      <svg width="9" height="9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden><rect x="4" y="11" width="16" height="10" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></svg>
      {children}
    </span>
  );
}
