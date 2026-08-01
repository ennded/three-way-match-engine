# Three-Way Match Engine

Automates the procurement three-way match: upload a Purchase Order, GRN (Goods Receipt Note), and
Invoice, extract structured data from each with Gemini, resolve line items against a SKU Master
catalogue, and compute an always-fresh match status with reason codes.

## Tech Stack

- **Backend**: Node.js, Express, MongoDB (Mongoose), Gemini API (`@google/genai`), Multer for
  uploads, Swagger/OpenAPI for API docs.
- **Frontend**: Next.js (App Router), Tailwind CSS, TanStack Query.
- **Auth**: mock — `POST /auth/login` returns a static bearer token; the frontend stores it in
  `localStorage` and attaches it to every protected request via a fetch wrapper.

## Setup & Run

### Prerequisites
- Node.js 20+
- Docker (for MongoDB)
- A Gemini API key from https://aistudio.google.com/apikey

### 1. Start MongoDB
```bash
docker compose up -d
```
This starts Mongo on host port **27018** (not the default 27017, to avoid clashing with any other
local Mongo instance).

### 2. Backend
```bash
cd backend
cp .env.example .env   # then fill in GEMINI_API_KEY
npm install
npm run seed            # optional: seeds a starter SKU Master catalogue
npm run dev              # http://localhost:4100
```

`.env` fields:
| Variable | Purpose |
|---|---|
| `MONGODB_URI` | `mongodb://localhost:27018/three_way_match` |
| `PORT` | API port, default `4100` |
| `API_TOKEN` | Static bearer token returned by `/auth/login` |
| `GEMINI_API_KEY` | Required for document parsing |
| `GEMINI_MODEL` | Gemini model id, e.g. `gemini-flash-latest` |

**Gemini model note**: model availability/quota varies by Google Cloud project. If you hit a
`404 model not found` or `429 quota exceeded (limit: 0)` error, call
`GET https://generativelanguage.googleapis.com/v1beta/models?key=YOUR_KEY` to see which models
your key actually has access to, and point `GEMINI_MODEL` at one of those. `gemini-flash-latest`
(an alias that always resolves to a current model) is a safe default.

API docs are served at `http://localhost:4100/api-docs` (Swagger UI over
`backend/src/docs/openapi.yaml`).

### 3. Frontend
```bash
cd frontend
cp .env.example .env.local   # NEXT_PUBLIC_API_BASE_URL=http://localhost:4100
npm install
npm run dev                   # http://localhost:3000
```

Log in with any email/password (mock auth, per assignment spec — no real identity provider).

### 4. Try it
Sample PO/GRN/Invoice PDFs are in `samples/`. Upload them (any order) via the **+ Upload Document**
button, then browse the Purchase Order / Fulfillment / Delivery / Summary tabs for the resulting
match. `sample-outputs/` contains a reference parsed-JSON, match result, and summary result from an
earlier run for comparison.

## Approach & Architecture

The backend is a straight pipeline of plain functions, called in sequence from
`uploadPipeline.js` — parse → validate → resolve masters → duplicate-check → persist — with no
plugin/engine abstraction, per the assignment's own guidance that a 5–6 day project doesn't need
one. Each stage writes a step to `MatchAudit` for traceability.

`computeMatch()` and `buildSummary()` are pure read-side functions: they load whatever
PO/GRN/Invoice documents currently exist for a `poNumber` and recompute the match from scratch on
every call. There is no cached/stored match result anywhere — `GET /match/:poNumber` is always
live, which is what makes "upload order doesn't matter" and "a later-created SKU Master gets
picked up retroactively" work without any extra invalidation logic.

## Data Model

Matches the assignment spec directly: `SkuMaster`, `PurchaseOrder`, `Grn`, `Invoice`,
`MatchAudit` (see `backend/src/models/`). Every PO/GRN/Invoice document stores `rawParsed` — the
untouched Gemini output — alongside the validated/typed fields, so extraction issues can be
debugged without re-uploading. ERP and EAN codes are stored as strings.

## Parsing Flow

`POST /documents/upload` (multipart: `file`, `documentType`) → `runUploadPipeline`:
1. **Parse**: send the file to Gemini with a document-type-specific prompt (`pipeline/prompts.js`),
   requesting JSON output.
