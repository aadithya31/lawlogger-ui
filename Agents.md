# AGENTS.md

## Commands & Verification
- **Dev server:** `npm run dev` (Vite on `http://localhost:5173`)
- **Production build (primary verification step):** `npm run build` (no linter or test runner is configured; always run `npm run build` to catch syntax, JSX, and import errors)
- **Preview build:** `npm run preview`

## Visual System & Theme Invariants
- **Actual Theme (`VC & ASSOCIATES // CASELOGGER`):** While `./Design.md` provides baseline layout/elevation concepts, the authoritative palette and component styling live in `tailwind.config.js`, `src/index.css`, and `Screenshots for Theme Ref/`:
  - **Surfaces:** Light mode parchment `#F8F5EE` (`bg-parchment`), white cards (`border-[#E2D9C8]`); Dark mode espresso `#140D0B` (`dark:bg-espresso`), `#18100E` cards (`dark:border-[#2E211D]`).
  - **Accents & Badges:** Gold `#B5893D` / `#C59B52` (dark `#C89D4F` / `#9E7B3B`), Emerald `#18795B` (dark `#4CC39A`), Danger `#B4472F` / `#9A3A22`.
  - **Geometry & Typography:** Sharp `rounded-none` panels, `Space Grotesk` body (`font-sans`), and `JetBrains Mono` uppercase metadata labels (`.lbl`, `.micro`).
- **Dark Mode Parity:** Tailwind uses `darkMode: 'class'` managed by `src/theme/ThemeContext.jsx` (`localStorage` key `cl.theme`). Every surface, border, text element, and badge must define both light and `dark:` classes.
- **Screen 1 Lock:** Do not alter the visual layout of `src/screens/Login.jsx` or `src/components/ui/OtpInput.jsx`, which are calibrated 1:1 against `Screenshots for Theme Ref/{LoginLight,LoginDark,PinVerfyLight,PINVerifyDark}.jpg`.

## Architecture & State (`src/`)
- **`src/context/AuthAndRBACContext.jsx`:** Single source of truth for users, cases, approval requests, audit logs, notifications, and toast alerts. Persists to `localStorage` under `cl.db.v2` and `cl.session.v1` (`resetDemo()` restores seed data).
- **`src/lib/rbac.js`:** Declarative permission matrix (`can(role, action)`, `canDecide(role, request)`) across the 4 roles:
  1. **`Associate` (`ASC`):** Views only assigned pool (`visibleCases`). Cannot create cases (`case.create`), manage users, or delete records. Case edits (`updateCase`) enter `PENDING_APPROVAL` and create an `EDIT` request.
  2. **`Senior Associate` (`SNR`):** Views assigned pool. Can onboard cases (`createCase`) and edit/finalize directly (`case.editDirect`). Cannot assign Associates directly—must request via `requestAssociate()` (creates an `ASSIGN` request for Managing Partner).
  3. **`Managing Partner` (`MP`):** Global access (`case.viewAll`), direct edit/finalize, direct team assignment (`setTeamMember`), user deactivation (`setUserActive`), Notification Console (`/notifications`), Audit Logger (`/audit`), and Requests approval (`/requests`). **Strictly no record deletion permission** (`case.requestDelete` is false; hide or disable delete actions for MP).
  4. **`Technical Admin` (`ADM`):** Same global access as `Managing Partner`, plus gated record deletion (`requestDelete`), which creates a `DELETE` request requiring `Managing Partner` approval (`APPROVERS.DELETE = [MP]`) before record status becomes `DELETED`.
- **`src/data/fields.js` & `src/data/registry.js`:**
  - All monetary values in case records (`loan.principal`, `loan.outstanding`, `ots.amount`, `ots.upfront`) are stored in **raw INR rupees** (`Number`). Use `inr()`, `toCr()`, `fromCr()`, `inrCr()`, and `haircutPct()` from `src/data/fields.js` for formatting and Crore conversion.
  - `SECTIONS` in `src/data/fields.js` drives validation (`validateCase`), field diffs (`diffCase`), and patch application (`applyChanges`).
  - `fetchRegistry()` in `src/data/registry.js` simulates federated CBS / CIBIL / MCA21 lookups for client onboarding.
- **Reusable UI Primitives:** Prefer `AppShell`/`AuthShell` (`src/components/shell/Shell.jsx`) and `PageHeader`, `SectionCard`, `FormField`, `StatusChip`, `RoleBadge`, `LockedBadge`, `Toggle`, `Modal`, `Drawer`, `CornerBrackets`, `Avatar`, `Empty` (`src/components/ui/primitives.jsx`) plus `.panel`, `.subpanel`, `.field`, `.btn-primary`, `.btn-ghost`, `.btn-gold`, `.btn-danger` (`src/index.css`).

## Auth, MFA & Security Hooks
- **Seed & Demo Credentials (`src/data/seed.js`, `src/lib/totp.js`):**
  - Default seeded passphrase: `Enclave-Secured-2025` (e.g., `alexandra.vane@chancery-restructuring.aura` for MP).
  - `verifyTotp()` accepts real RFC 6238 SHA1 30s codes plus demo bypasses: any 6-digit code starting with `59281` (`DEMO_PREFIX`) or `000000` (`DEMO_CODE`).
- **Deactivated User Lockout:** Deactivating a user via `setUserActive(userId, false)` immediately terminates their active session and blocks login on Screen 1 with `ERR_403 · IDENTITY_LOCKED` (`ACCOUNT DEACTIVATED BY MANAGING PARTNER`).
- **Mandatory Document Download Hook:** Any `.docx` download on Screen 5 must call `logDownload(caseId, fileName)` from `useAuth()`, which records an `ALERTED` `DOCUMENT_DOWNLOAD` audit entry, pushes a high-priority notification to the Managing Partner, and surfaces a `SECURITY ALERT` toast.
