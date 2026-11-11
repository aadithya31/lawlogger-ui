import { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle, CheckCircle2, Loader2, Mail, RotateCcw, Send, UserRound,
} from 'lucide-react';
import { getEnv } from '../config/runtimeEnv';
import { cx } from './ui/primitives';

const DEFAULT_WELCOME_EMAIL_URL = 'http://localhost:8000/api/send-welcome-email';
const REQUEST_TIMEOUT_MS = 15000;

/**
 * Extracts a human-readable message from FastAPI error responses.
 * Supports both string `detail` (HTTPException) and array `detail` (Pydantic 422 validation errors).
 */
export function parseFastApiError(payload, fallbackStatus) {
  if (!payload) {
    return `Request failed with HTTP status ${fallbackStatus}`;
  }

  if (typeof payload === 'string') {
    return payload;
  }

  if (typeof payload.detail === 'string') {
    return payload.detail;
  }

  if (Array.isArray(payload.detail) && payload.detail.length > 0) {
    return payload.detail
      .map((err) => {
        const field = Array.isArray(err?.loc) ? err.loc[err.loc.length - 1] : 'field';
        return `${field}: ${err?.msg || 'Invalid value'}`;
      })
      .join(' | ');
  }

  if (typeof payload.message === 'string') {
    return payload.message;
  }

  if (typeof payload.error === 'string') {
    return payload.error;
  }

  return `Unexpected server error (HTTP ${fallbackStatus})`;
}