2. **Validate**: check the minimum required fields are present (`validateExtracted.js`). On
   failure, retry Gemini once; if it still fails, return `422` with the validation errors rather
   than persisting a partial/malformed document.
3. **Resolve masters**: look up each item's `itemCode` against `SkuMaster.skuErpCode`, falling back
   to `eanCode`. Comparison is trim + case-insensitive (`normalizeCode`). Unresolved items are
   never dropped — they're kept with `skuMaster: null` and flagged `unmapped_master_sku`.
4. **Duplicate check**: a second PO for an existing `poNumber` → `duplicate_po`; a second
   GRN/Invoice reusing its number under the same `poNumber` → `duplicate_document`. Duplicates are
   **stored, not overwritten or rejected** — they're flagged and excluded from quantity/value
   aggregation in the match, but remain visible for audit.
5. **Persist**: saved independently of whether a PO already exists for that `poNumber` — GRN/Invoice
   are linked by the `poNumber` string, not a foreign key, so an Invoice can arrive before its PO.

## Master Resolution & Matching-Key Rationale

The resolved `SkuMaster._id` is the matching key across PO/GRN/Invoice line items — this is what
lets `BIK-BIKANERI-200G` on a PO and `Bikaji Bikaneri Bhujia 200 G Pp` on a GRN be recognised as the
same product. When an item can't be resolved (no ERP or EAN match), matching falls back to the
normalised raw `itemCode` string so items with the same code still aggregate together, and the item
is flagged `unmapped_master_sku` — visible as a warning, never silently dropped. Because
`computeMatch()` re-resolves live against the current `SkuMaster` collection (rather than trusting
only the reference stored at upload time), creating the missing master record later and
re-fetching `GET /match/:poNumber` picks it up automatically.

## Matching Logic

Validation happens at item level (quantities/price/MRP per resolved SKU, aggregated across
multiple lines of the same document), then rolls up to a PO-level status:

`insufficient_documents` (PO+GRN+Invoice not all present — missing types are never treated as
zero quantities) → `mismatch` (any hard reason: `*_qty_exceeds_*`, `invoice_date_after_po_date`,
`duplicate_po`, `duplicate_document`, `item_missing_in_po`) → `partially_matched` (no hard
violations, but soft warnings exist or quantities aren't fully reconciled: `price_mismatch`,
`mrp_mismatch`, `unmapped_master_sku`) → `matched` (fully reconciled, zero reasons).

All 8 required reason codes are implemented in `matching/reasonCodes.js` /
`matching/computeMatch.js`. Divide-by-zero is guarded (price/MRP comparisons only run when the
`SkuMaster` rate/MRP is a valid positive number), and a missing invoice rate or MRP does not by
itself produce a mismatch.

## Out-of-Order Handling

GRN and Invoice documents store `poNumber` as a plain string, not a reference to an existing
`PurchaseOrder._id`. Uploading an Invoice before its PO exists succeeds and persists normally;
`computeMatch` simply reports `insufficient_documents` until all three types are present, then
recomputes the full match the moment the PO arrives — no reprocessing step needed.

## Duplicate Handling

Duplicates are detected right after persistence eligibility is confirmed (same `poNumber` for a
second PO, or same `grnNumber`/`invoiceNumber` under the same `poNumber` for a second GRN/Invoice).
They are stored (never overwritten, never rejected) with `isDuplicate`/`duplicateOf` set, surfaced
as `duplicate_po`/`duplicate_document` reasons, and excluded from quantity/value aggregation so a
re-uploaded document doesn't silently inflate totals while still being visible for audit in the UI
and in `MatchAudit`.

## Frontend Architecture & State Management

**TanStack Query** was chosen over Redux Toolkit because the backend is the source of truth for
everything shown (match results, documents, SKU masters) and there's very little client-only UI
state to justify a global store. Query gives cache/invalidation for free — uploading a document
just invalidates `['match', poNumber]` / `['summary', poNumber]` / `['documents', ...]` and every
view refetches automatically. The small amount of local UI state (selected PO, active tab, active
sub-tab pill, modal open/closed) lives in plain `useState` in `app/page.tsx` — a Redux store would
be pure overhead for that.

