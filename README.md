# CarbonLedger MSME

**Zero-friction Scope 1/2/3 carbon accounting, evidence audit trail, and Capex-ROI engine for Indian MSME suppliers.**

Think *"ClearTax for factory carbon & energy savings"*. Drop in electricity bills, fuel receipts, and Tally/GST purchase files — everything is processed **inside your browser** with no paid APIs and no file uploads.

Two outcomes in under 60 seconds:
1. **Buyer Passport** — a self-declared, evidence-linked carbon disclosure (PDF + JSON + QR verify page + evidence ZIP) aligned to **SEBI BRSR Core value-chain** reporting fields.
2. **Rupee-by-rupee Upgrade Plan** — detects power-factor penalties, DG overuse, ToD exposure, and solar/VFD/LED/compressor opportunities, ranked by NPV and payback without double counting.

---

## Key Features

- **100% Free & Offline-Capable Frontend**: Plain HTML5 + CSS3 + vanilla ES modules. Zero build step, zero server, zero paid APIs. All vendor libraries live locally in `/vendor` with their license files.
- **Privacy by Design**: Uploaded bills, receipts, and CSVs are read inside the browser (pdf.js, Tesseract.js Web Worker OCR in English + Hindi, PapaParse, SheetJS) and **never leave the device**. Only extracted numbers, metadata, and SHA-256 evidence hashes are stored.
- **India-Specific Bill Rules**: Carbon uses **active kWh only — never kVAh**. Bills with only kVAh are flagged; derived `kWh = kVAh × PF` is marked clearly. Low power factor (`< 0.95`) is flagged for reactive-power penalty risk.
- **Deterministic Carbon Engine (No AI)**: Pure unit-tested functions in `js/core/` using versioned emission factors (`js/data/emission_factors.json`), Indian financial years (Apr–Mar), pro-rating across months, and full "show your math" drill-down.
- **ROI Decarbonization Simulator**: APFC sizing, rooftop solar (capex vs RESCO/PPA), VFDs, IE3/IE4 motors, LEDs, compressed-air leak fixing, DG shift, ToD shift, NPV, IRR, simple payback, Marginal Abatement Cost (MAC) chart, and indicative **Green-Loan Readiness Score**.
- **Tamper-Evident Buyer Passport & Public Verify Page**: Unguessable ID, canonical JSON integrity hash, QR code, and `verify.html?id=...` where auditors drop original files to re-hash in-browser (`MATCH` / `NO MATCH`).
- **Multi-Role & Multi-Language**: Owner, Accountant, Buyer (Tier-1 corporate/exporter), and Admin roles; English, **हिन्दी (Hindi)**, and **मराठी (Marathi)** UI; light, dark, and system themes; fully responsive across phones, tablets, laptops, and ultra-wide displays.

---

## Architecture (Free, Local-First → Phase 2 Firebase)

```
Browser (static HTML/CSS/JS — no backend server)
│
├── index.html              Landing page
├── verify.html             Public evidence verifier (re-hashes files in-browser)
├── app/index.html          Main app shell (hash router)
│
├── js/core/                Pure calculation engine (zero DOM / storage / AI)
│   ├── units.js            Indian FY, date pro-rating, unit & ₹ formatting
│   ├── emissions.js        Scope 1/2/3, kWh-not-kVAh rule, data quality
│   ├── finance.js          NPV, IRR, payback, MAC
│   ├── detectors.js        Low PF, APFC kVAR, DG cost, ToD, contract demand, solar
│   ├── upgrades.js         Sequential savings (no double counting), ranking
│   ├── loanScore.js        Green-Loan Readiness Score (0–100)
│   ├── benchmark.js        Peer percentile & size bands
│   ├── csv.js              Column detection, HSN mapping, Indian dates/numbers
│   └── passport.js         Canonical payload, integrity hash, evidence matching
│
├── js/parsers/             In-browser extraction (pdf.js + Tesseract.js worker)
│   ├── extract.js          SHA-256, PDF text/canvas/OCR, CSV/XLSX, classifier
│   ├── electricity.js      MSEDCL, BESCOM, TANGEDCO, TPDDL/BSES, UPPCL, generic
│   ├── fuel.js             Diesel, petrol, LPG, PNG, coal, furnace oil
│   └── samples.js          Deterministic FY 2025–26 Pune MSME sample generator
│
├── js/data/                Repository layer + static reference datasets
│   ├── repository.js       SINGLE interface (CONFIG.BACKEND = 'local' | 'firebase')
│   ├── localAdapter.js     Phase 1: IndexedDB + localStorage + PBKDF2 Web Crypto
│   ├── seed.js             Demo accounts, illustrative benchmarks
│   ├── emission_factors.json  Versioned factors + citations
│   ├── hsn_map.json        HSN/SAC prefix → material category map
│   └── assumptions.json    Editable ROI & upgrade assumptions
│
└── vendor/                 Offline-bundled libraries (+ /vendor/licenses)
    pdf.js, Tesseract.js (eng + hin), PapaParse, SheetJS,
    Chart.js, jsPDF + autotable, qrcode-generator, JSZip, Inter, Noto Devanagari
```