export default function EmailTestForm({
  initialName = '',
  initialEmail = '',
  endpoint,
  onSuccess,
  onError,
  className = '',
}) {
  const [name, setName] = useState(initialName);
  const [email, setEmail] = useState(initialEmail);
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState('idle'); // 'idle' | 'sending' | 'success' | 'error'
  const [feedbackMessage, setFeedbackMessage] = useState('');

  const abortControllerRef = useRef(null);

  const targetEndpoint =
    endpoint ||
    getEnv('VITE_WELCOME_EMAIL_ENDPOINT', DEFAULT_WELCOME_EMAIL_URL) ||
    DEFAULT_WELCOME_EMAIL_URL;

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  const validate = () => {
    const errors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = 'Recipient name is required.';
    } else if (trimmedName.length < 2) {
      errors.name = 'Name must be at least 2 characters.';
    }

    if (!trimmedEmail) {
      errors.email = 'Email address is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      errors.email = 'Enter a valid email address.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNameChange = (e) => {
    setName(e.target.value);
    if (fieldErrors.name) {
      setFieldErrors((prev) => ({ ...prev, name: undefined }));
    }
    if (status === 'error' || status === 'success') {
      setStatus('idle');
      setFeedbackMessage('');
    }
  };

  const handleEmailChange = (e) => {
    setEmail(e.target.value);
    if (fieldErrors.email) {
      setFieldErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (status === 'error' || status === 'success') {
      setStatus('idle');
      setFeedbackMessage('');
    }
  };

  const handleReset = () => {
    abortControllerRef.current?.abort();
    setName('');
    setEmail('');
    setFieldErrors({});
    setStatus('idle');
    setFeedbackMessage('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;

    if (!validate()) {
      setStatus('error');
      setFeedbackMessage('Please resolve the highlighted input validation errors before sending.');
      return;
    }

    abortControllerRef.current?.abort();
    const controller = new AbortController();
    abortControllerRef.current = controller;
    const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
    };

    setStatus('sending');
    setFeedbackMessage('');

    try {
      const response = await fetch(targetEndpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      let data = null;
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        data = await response.json();
      } else {
        const text = await response.text();
        if (text) data = { detail: text };
      }

      if (!response.ok) {
        const errorMessage = parseFastApiError(data, response.status);
        throw new Error(errorMessage);
      }

      const successMsg =
        data?.message ||
        data?.detail ||
        `Welcome email successfully dispatched to ${payload.name} (${payload.email}).`;

      setStatus('success');
      setFeedbackMessage(successMsg);
      setName('');
      setEmail('');
      onSuccess?.({ payload, response: data });
    } catch (err) {
      let errorMsg = 'Failed to dispatch welcome email.';
      if (err?.name === 'AbortError') {
        errorMsg = 'Request timed out after 15 seconds. Verify the FastAPI server is responding.';
      } else if (err instanceof TypeError) {
        errorMsg = `Unable to reach FastAPI backend at ${targetEndpoint}. Ensure the server is running and CORS is enabled.`;
      } else if (err?.message) {
        errorMsg = err.message;
      }

      setStatus('error');
      setFeedbackMessage(errorMsg);
      onError?.(errorMsg);
    } finally {
      clearTimeout(timeoutId);
    }
  };

  const isSending = status === 'sending';

  return (
    <section
      id="fastapi-welcome-email-card"
      aria-labelledby="welcome-email-heading"
      className={cx('panel p-6 animate-rise', className)}
    >
      <div className="flex flex-wrap items-start justify-between gap-4 pb-4 mb-5 border-b border-[#EFEAE1] dark:border-[#261B18]">
        <div>
          <div className="micro flex items-center gap-2">
            <span className="w-2 h-2 bg-[#B5893D] dark:bg-[#C89D4F]" />
            FASTAPI SMTP GATEWAY // WELCOME NOTIFICATION DISPATCH
          </div>
          <h2
            id="welcome-email-heading"
            className="text-[19px] font-bold tracking-tight text-[#181210] dark:text-[#F4EFE6] mt-1"
          >
            Trigger Welcome Email Notification
          </h2>
          <p className="text-[12px] text-[#6E655F] dark:text-[#9E9289] mt-0.5">
            Dispatches a transactional welcome email via the local FastAPI endpoint.
          </p>
        </div>
        <div className="subpanel px-3 py-1.5 font-mono text-[10px] text-[#6E5A3B] dark:text-[#C89D4F]">
          POST {targetEndpoint}
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Recipient Name */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="welcome-email-name" className="lbl !text-[10px]">
                Recipient Name <span className="text-[#B4472F] dark:text-[#E58A6F]">*</span>
              </label>
            </div>
            <div className="relative">
              <input
                id="welcome-email-name"
                name="name"
                type="text"
                autoComplete="name"
                placeholder="e.g., Alexandra Vane"
                value={name}
                onChange={handleNameChange}
                disabled={isSending}
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? 'welcome-email-name-error' : undefined}
                className={cx('field pr-9', fieldErrors.name && 'field-invalid')}
              />
              <UserRound
                size={14}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none"
              />
            </div>
            {fieldErrors.name && (
              <p
                id="welcome-email-name-error"
                role="alert"
                className="mt-1 font-mono text-[10px] tracking-[0.04em] text-[#9A3A22] dark:text-[#E58A6F]"
              >
                ! {fieldErrors.name}
              </p>
            )}
          </div>

          {/* Recipient Email */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="welcome-email-address" className="lbl !text-[10px]">
                Email Address <span className="text-[#B4472F] dark:text-[#E58A6F]">*</span>
              </label>
            </div>
            <div className="relative">
              <input
                id="welcome-email-address"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="alexandra.vane@chancery-restructuring.aura"
                value={email}
                onChange={handleEmailChange}
                disabled={isSending}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? 'welcome-email-address-error' : undefined}
                className={cx('field pr-9', fieldErrors.email && 'field-invalid')}
              />
              <Mail
                size={14}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#8C7A6B] pointer-events-none"
              />
            </div>
            {fieldErrors.email && (
              <p
                id="welcome-email-address-error"
                role="alert"
                className="mt-1 font-mono text-[10px] tracking-[0.04em] text-[#9A3A22] dark:text-[#E58A6F]"
              >
                ! {fieldErrors.email}
              </p>
            )}
          </div>
        </div>

        {/* Status Feedback Banners */}
        {status === 'sending' && (
          <div
            role="status"
            aria-live="polite"
            className="subpanel p-3.5 border-l-[3px] border-l-[#B5893D] dark:border-l-[#C89D4F] flex items-center gap-3"
          >
            <Loader2 size={15} className="animate-spin text-[#B5893D] dark:text-[#C89D4F] shrink-0" />
            <div className="font-mono text-[11px] text-[#4A4039] dark:text-[#D9CEBF]">
              DISPATCHING_PAYLOAD // Contacting FastAPI server at <span className="underline">{targetEndpoint}</span>…
            </div>
          </div>
        )}

        {status === 'success' && (
          <div
            id="welcome-email-success"
            role="status"
            aria-live="polite"
            className="p-3.5 border border-l-[3px] border-[#A3D9C6] border-l-[#18795B] bg-[#EFFAF5] text-[#18795B] dark:border-[#1E4638] dark:border-l-[#4CC39A] dark:bg-[#11241E] dark:text-[#4CC39A] flex items-start gap-2.5"
          >
            <CheckCircle2 size={15} className="mt-0.5 shrink-0" />
            <div>
              <div className="font-mono text-[10px] font-bold tracking-[0.14em] uppercase">
                HTTP_200 · DISPATCH_CONFIRMED
              </div>
              <div className="text-[12px] mt-0.5 font-sans text-[#181210] dark:text-[#F4EFE6]">
                {feedbackMessage}
              </div>
            </div>
          </div>
        )}

        {status === 'error' && (
          <div
            id="welcome-email-error"
            role="alert"
            aria-live="assertive"
            className="p-3.5 border border-l-[3px] border-[#E2B4A6] border-l-[#B4472F] bg-[#FCF1EC] text-[#9A3A22] dark:border-[#5A2A1F] dark:border-l-[#E58A6F] dark:bg-[#24120E] dark:text-[#E58A6F] flex items-start gap-2.5"
          >
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <div>
              <div className="font-mono text-[10px] font-bold tracking-[0.14em] uppercase">
                DISPATCH_ERROR · FASTAPI_EXCEPTION
              </div>
              <div className="text-[12px] mt-0.5 font-sans text-[#5A5048] dark:text-[#D9CEBF]">
                {feedbackMessage}
              </div>
            </div>
          </div>
        )}

        {/* Form Controls */}
        <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
          <span className="micro !text-[9px]">
            STATUS: <strong className="uppercase">{status}</strong>
          </span>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              id="btn-reset-welcome-email"
              disabled={isSending || (!name && !email && status === 'idle')}
              onClick={handleReset}
              className="btn-ghost h-10 px-3.5 text-[10px]"
            >
              <RotateCcw size={12} /> Reset
            </button>

            <button
              type="submit"
              id="btn-send-welcome-email"
              disabled={isSending}
              aria-busy={isSending}
              className="btn-primary h-10 px-5 text-[11px]"
            >
              {isSending ? (
                <>
                  <Loader2 size={13} className="animate-spin" />
                  Sending…
                </>
              ) : (
                <>
                  <Send size={13} />
                  Send Welcome Email
                </>
              )}
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
