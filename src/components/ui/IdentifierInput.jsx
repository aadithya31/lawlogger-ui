import { useState } from 'react';
import {
  AlertCircle, Building2, CheckCircle2, FileCheck2, Landmark, Loader2, ShieldAlert, UserCheck, Users,
} from 'lucide-react';
import { identifyEntity, sanitizeIdentifierInput } from '../../lib/identifierDetector';
import { cx } from './primitives';

const BADGE_STYLES = {
  blue: 'border-[#93C5FD] bg-[#EFF6FF] text-[#1D4ED8] dark:border-[#1E3A8A] dark:bg-[#0F172A] dark:text-[#60A5FA]',
  indigo: 'border-[#A5B4FC] bg-[#EEF2FF] text-[#4338CA] dark:border-[#3730A3] dark:bg-[#1E1B4B] dark:text-[#818CF8]',
  emerald: 'border-[#A3D9C6] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:bg-[#11241E] dark:text-[#4CC39A]',
  amber: 'border-[#E9C38C] bg-[#FDF3E3] text-[#9A5B0E] dark:border-[#6A4416] dark:bg-[#26180A] dark:text-[#F0A548]',
  gold: 'border-[#DFD5C3] bg-[#F7F4EC] text-[#7A5A22] dark:border-[#4A3728] dark:bg-[#1E1412] dark:text-[#C89D4F]',
  neutral: 'border-[#DED6C6] bg-[#F7F5F0] text-[#6E655F] dark:border-[#2C201C] dark:bg-[#18100E] dark:text-[#9E9289]',
  red: 'border-[#E2B4A6] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:bg-[#24120E] dark:text-[#E58A6F]',
};

const INPUT_BORDER_TONE = {
  blue: 'border-[#60A5FA] focus:border-[#2563EB] dark:border-[#1E40AF] dark:focus:border-[#60A5FA]',
  indigo: 'border-[#818CF8] focus:border-[#4F46E5] dark:border-[#3730A3] dark:focus:border-[#818CF8]',
  emerald: 'border-[#18795B] focus:border-[#18795B] dark:border-[#2A8A6A] dark:focus:border-[#4CC39A]',
  amber: 'border-[#D99B38] focus:border-[#B8791A] dark:border-[#784D18] dark:focus:border-[#F0A548]',
  gold: 'border-[#C59B52] focus:border-[#B5893D] dark:border-[#9E7B3B] dark:focus:border-[#C89D4F]',
  neutral: '',
  red: 'field-invalid focus:border-[#B4472F] dark:focus:border-[#C2563D]',
};

function BadgeIcon({ result }) {
  if (result.state === 'INVALID') return <AlertCircle size={11} className="shrink-0" />;
  if (result.state === 'TYPING') return <span className="w-1.5 h-1.5 rounded-full bg-current animate-pulse shrink-0" />;
  if (result.type === 'CIN') return <Landmark size={11} className="shrink-0" />;
  if (result.subType === 'COMPANY') return <Building2 size={11} className="shrink-0" />;
  if (result.subType === 'INDIVIDUAL') return <UserCheck size={11} className="shrink-0" />;
  if (result.subType === 'PARTNERSHIP_LLP') return <Users size={11} className="shrink-0" />;
  return <FileCheck2 size={11} className="shrink-0" />;
}

/**
 * Animated pill badge displaying the real-time detected identifier network/category.
 */
export function IdentifierBadge({ result, className = '' }) {
  if (!result || result.state === 'EMPTY') return null;
  const tone = BADGE_STYLES[result.badgeColor] || BADGE_STYLES.neutral;
  const label = result.badgeLabel || result.displayName;

  return (
    <span
      data-testid="identifier-badge"
      data-state={result.state}
      data-type={result.type}
      data-subtype={result.subType || ''}
      className={cx(
        'inline-flex items-center gap-1.5 border px-2 py-0.5 font-mono text-[9px] font-semibold tracking-[0.1em] uppercase whitespace-nowrap transition-all duration-150 ease-terminal animate-rise select-none',
        tone,
        className,
      )}
    >
      <BadgeIcon result={result} />
      <span>{label}</span>
    </span>
  );
}

