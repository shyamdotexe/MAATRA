# Frontend integration handoff

## Run locally

```powershell
Set-Location frontend
npm ci
$env:VITE_USE_MOCKS='true'
npm run dev -- --host localhost --port 5173
```

Use `/patient` for intake and `/pharmacist` for Scan & Claim and session activity. `/` remains the patient return link, `/patient/login` is the audio-first entry, and `/pharmacist/login` accepts the site-issued reviewer access key for the next claim. In mock mode, reviewer entry opens the synthetic workspace. To use FastAPI, set `VITE_USE_MOCKS=false`, set `VITE_ED25519_PUBLIC_KEY_HEX` to the matching signing public key, and route `/api` to FastAPI. Vite's local proxy uses port 8000. Set `VITE_API_BASE_URL` for a separately hosted API and configure its allowed origin as described in the [mobile integration guide](mobile-frontend-integration.md).

## Components and contracts

- `PharmacistShell` owns workspace navigation, a native keyboard-dismissable drawer, and the Claim → Count → Verify → Handoff stepper. `PharmacistPortal` owns the authorized claim, in-memory reviewer key, and an activity list with the most recent prescriptions handled in this tab. Switching to the catalogue keeps the active review draft. Desktop has a persistent sidebar and an evidence-first split review. Mobile stacks evidence and fields with row navigation and a full-width approval action.
- `ClaimPage` supports native camera scanning, manual entry, QR deep links, and both mock scenarios. The QR contains only the claim capability and prescription ID. Reviewer authority comes from FastAPI's bearer check and reviewer-bound claim. The key is held in memory and omitted from URLs and persistent storage. An active review retains its own reviewer key.
- `MedicineCountPage` gates clean verification before any extracted rows are shown. Flagged and unreadable claims open for evidence inspection and refusal. Without independent count and passing safeguards, they cannot sign. `ReviewTriagePage` keeps the existing validation and uses the same decision endpoint for signing, refusal, and clarification. The evidence viewer uses actual uploaded crops and provides keyboard dismissal and zoom. `SignedReviewPage` displays identities and PDF actions after raw-payload signature verification.
- `CataloguePage` and the review autocomplete share the curated catalogue. Authorized product search uses the existing India medicines dataset endpoint for identification. Those results cannot become supported selections. Sourced medicine reference dosing stays hidden during incomplete blind entry. Clinical API calls remain in `frontend/src/shared/api.js`.
- `PatientApp` keeps the four-screen audio-first intake, upload receipt, claim QR, token-bound polling, signed routine, and offline audio engine. The return QR contains only the prescription ID. The uploading browser holds the matching status token for the latest live upload. Empty, error, and rejection states use pictograms and existing audio assets.

## Dependencies for Raghul

| Feature | Current behavior | Required contract or configuration | Demo impact |
| --- | --- | --- | --- |
| Reviewer account and sign-in session | `ReviewerAccessPage` stages a key in memory. Claim, search, decision, and PDF routes check the bearer key. | A future sign-in would need a credential exchange or verification contract that yields a server-authenticated, expiring reviewer session with revocation. Current claim checks remain authoritative. | Existing key-based workflow is usable. |
| Shared queue and historical activity | `SessionActivity` lists only claims and outcomes from this browser tab. | A server listing requires reviewer-scoped authorization, filtered and paginated summaries, stable IDs, timestamps and lifecycle states. Expose zero extracted medicine information before independent verification. Define how authorized reviewers resume accessible claims and handoffs. | Local claim, review and handoff work. Shared history is unavailable. |
| Structured approval validation | `ReviewTriagePage` displays status-specific recovery and preserves the draft. | Return a validated source `row_number` and a human-readable `detail` for row-specific failures. Keep withheld directions out of errors. Pass structured metadata through the API client. | Existing refusal and retry work at prescription level. |
| Catalogue expansion | `CataloguePage` browses the supported list and can search the backend product dataset with a reviewer key. Review can load sourced references by catalogue ID. | Keep the authoritative supported catalogue aligned between frontend and server. Any larger selectable catalogue needs stable validated IDs, normalized strengths and forms, and approval-side validation. Configure the dataset and Gemini credentials for live reference features. | Bundled supported search and selection work in mock mode. |
| Live return QR on another browser | Uploading browser can resume with the locally held patient capability. | An intentionally supported cross-device transfer needs a scoped, expiring patient handoff mechanism. The prescription ID alone grants no status access. | Mock and original-browser live flows work. |
| Photo-error audio | Capture and consent have replayable prompts, and rejection has an offline prompt. An unreadable file or failed upload shows a retry pictogram and assistive text. | Add distinct localized MP3 prompts for unreadable photos and upload failure to the offline audio manifest. | Retake, retry and consent remain available. |
| Production device and print acceptance | Browser media injection and downloaded PDFs can be tested locally. | Deploy on HTTPS, configure reviewer keys and matching Ed25519 keys, then verify physical camera, patient audio and the printed card and stickers. | Local browser demo works without device certification. |

## Verification commands

Run `npm test` from `frontend`. Serve a mock production build on port 4331 and run `npm run test:browser`. Set `MAATRA_QA_SCREENSHOTS` to save actual-app screenshots. For the isolated browser API stub, serve a build on port 4332 whose Ed25519 public key matches the synthetic fixture, then run `node tests/api-browser-qa.mjs` from `frontend`. The stub uses random synthetic credentials and intercepts network requests.

The local review build passed both production modes, seven frontend unit tests, the Chromium mock regression, the API-mode Chromium stub, and 18 synthetic FastAPI tests using isolated data. The mock regression checked the seven requested pharmacist viewport sizes and patient widths from 320 to 480 px. The API stub exercised bearer claim, unreadable evidence, clarification, image consent, and token-protected signed return. Physical cameras, printing, and deployment were outside this local run.

## Proposed change description

Commit message `feat(frontend): deliver responsive MAATRA clinical workspace`

> Deliver the approved patient intake and a responsive pharmacist workspace with reviewer-key entry, authorized QR claims, count gating, evidence zoom, medicine search, clinical decisions, and signed handoff. Keep server authority and Ed25519 verification. Document the current-session limits and the contracts needed for shared queues and deployed integration.
