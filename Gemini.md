# System Architecture & Visual Invariants

CRITICAL FIRST STEP: Before planning or writing any code, use your file-reading tool (`read_file` / `view_file`) to read `./Design.md` in the workspace root from top to bottom. Never treat `.md` files as media attachments; always read them via workspace file tools.

## 1. Visual & Tailwind CSS Enforcement
- **Zero Drift from Design.md:** Every component, screen, table, modal, and form MUST strictly obey the color tokens, typography scale, spacing, border-radii, and shadow elevations defined in `./Design.md`.
- **Pixel-Perfect Login (Screen 1):** The Login Screen must match the user-provided Light Mode and Dark Mode `.jpg` reference screenshots 1:1 in layout, padding, input height, icon placement, and surface contrast.
- **Strict Light & Dark Mode Parity:** Configure Tailwind with `darkMode: 'class'`. Every visual surface, border, text element, and badge across all 9 screens must explicitly define both Light Mode and `dark:` utility classes matching the screenshots.
- **Visual Self-Verification:** After starting the Vite dev server, use the `playwright` MCP tools (`browser_navigate`, `browser_take_screenshot`) to inspect Screen 1 in both Light and Dark mode and fix any visual discrepancies autonomously.

## 2. RBAC State Machine Invariants (4 Roles)
All routes, buttons, mutations, and workflows must be governed by a centralized `AuthAndRBACContext`:

1. **`Associate`**:
   - **Scope:** Only views Cases/Loan Settlements assigned to their pool.
   - **Mutations:** Can edit/update case data, but submissions MUST enter a `PENDING_APPROVAL` state routed to Screen 9 (Requests Screen). Requires approval to push notifications or finalize entries.
   - **Restrictions:** Cannot add new cases, cannot manage/assign users, and cannot delete records.

2. **`Senior Associate`**:
   - **Scope:** Only views Cases/Loan Settlements assigned to their pool.
   - **Mutations:** Can add, edit, and update cases in their pool directly without approval to finalize or push notifications.
   - **Assignment Workflow:** Can request an `Associate` to be assigned to their case, which creates a pending approval request routed to the `Managing Partner`.

3. **`Managing Partner`**:
   - **Scope:** Full access to all Cases and Loan Settlements.
   - **Mutations:** Direct add/edit/update/finalize without approval. Can directly assign or remove `Senior Associates` and `Associates` on any case.
   - **User Deactivation:** Can deactivate any user. A deactivated user MUST be blocked at the Login Screen with an explicit account deactivated error.
   - **Deletion Lock:** Strictly NO permission to delete any record (hide or disable all delete actions).
   - **Exclusive Views:** Full access to Screen 7 (Notification Trigger Console) and Screen 8 (Special Audit Logger View).

4. **`Technical Admin`**:
   - **Scope & Permissions:** Identical to `Managing Partner` (full case access, direct finalization, assign/remove associates, deactivate users, Screen 7 & Screen 8 access).
   - **Gated Record Deletion:** Has a "Delete Record" action on records, which MUST generate a deletion approval request routed to the `Managing Partner` in Screen 9 before any deletion executes.

## 3. Global Security & Audit Hooks
- **Document Download Alert:** Any click on "Download DOCX" in Screen 5 (DOCX Preview) by ANY user must immediately record an entry in the Audit Logger (Screen 8) and trigger a high-priority real-time notification/alert to the `Managing Partner` / Managing Director.
- **Audit Logging:** Every login, MFA verification, case edit, status change, approval decision, user deactivation, and document download must append a structured log entry (Timestamp, Actor, Role, Action, Target Client/Case, Status) visible and filterable in Screen 8.
- **Dev Role Switcher:** Maintain a floating, collapsible "Dev Role Switcher" widget in the bottom-right corner allowing instant switching between all 4 roles and active/deactivated states for testing.