---

## How In-Browser Parsing & SHA-256 Evidence Work

1. When a file is dropped or selected, `crypto.subtle.digest('SHA-256', bytes)` computes its fingerprint locally.
2. **PDFs** are parsed with `pdf.js`; if a PDF has no text layer (scanned), it is rendered to canvas, preprocessed (grayscale + contrast stretch), and OCR'd via `Tesseract.js` inside a Web Worker.
3. **Rule-based regex parsers** extract fields with per-field confidence badges and duplicate detection (hash or consumer no. + period).
4. **Review & Confirm**: The user sees the document beside extracted fields and confirms before saving. Every change is appended to the **Edit Log** (old → new, who, when).
5. **Verification**: `verify.html?id=...` checks the passport's canonical JSON SHA-256 hash and lets buyers/auditors drop the original bills to verify every file hash locally.

---

## Data Model

Stores (IndexedDB in Phase 1; mapped cleanly to Firestore collections in Phase 2):

- `users`: `{ id, email, name, role, verified, companyId, lang }` (PBKDF2 salt/hash in Phase 1 only)
- `companies`: `{ id, name, type, gstin, state, discom, sector, cluster, revenue, output, outputUnit, fyStart, onboarded, members[] }`
- `documents`: metadata + `sha256` hash only (never file bytes)
- `records`: `electricity | fuel | purchase` linked via `docId`
- `editLog`: append-only `{ companyId, recordId, kind, field, oldValue, newValue, by, at, reason }`
- `results`: saved annual summaries with `factorVersion`
- `upgrades`: checklist items (`planned | in_progress | done`) + expected/actual savings
- `passports`: immutable public disclosure payload, integrity hash, `sharedWith[]`
- `benchmarks`, `factors`, `hsn`, `invites`, `links`, `meta`

---

## How to Run Locally

### Option 1: One-click (Windows)
Double-click `start.bat` — starts the local server on `http://localhost:5173/` and opens your browser.

### Option 2: Terminal
```powershell
cd F:\Hemant\Projects\Web\CarbonLedger
node tools/server.mjs 5173
```
Then open `http://localhost:5173/`.

### Run Tests
```powershell
npm test                  # Unit tests (node --test)
npx playwright test       # E2E + responsive tests (Chromium, Firefox, WebKit)
```

---

## Documentation
- [ACCOUNTS.md](docs/ACCOUNTS.md) — ready-made logins for every role (Phase 1 local demo)
- [METHODOLOGY.md](docs/METHODOLOGY.md) — formulas, emission factors, ROI assumptions, limitations
- [DEMO_SCRIPT.md](docs/DEMO_SCRIPT.md) — 3-minute walkthrough using the sample loader
- [TESTING.md](docs/TESTING.md) — unit, E2E, responsive, and Lighthouse verification log
- [SETUP.md](docs/SETUP.md) — Phase 2 Firebase setup guide (not started yet)

> **Disclaimer:** The Buyer Passport is a self-declared, evidence-linked disclosure aligned to BRSR Core value-chain reporting fields — not government certification or third-party verification. The Green-Loan Readiness Score is an indicative self-assessment, not a credit rating.
