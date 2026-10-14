import { useRef, useState } from 'react';
import { cx } from './primitives';

/**
 * Six-cell TOTP entry. Light mode: L1–L6 labels top-left on every cell, long dark underline.
 * Dark mode: only the active cell shows its label (top-right), short gold underline, block cursor.
 */
export default function OtpInput({ value, onChange, error = false, autoFocus = false, idPrefix = 'otp' }) {
  const refs = useRef([]);
  const [focused, setFocused] = useState(autoFocus ? Math.min(value.length, 5) : -1);
  const digits = Array.from({ length: 6 }, (_, i) => value[i] || '');

  const setAt = (i, d) => {
    const arr = digits.slice();
    arr[i] = d;
    onChange(arr.join('').slice(0, 6).replace(/\s/g, ''));
  };

  const handleChange = (i, e) => {
    const v = e.target.value.replace(/\D/g, '');
    if (!v) return;
    if (v.length > 1) return paste(v, i);
    setAt(i, v);
    if (i < 5) refs.current[i + 1]?.focus();
  };

  const paste = (text, start = 0) => {
    const clean = text.replace(/\D/g, '').slice(0, 6 - start);
    const next = (value.slice(0, start) + clean).slice(0, 6);
    onChange(next);
    refs.current[Math.min(next.length, 5)]?.focus();
  };

  const handleKey = (i, e) => {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (digits[i]) onChange(value.slice(0, i) + value.slice(i + 1));
      else if (i > 0) { onChange(value.slice(0, i - 1) + value.slice(i)); refs.current[i - 1]?.focus(); }
    } else if (e.key === 'ArrowLeft' && i > 0) refs.current[i - 1]?.focus();
    else if (e.key === 'ArrowRight' && i < 5) refs.current[i + 1]?.focus();
  };

  return (
    <div className={cx('grid grid-cols-6 gap-2.5', error && 'animate-[shake_300ms]')} style={error ? { animation: 'shake 320ms' } : undefined}>
      <style>{'@keyframes shake{0%,100%{transform:none}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}'}</style>
      {digits.map((d, i) => {
        const active = focused === i;
        return (
          <label
            key={i}
            htmlFor={`${idPrefix}-${i}`}
            className={cx(
              'h-20 dark:h-16 relative flex flex-col items-center justify-center cursor-text transition-all duration-150',
              active
                ? 'border-2 border-[#C89D4F] bg-white shadow-glow dark:bg-[#1C1411]'
                : error
                  ? 'border border-[#D98E78] bg-[#FCF3EF] dark:border-[#6A2F22] dark:bg-[#1E0F0C]'
                  : 'border border-[#E0D8C8] bg-[#F6F3EC] dark:border-[#2B1F1C] dark:bg-[#140D0B]',
            )}
          >
            <span className={cx(
              'absolute top-1.5 left-2 dark:left-auto dark:right-1.5 font-mono text-[9px]',
              active ? 'text-[#9A7330] dark:text-[#C89D4F]' : 'text-[#9E9289] dark:hidden',
            )}>L{i + 1}</span>

            <input
              ref={(el) => (refs.current[i] = el)}
              id={`${idPrefix}-${i}`}
              inputMode="numeric"
              autoComplete={i === 0 ? 'one-time-code' : 'off'}
              aria-label={`Digit ${i + 1}`}
              maxLength={6}
              value={d}
              autoFocus={autoFocus && i === Math.min(value.length, 5)}
              onFocus={(e) => { setFocused(i); e.target.select(); }}
              onBlur={() => setFocused((f) => (f === i ? -1 : f))}
              onChange={(e) => handleChange(i, e)}
              onKeyDown={(e) => handleKey(i, e)}
              onPaste={(e) => { e.preventDefault(); paste(e.clipboardData.getData('text'), i); }}
              className="absolute inset-0 w-full h-full bg-transparent text-center font-mono font-bold text-[30px] dark:text-[20px] dark:font-medium text-[#181210] dark:text-[#F4EFE6] caret-transparent outline-none focus:ring-0 focus-visible:ring-0 pb-1"
            />

            {active && !d && (
              <span aria-hidden className="pointer-events-none w-[2px] h-7 dark:w-2.5 dark:h-6 bg-[#C89D4F] animate-blink" />
            )}

            <span aria-hidden className={cx(
              'absolute bottom-2.5 h-[2px] w-3/4 dark:w-4',
              active ? 'bg-[#C89D4F]' : 'bg-[#181210] dark:bg-[#9E7B3B]/80',
            )} />
          </label>
        );
      })}
    </div>
  );
}
