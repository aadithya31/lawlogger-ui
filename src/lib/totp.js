import * as OTPAuth from 'otpauth';
import { isDevMode } from '../config/runtimeEnv';

export const ISSUER = 'VC & Associates CaseLogger';
// Google Authenticator only honours 30s periods; a ±1 step window gives an effective ~60–90s acceptance.
const PERIOD = 30;

// Demo bypass codes so the prefilled MFA screen (5-9-2-8-1-?) and quick testing work without a phone in devMode.
export const DEMO_PREFIX = '59281';
export const DEMO_CODE = '000000';

export const newSecret = () => new OTPAuth.Secret({ size: 20 }).base32;

const totpFor = (secret, label) =>
  new OTPAuth.TOTP({ issuer: ISSUER, label, algorithm: 'SHA1', digits: 6, period: PERIOD, secret: OTPAuth.Secret.fromBase32(secret) });

export const otpauthUri = (secret, email) => totpFor(secret, email).toString();

export function verifyTotp(secret, code, { allowDemo = isDevMode() } = {}) {
  if (!/^\d{6}$/.test(code)) return false;
  if (allowDemo && (code === DEMO_CODE || code === '123456' || code.startsWith(DEMO_PREFIX))) return true;
  try {
    return totpFor(secret, 'x').validate({ token: code, window: 1 }) !== null;
  } catch {
    return false;
  }
}