Structure:
- `lib/api.ts` — typed fetch wrapper, attaches the bearer token, throws a typed `ApiError`.
- `lib/hooks.ts` — TanStack Query hooks (`useMatch`, `useSummary`, `usePoDocuments`, `usePoList`)
  plus `buildMatchItemLookup`, which cross-references a specific GRN/Invoice document's raw items
  back to the aggregated `match.items` (by resolved SKU id, falling back to raw item code) so the
  Fulfillment/Delivery detail views can show mapped SKU info and reason-based highlighting without
  re-implementing matching logic on the client.
- `components/` — `AppShell` (icon rail + shell), `TabBar`/`SubTabPills`, `FormPanel`,
  `FilePreview` (fetches the file as a blob with the auth header, since a plain `<iframe>`/`<img>`
  can't send custom headers, then renders it from an object URL), `ItemGrid`, `MismatchBanner`,
  `UploadModal`.

## Assumptions

- Local disk storage for uploaded files (per assignment).
- Mock static-token auth (per assignment).
- SkuMaster-based resolution is the item-matching key, with raw normalised `itemCode` as fallback
  for unresolved items (per assignment's suggested approach).
- UOM conversion is out of scope; quantities are assumed comparable across documents.
- "Original PO" for display purposes is the first-uploaded, non-superseded PO for a `poNumber`;
  later duplicate POs are stored and flagged but the first one drives the canonical header fields
  shown in the Purchase Order tab.

## Tradeoffs & Known Limitations

- The reference UI screenshots are from what appears to be a fuller production ERP (fields like
  Store GST, Depot Details, Customer/Sub-Account, LR/App status aren't part of this assignment's
  data model). I matched the *layout pattern and density* — bordered sectioned form panels with a
  left accent bar, dense item grid with filter tabs and per-cell mismatch highlighting, sub-tab
  pills with status badges — rather than inventing fields the backend doesn't actually have.
- No real upload-progress state machine (`uploading → parsing → mapping → matched` reflecting
  actual backend state) — the upload modal shows coarse stage labels on a timer, not a
  server-pushed progress stream. Listed here rather than faked as a bonus feature.
- No pagination on `/documents` or `/masters/sku` — fine at assignment scale, would need it for a
  real catalogue/upload volume.
- File previews are fetched as blobs client-side (to attach the auth header) rather than the
  simplest possible `<iframe src="...">` — a deliberate choice since the API requires
  `Authorization: Bearer`, which a plain `src` URL can't send.
- **Observed extraction inconsistency across documents for the same PO**: on the bundled sample
  PO (`samples/PO-CI4PO05788.pdf`), Gemini occasionally extracts some item codes with a trailing
  " psm" artifact (e.g. `"11423 psm"` instead of `"11423"`), while the corresponding GRN/Invoice
  extraction for the same physical product comes out clean (`"11423"`). Since master resolution
  and the raw-code fallback both compare exact normalized strings, this causes those items to show
  as `unmapped_master_sku` on the PO and `item_missing_in_po` on the GRN/Invoice — even though
  they're the same product. This is LLM extraction variance on this specific PDF, not a matching-
  logic bug: the code does exactly what the spec asks (trim + case-insensitive comparison, never
  drop unresolved items). Re-uploading the same file can produce a different item count run to run
  for this reason. Worth knowing about before treating a screenshot's exact unmapped/exception
  counts as reproducible.

## What I'd Improve With More Time

- Server-driven upload progress via SSE/WebSocket instead of a client-side timer.
- Pagination/search on document and SKU Master lists.
- A dedicated audit log view surfacing `MatchAudit` entries in the UI (the data is already
  captured on every pipeline stage, just not rendered yet).
- Automated tests for the matching engine's reason-code rules (currently verified manually against
  `sample-outputs/`).

## AI Tools Used

Built with Claude . Backend implementation, matching engine, and this frontend were
developed with Claude's ; the SKU Master catalogue and initial sample
document uploads were seeded/tested iteratively during development. All logic was reviewed against
the assignment spec line-by-line rather than accepted as-is.

**One thing worth flagging upfront**: I noticed Gemini's extraction is occasionally inconsistent across documents for the same PO (e.g. an item code extracted as "11423 psm" on the PO but "11423" cleanly on the GRN/Invoice) — this shows up as some items flagged as unmapped/missing-in-PO even though they're the same product. This is documented in the README's Known Limitations section; it's an extraction-variance issue on the sample PDF, not a bug in the matching logic itself.