/**
 * Input component with real-time CIN / PAN detection, auto-uppercase + whitespace sanitization,
 * inside right-hand badge, and downstream routing subtitle.
 */
export default function IdentifierInput({
  id,
  value = '',
  onChange,
  onDetectionChange,
  expectedType = 'ANY', // 'ANY' | 'PAN' | 'CIN'
  maxLength,
  placeholder = 'Enter 10-char PAN or 21-char CIN…',
  showRouteSubtitle = true,
  inputClassName = '',
  containerClassName = '',
  externalError,
  disabled = false,
}) {
  const [blurred, setBlurred] = useState(false);
  const resolvedMaxLen = maxLength || (expectedType === 'PAN' ? 10 : 21);

  const result = identifyEntity(value, { blurred, expectedType });

  const handleInputChange = (e) => {
    const sanitized = sanitizeIdentifierInput(e.target.value, resolvedMaxLen);
    if (blurred) setBlurred(false);
    if (onChange) onChange(sanitized);
    if (onDetectionChange) {
      onDetectionChange(identifyEntity(sanitized, { blurred: false, expectedType }));
    }
  };

  const handleBlur = () => {
    setBlurred(true);
    if (onDetectionChange) {
      onDetectionChange(identifyEntity(value, { blurred: true, expectedType }));
    }
  };

  const handleFocus = () => {
    setBlurred(false);
  };

  const borderTone =
    externalError || result.state === 'INVALID'
      ? INPUT_BORDER_TONE.red
      : result.state === 'VALID'
        ? INPUT_BORDER_TONE[result.badgeColor]
        : '';

  return (
    <div className={cx('w-full', containerClassName)}>
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          value={value}
          disabled={disabled}
          maxLength={resolvedMaxLen}
          autoComplete="off"
          spellCheck={false}
          onChange={handleInputChange}
          onBlur={handleBlur}
          onFocus={handleFocus}
          placeholder={placeholder}
          aria-invalid={Boolean(externalError || result.state === 'INVALID')}
          className={cx(
            'field uppercase tracking-[0.06em] pr-44 transition-colors duration-150',
            borderTone,
            inputClassName,
          )}
        />
        {result.state !== 'EMPTY' && (
          <div className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 flex items-center">
            <IdentifierBadge result={result} />
          </div>
        )}
      </div>

      {showRouteSubtitle && result.state !== 'EMPTY' && (
        <div
          data-testid={id ? `${id}-routing-meta` : 'identifier-routing-meta'}
          className={cx(
            'mt-1.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] tracking-[0.04em] transition-all duration-150',
            result.state === 'INVALID'
              ? 'text-[#9A3A22] dark:text-[#E58A6F]'
              : result.state === 'VALID'
                ? 'text-[#181210] dark:text-[#F4EFE6]'
                : 'text-[#7A7067] dark:text-[#8A7E74]',
          )}
        >
          {result.state === 'INVALID' ? (
            <span className="flex items-center gap-1">
              <ShieldAlert size={11} className="shrink-0" />
              {result.errorMessage || 'Invalid Format'}
            </span>
          ) : result.routeLabel ? (
            <span className="flex items-center gap-1.5">
              <CheckCircle2
                size={11}
                className={cx(
                  'shrink-0',
                  result.isValid
                    ? 'text-[#18795B] dark:text-[#4CC39A]'
                    : 'text-[#B5893D] dark:text-[#C89D4F]',
                )}
              />
              <span>
                <strong className="uppercase tracking-[0.08em] text-[#6E655F] dark:text-[#9E9289]">
                  Routing:
                </strong>{' '}
                {result.routeLabel}
              </span>
            </span>
          ) : (
            <span>
              Enter 10-char PAN (e.g. <code className="font-bold">AADCD8823K</code>) or 21-char CIN (e.g.{' '}
              <code className="font-bold">U72900KA2020PTC123456</code>)
            </span>
          )}

          {result.isValid && result.downstreamRoute && result.downstreamRoute !== 'NONE' && (
            <span className="text-[9px] uppercase tracking-[0.12em] px-1.5 py-0.5 border border-[#DED6C6] bg-[#F7F5F0] text-[#5A5048] dark:border-[#2C201C] dark:bg-[#140D0B] dark:text-[#9E9289]">
              {result.downstreamRoute}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
