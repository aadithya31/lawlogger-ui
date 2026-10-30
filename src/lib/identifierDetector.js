import { useCallback, useMemo, useState } from 'react';

export const CIN_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;

// Progressive prefix checks so we can distinguish a partially-typed CIN at 10 chars from an invalid 10-char PAN
const CIN_PREFIX_10_REGEX = /^[LU][0-9]{5}[A-Z]{2}[0-9]{2}$/;
const CIN_PARTIAL_PREFIX_REGEX = /^[LU][0-9]{1,5}([A-Z]{0,2}|[A-Z]{2}[0-9]{1,4}|[A-Z]{2}[0-9]{4}[A-Z]{1,3}|[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{1,6})$/;

const PAN_SUBTYPE_META = {
  C: {
    subType: 'COMPANY',
    displayName: 'Company PAN',
    badgeLabel: 'Company PAN (Corporate)',
    downstreamRoute: 'MCA_AND_COMMERCIAL_CIBIL',
    routeLabel: 'Corporate MCA & Commercial CIBIL',
    badgeColor: 'indigo',
  },
  P: {
    subType: 'INDIVIDUAL',
    displayName: 'Individual PAN',
    badgeLabel: 'Individual PAN (Consumer)',
    downstreamRoute: 'CONSUMER_CIBIL',
    routeLabel: 'Consumer CIBIL (Skip MCA)',
    badgeColor: 'emerald',
  },
  F: {
    subType: 'PARTNERSHIP_LLP',
    displayName: 'Partnership / LLP PAN',
    badgeLabel: 'Partnership / LLP',
    downstreamRoute: 'LLP_MCA',
    routeLabel: 'LLP MCA Records via LLPIN',
    badgeColor: 'amber',
  },
};

const OTHER_PAN_ENTITY_LABELS = {
  H: 'HUF',
  A: 'AOP',
  T: 'Trust',
  B: 'BOI',
  G: 'Government',
  J: 'Artificial Juridical Person',
  L: 'Local Authority',
};

/**
 * Sanitizes raw identifier input: trims whitespace and transforms to uppercase.
 */
export function sanitizeIdentifierInput(input = '', maxLen = 21) {
  const cleaned = String(input ?? '').trim().toUpperCase();
  return maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

/**
 * Pure real-time identifier detector and pattern validator for CIN and PAN.
 *
 * @param {string} input - Raw user input string
 * @param {object} [options]
 * @param {boolean} [options.blurred=false] - Whether the input has lost focus
 * @param {'ANY'|'PAN'|'CIN'} [options.expectedType='ANY'] - Optional constraint for dedicated PAN or CIN fields
 * @returns {IdentificationResult}
 */
export function identifyEntity(input = '', options = {}) {
  const { blurred = false, expectedType = 'ANY' } = options;
  const rawInput = String(input ?? '');
  const normalizedInput = rawInput.trim().toUpperCase();
  const len = normalizedInput.length;

  // 1. Empty state
  if (len === 0) {
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: undefined,
      displayName: '',
      badgeLabel: '',
      downstreamRoute: 'NONE',
      routeLabel: '',
      badgeColor: 'neutral',
      errorMessage: undefined,
      state: 'EMPTY',
    };
  }

  // 2. Exceeded max length (> 21 chars, or > 10 chars when strictly expecting PAN)
  const targetMax = expectedType === 'PAN' ? 10 : 21;
  if (len > targetMax) {
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: undefined,
      displayName: 'Invalid Format',
      badgeLabel: 'Invalid Format',
      downstreamRoute: 'NONE',
      routeLabel: '',
      badgeColor: 'red',
      errorMessage: `Invalid Format — exceeds maximum ${targetMax}-character length`,
      state: 'INVALID',
    };
  }

  // 3. Exact CIN match (21 chars)
  if (len === 21 && expectedType !== 'PAN') {
    if (CIN_REGEX.test(normalizedInput)) {
      return {
        rawInput,
        normalizedInput,
        isValid: true,
        type: 'CIN',
        subType: 'COMPANY',
        displayName: 'Corporate Entity (CIN)',
        badgeLabel: 'Corporate (CIN)',
        downstreamRoute: 'MCA_CORPORATE',
        routeLabel: 'Corporate MCA Records',
        badgeColor: 'blue',
        errorMessage: undefined,
        state: 'VALID',
      };
    }
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: undefined,
      displayName: 'Invalid Format',
      badgeLabel: 'Invalid Format',
      downstreamRoute: 'NONE',
      routeLabel: '',
      badgeColor: 'red',
      errorMessage: 'Invalid CIN format (Expected: L/U + 5 digits + 2 state letters + 4 year digits + 3 type letters + 6 digits)',
      state: 'INVALID',
    };
  }

  // 4. Exact PAN match (10 chars)
  if (len === 10 && expectedType !== 'CIN') {
    if (PAN_REGEX.test(normalizedInput)) {
      const fourthChar = normalizedInput[3];
      const mapped = PAN_SUBTYPE_META[fourthChar];
      if (mapped) {
        return {
          rawInput,
          normalizedInput,
          isValid: true,
          type: 'PAN',
          subType: mapped.subType,
          displayName: mapped.displayName,
          badgeLabel: mapped.badgeLabel,
          downstreamRoute: mapped.downstreamRoute,
          routeLabel: mapped.routeLabel,
          badgeColor: mapped.badgeColor,
          errorMessage: undefined,
          state: 'VALID',
        };
      }

      const entityKind = OTHER_PAN_ENTITY_LABELS[fourthChar] || 'Statutory Entity';
      return {
        rawInput,
        normalizedInput,
        isValid: true,
        type: 'PAN',
        subType: 'OTHER',
        displayName: `Other PAN Entity (${entityKind})`,
        badgeLabel: `Other PAN (${entityKind})`,
        downstreamRoute: 'MCA_AND_COMMERCIAL_CIBIL',
        routeLabel: `Commercial CIBIL · ${entityKind} PAN (${fourthChar})`,
        badgeColor: 'gold',
        errorMessage: undefined,
        state: 'VALID',
      };
    }

    // If 10 chars are typed, it doesn't match PAN, and it isn't a valid 10-char prefix of a CIN:
    // Immediately flag as Invalid Format upon reaching PAN target length (10).
    if (expectedType === 'PAN' || !CIN_PREFIX_10_REGEX.test(normalizedInput)) {
      return {
        rawInput,
        normalizedInput,
        isValid: false,
        type: 'UNKNOWN',
        subType: undefined,
        displayName: 'Invalid Format',
        badgeLabel: 'Invalid Format',
        downstreamRoute: 'NONE',
        routeLabel: '',
        badgeColor: 'red',
        errorMessage: 'Invalid PAN format (Expected 10 chars: 5 letters + 4 digits + 1 check letter)',
        state: 'INVALID',
      };
    }
  }

  // 5. Partial / Incomplete Input (1..9 or 11..20 chars, or 10-char valid CIN prefix)
  if (blurred) {
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: undefined,
      displayName: 'Invalid Format',
      badgeLabel: 'Invalid Format',
      downstreamRoute: 'NONE',
      routeLabel: '',
      badgeColor: 'red',
      errorMessage:
        expectedType === 'PAN'
          ? `Incomplete PAN (${len}/10 characters)`
          : expectedType === 'CIN'
            ? `Incomplete CIN (${len}/21 characters)`
            : len < 10
              ? `Invalid Format — incomplete identifier (${len}/10 for PAN or ${len}/21 for CIN)`
              : `Invalid Format — incomplete CIN (${len}/21 characters)`,
      state: 'INVALID',
    };
  }

  // If > 10 chars (in the 11..20 range) and doesn't match a valid partial CIN prefix, show Invalid Format once threshold (>10) is crossed
  if (len > 10 && !CIN_PARTIAL_PREFIX_REGEX.test(normalizedInput)) {
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: undefined,
      displayName: 'Invalid Format',
      badgeLabel: 'Invalid Format',
      downstreamRoute: 'NONE',
      routeLabel: '',
      badgeColor: 'red',
      errorMessage: 'Invalid Format — exceeds 10-char PAN length and does not match MCA CIN pattern',
      state: 'INVALID',
    };
  }

  // Early typing preview hints (like card network preview while typing)
  const isEmergingCin = expectedType === 'CIN' || CIN_PARTIAL_PREFIX_REGEX.test(normalizedInput);
  if (isEmergingCin && expectedType !== 'PAN') {
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: undefined,
      displayName: `Typing CIN (${len}/21)…`,
      badgeLabel: `Typing CIN · ${len}/21`,
      downstreamRoute: 'MCA_CORPORATE',
      routeLabel: 'Preview: Corporate MCA Records (awaiting 21-char CIN)',
      badgeColor: 'neutral',
      errorMessage: undefined,
      state: 'TYPING',
    };
  }

  // Emerging PAN 4th-char preview while typing (4..9 chars starting with 4+ letters)
  if (len >= 4 && len < 10 && /^[A-Z]{4,5}[0-9]{0,4}$/.test(normalizedInput)) {
    const fourth = normalizedInput[3];
    const mapped = PAN_SUBTYPE_META[fourth];
    const hintLabel = mapped ? mapped.displayName : `Other PAN (${OTHER_PAN_ENTITY_LABELS[fourth] || fourth})`;
    return {
      rawInput,
      normalizedInput,
      isValid: false,
      type: 'UNKNOWN',
      subType: mapped?.subType || 'OTHER',
      displayName: `Typing ${hintLabel} (${len}/10)…`,
      badgeLabel: `Typing · ${hintLabel} (${len}/10)`,
      downstreamRoute: mapped?.downstreamRoute || 'MCA_AND_COMMERCIAL_CIBIL',
      routeLabel: `Preview: ${mapped?.routeLabel || 'Commercial CIBIL'} (${10 - len} chars remaining)`,
      badgeColor: 'neutral',
      errorMessage: undefined,
      state: 'TYPING',
    };
  }

  return {
    rawInput,
    normalizedInput,
    isValid: false,
    type: 'UNKNOWN',
    subType: undefined,
    displayName: 'Typing…',
    badgeLabel: expectedType === 'PAN' ? `Typing · ${len}/10` : expectedType === 'CIN' ? `Typing · ${len}/21` : `Typing · ${len} chars`,
    downstreamRoute: 'NONE',
    routeLabel: '',
    badgeColor: 'neutral',
    errorMessage: undefined,
    state: 'TYPING',
  };
}

/**
 * React hook for real-time CIN / PAN identifier detection and validation.
 */
export function useIdentifierDetector(initialValue = '', options = {}) {
  const { expectedType = 'ANY', maxLength = expectedType === 'PAN' ? 10 : 21 } = options;
  const [value, setValue] = useState(() => sanitizeIdentifierInput(initialValue, maxLength));
  const [blurred, setBlurred] = useState(false);

  const handleChange = useCallback(
    (nextInput) => {
      const raw = typeof nextInput === 'string' ? nextInput : nextInput?.target?.value ?? '';
      const sanitized = sanitizeIdentifierInput(raw, maxLength);
      setValue(sanitized);
      if (blurred) setBlurred(false);
      return sanitized;
    },
    [blurred, maxLength],
  );

  const handleBlur = useCallback(() => {
    setBlurred(true);
  }, []);

  const handleFocus = useCallback(() => {
    setBlurred(false);
  }, []);

  const result = useMemo(
    () => identifyEntity(value, { blurred, expectedType }),
    [value, blurred, expectedType],
  );

  return {
    value,
    setValue: handleChange,
    blurred,
    onBlur: handleBlur,
    onFocus: handleFocus,
    result,
  };
}
